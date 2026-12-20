#!/bin/sh
set -eu
PATH=/var/packages/Tailscale/target/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:/var/packages/ContainerManager/target/usr/bin
export PATH
ADMIN_PASSWORD=${ADMIN_PASSWORD:-CHANGE_ME}
TAG=${FOLIO_TAG:-develop}

fail() { echo "Folio: $*" >&2; exit 1; }
command -v docker >/dev/null || fail "Install and start Container Manager."
docker info >/dev/null || fail "Run as root with Container Manager running."
FOLIO_MODE=${FOLIO_MODE:-school}
case "$FOLIO_MODE" in home|school) ;; *) fail "Use FOLIO_MODE=home or school." ;; esac
export FOLIO_MODE
ACCESS=${FOLIO_ACCESS:-loopback}
LOCAL_HTTP=0
case "$ACCESS" in
  tailscale)
    command -v tailscale >/dev/null || fail "Install and sign in to the Tailscale DSM package first."
    TS_IP=$(tailscale ip -4) || fail "Check your Tailscale sign-in."
    [ -n "$TS_IP" ] || fail "No Tailscale IPv4 address."
    TS_STATE=$(tailscale serve status --json) || fail "Check the Tailscale package and Serve support."
    LOCAL_HTTP=1
    ;;
  loopback) ;;
  *) fail "Use tailscale or loopback." ;;
esac
IMAGE="ghcr.io/ianbauters/folio:$TAG"
LABEL=io.ianbauters.folio.install
WT=com.centurylinklabs.watchtower
ALL=$(docker ps -a --format '{{.Names}} {{.Image}}')
UPDATERS=$(printf '%s\n' "$ALL" | awk 'tolower($0) ~ /watchtower/ {print $1}')
SCOPE=
if [ -z "$UPDATERS" ]; then
  SCOPE=folio
elif [ "$UPDATERS" = folio-watchtower ]; then
  [ "$(docker inspect -f '{{index .Config.Labels "io.ianbauters.folio.install"}}' folio-watchtower)" = scheduler ] || fail "Name folio-watchtower is in use."
  SCOPE=folio
fi
for name in $UPDATERS; do
  [ "$(docker inspect -f '{{.State.Running}}' "$name")" = true ] || fail "Check stopped updater $name first."
done

if docker container inspect folio >/dev/null 2>&1; then
  [ "$(docker inspect -f '{{index .Config.Labels "io.ianbauters.folio.install"}}' folio)" = scheduler ] || fail "Existing Folio container left untouched."
  [ "$(docker inspect -f '{{.Config.Image}}' folio)" = "$IMAGE" ] || fail "Existing installation uses another image or tag."
  if [ "$LOCAL_HTTP" = 1 ]; then
    docker inspect -f '{{range .Config.Env}}{{println .}}{{end}}' folio | grep -qx 'LOCAL_HTTP=1' || fail "Existing HTTPS installation unchanged. Follow migration notes in README."
  fi
  [ "$(docker inspect -f '{{.State.Running}}' folio)" = true ] || docker start folio
  echo "Existing Folio retained. Password unchanged. Change library mode in Super admin."
else
  [ "${#ADMIN_PASSWORD}" -ge 20 ] || fail "Set a password of at least 20 characters."
  if printf '%s\n' "$ALL" | grep -qi 'ghcr.io/ianbauters/folio'; then
    fail "Another Folio installation exists. Check its data volume first."
  fi
  if docker volume inspect folio_catalogue >/dev/null 2>&1; then
    fail "Existing folio_catalogue found. Review it before attaching a new installation."
  fi
  docker pull "$IMAGE"
  if [ -z "$UPDATERS" ]; then docker pull nickfedor/watchtower:1.25.1; fi
  set --
  if [ -n "$SCOPE" ]; then set -- --label "$WT.scope=$SCOPE"; fi
  export ADMIN_PASSWORD
  docker run -d --name folio --restart unless-stopped \
    -p 127.0.0.1:8095:8095 -v folio_catalogue:/data -e ADMIN_PASSWORD -e FOLIO_MODE -e LOCAL_HTTP="$LOCAL_HTTP" \
    --label "$LABEL=scheduler" --label "$WT.enable=true" "$@" "$IMAGE"
  unset ADMIN_PASSWORD
fi
tries=0
until docker exec folio python -c 'import urllib.request; urllib.request.urlopen("http://127.0.0.1:8095/me",timeout=3).read()' 2>/dev/null; do
  tries=$((tries+1))
  [ "$tries" -lt 20 ] || fail "Check Folio logs in Container Manager."
  sleep 2
done
if [ -z "$UPDATERS" ]; then
  [ "$(docker inspect -f '{{index .Config.Labels "com.centurylinklabs.watchtower.scope"}}' folio)" = folio ] || fail "Restore your previous Watchtower setup."
  docker run -d --name folio-watchtower --restart unless-stopped \
    -v /var/run/docker.sock:/var/run/docker.sock \
    --label "$LABEL=scheduler" --label "$WT.enable=false" --label "$WT.scope=folio" \
    -e TZ=Europe/Brussels -e WATCHTOWER_SCOPE=folio -e WATCHTOWER_LABEL_ENABLE=true \
    -e 'WATCHTOWER_SCHEDULE=0 0 4 * * *' nickfedor/watchtower:1.25.1
  sleep 4
  [ "$(docker inspect -f '{{.State.Running}}' folio-watchtower)" = true ] || fail "Check folio-watchtower logs."
  echo "Folio Watchtower started. Check its logs for Docker API compatibility."
else
  echo "Existing updater retained: $UPDATERS. Verify its filters include folio."
fi
if [ "$ACCESS" = tailscale ]; then
  check_port() {
    docker exec -i folio python -c '
import json,sys
cfg=json.load(sys.stdin) or {}
if any(v and k.endswith(":8095") for k,v in cfg.get("AllowFunnel",{}).items()):
    sys.exit("Public Funnel configuration detected on port 8095. No rule changed.")
rule=cfg.get("TCP",{}).get("8095")
if rule is None:
    print("free")
elif rule=={"TCPForward":"127.0.0.1:8095"}:
    print("folio")
else:
    sys.exit("Tailscale port 8095 already has another rule. No rule changed.")
'
  }
  state=$(printf '%s' "$TS_STATE" | check_port) || fail "Check Tailscale Serve status."
  if [ "$state" = free ]; then
    tailscale serve --bg --tcp=8095 tcp://127.0.0.1:8095
  fi
  TS_STATE=$(tailscale serve status --json)
  state=$(printf '%s' "$TS_STATE" | check_port)
  [ "$state" = folio ] || fail "Check Tailscale Serve settings."
  echo "Open http://$TS_IP:8095 from an authorized Tailscale device."
else
  echo "Folio ready on 127.0.0.1:8095. Use HTTPS for the loopback installation."
fi

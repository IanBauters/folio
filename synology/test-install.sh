#!/bin/sh
# GitHub-hosted disposable Docker runner only.
set -eu
[ "${GITHUB_ACTIONS:-}" = true ]
[ "${RUNNER_ENVIRONMENT:-}" = github-hosted ]
test -z "$(docker ps -aq --filter name=folio)"
! docker volume inspect folio_catalogue >/dev/null 2>&1 || exit 1
export ADMIN_PASSWORD=$(openssl rand -hex 24)
script=synology/install.sh
if FOLIO_MODE=invalid sh "$script"; then exit 1; fi
sh "$script"
docker exec folio printenv FOLIO_MODE | grep -qx school
docker exec folio touch /data/marker
before=$(docker inspect -f '{{.Id}}' folio)
sh "$script"
test "$before" = "$(docker inspect -f '{{.Id}}' folio)"
docker exec folio test -f /data/marker
test "$(docker inspect -f '{{.RestartCount}}' folio-watchtower)" = 0
docker logs folio-watchtower
docker rm -f folio-watchtower folio
docker volume rm folio_catalogue
docker run -d --name watchtower --label com.centurylinklabs.watchtower.enable=false -v /var/run/docker.sock:/var/run/docker.sock nickfedor/watchtower:1.25.1 --label-enable
# Simulate DSM's Tailscale CLI and exercise the real Docker port, session and rerun.
fake=$(mktemp -d)
export TS_FIXTURE="$fake/state"
printf '{}\n' > "$TS_FIXTURE"
cat > "$fake/tailscale" <<'CLI'
#!/bin/sh
case "$*" in
 "ip -4") echo 100.101.102.103 ;;
 "serve status --json") cat "$TS_FIXTURE" ;;
 "serve --bg --tcp=8095 tcp://127.0.0.1:8095")
   grep -qx '{}' "$TS_FIXTURE" || exit 1
   echo '{"TCP":{"8095":{"TCPForward":"127.0.0.1:8095"}}}' > "$TS_FIXTURE" ;;
 *) exit 1 ;;
esac
CLI
chmod +x "$fake/tailscale"
sed "s|^PATH=|PATH=$fake:|" "$script" > "$fake/run"
export FOLIO_ACCESS=tailscale FOLIO_MODE=home
sh "$fake/run"
sh "$fake/run"
docker exec folio printenv FOLIO_MODE | grep -qx home
test "$(docker port folio 8095/tcp)" = 127.0.0.1:8095
curl -fsS -H 'X-Folio: 1' -d "{\"user\":\"admin\",\"password\":\"$ADMIN_PASSWORD\"}" -c "$fake/cookie" http://127.0.0.1:8095/login
curl -fsS -b "$fake/cookie" http://127.0.0.1:8095/scores
echo '{"TCP":{"8095":{"TCPForward":"127.0.0.1:9090"}}}' > "$TS_FIXTURE"
if sh "$fake/run"; then exit 1; fi
grep -q 9090 "$TS_FIXTURE"
echo '{"AllowFunnel":{"example.ts.net:8095":true}}' > "$TS_FIXTURE"
if sh "$fake/run"; then exit 1; fi
test "$(docker ps --filter name=watchtower --format '{{.Names}}')" = watchtower
test "$(docker inspect -f '{{index .Config.Labels "com.centurylinklabs.watchtower.enable"}}' folio)" = true
docker rm -f watchtower folio
docker volume rm folio_catalogue

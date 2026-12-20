#!/bin/sh
# GitHub-hosted disposable Docker runner only.
set -eu
[ "${GITHUB_ACTIONS:-}" = true ]
[ "${RUNNER_ENVIRONMENT:-}" = github-hosted ]
test -z "$(docker ps -aq --filter name=folio)"
! docker volume inspect folio_catalogue >/dev/null 2>&1 || exit 1
export ADMIN_PASSWORD=$(openssl rand -hex 24)
script=synology/install.sh
sh "$script"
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
sh "$script"
test "$(docker ps --filter name=watchtower --format '{{.Names}}')" = watchtower
test "$(docker inspect -f '{{index .Config.Labels "com.centurylinklabs.watchtower.enable"}}' folio)" = true
docker rm -f watchtower folio
docker volume rm folio_catalogue

#!/usr/bin/env bash
set -euo pipefail
umask 077
docker info >/dev/null
docker compose version
command -v make git openssl >/dev/null
cd /mnt/d
mkdir -p TasklyLocal
cd TasklyLocal
if [ ! -d vexa ]; then
 git clone --no-checkout https://github.com/Vexa-ai/vexa.git vexa
 git -C vexa checkout --detach af644d8e32b1a4d721c5fdec036bcd193c1a7e14
fi
cd vexa
test "$(git rev-parse HEAD)" = af644d8e32b1a4d721c5fdec036bcd193c1a7e14
trans=meetings/transcription/deploy
stack=meetings/shared/deploy/compose
if [ ! -f "$trans/.env" ]; then
 test ! -f "$stack/.env" || { echo "Existing Vexa config. Configure transcription manually."; exit 1; }
 printf 'API_TOKEN=%s\nMODEL_SIZE=base\n' "$(openssl rand -hex 32)" > "$trans/.env"
fi
token=$(sed -n 's/^API_TOKEN=//p' "$trans/.env")
[[ "$token" =~ ^[a-f0-9]{64}$ ]]
if [ ! -f "$stack/.env" ]; then
 cp "$stack/.env.example" "$stack/.env"
 sed -i -e 's|^TRANSCRIPTION_SERVICE_URL=.*|TRANSCRIPTION_SERVICE_URL=http://host.docker.internal:8083|' \
 -e "s|^TRANSCRIPTION_SERVICE_TOKEN=.*|TRANSCRIPTION_SERVICE_TOKEN=$token|" \
 -e 's/^TRANSCRIPTION_MODEL=.*/TRANSCRIPTION_MODEL=base/' \
 -e 's/^RECORDING_ENABLED=.*/RECORDING_ENABLED=false/' \
 -e 's/^VEXA_CAPTURE_SIGNAL_DEFAULT=.*/VEXA_CAPTURE_SIGNAL_DEFAULT=false/' "$stack/.env"
fi
grep -qx "TRANSCRIPTION_SERVICE_TOKEN=$token" "$stack/.env"
(cd "$trans" && docker compose -f docker-compose.cpu.yml up -d --build)
make all

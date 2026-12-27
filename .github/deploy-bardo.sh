#!/bin/bash
set -euo pipefail
umask 077
export PATH=/usr/local/bin:/usr/bin:/bin
export XDG_RUNTIME_DIR=/run/user/$(id -u)
cd "$HOME/bardo"
[[ ${SSH_ORIGINAL_COMMAND:-} =~ ^deploy\ ([a-f0-9]{40})$ ]] || exit 2
revision=${BASH_REMATCH[1]}
exec 9>deploy.lock
flock -n 9 || exit 3
release=$(mktemp -d "$PWD/releases/$revision.XXXXXX")
tar -xzf - -C "$release" --no-same-owner
cd "$release"
npm ci --no-fund --no-audit
npm test
test -x node_modules/ffmpeg-static/ffmpeg
test -x node_modules/@distube/yt-dlp/bin/yt-dlp
cd "$HOME/bardo"
previous=$(readlink current || true)
activate() {
  ln -s "$1" "next-$$"
  mv -Tf "next-$$" current
  systemctl --user restart discordbot.service
}
activate "$release"
for attempt in {1..30}; do
  invocation=$(systemctl --user show discordbot.service -p InvocationID --value)
  if [[ -n "$invocation" ]] && systemctl --user is-active --quiet discordbot.service &&
    journalctl --user "_SYSTEMD_INVOCATION_ID=$invocation" -q -o cat | grep -F '[Discord] Comandos:' >/dev/null; then
    echo "Discord listo: $revision"
    exit 0
  fi
  sleep 2
done
if [[ -n "$previous" ]]; then activate "$previous"; fi
exit 1

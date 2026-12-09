#!/usr/bin/env bash
# Deploy Temuin ke server self-host (mis. VM Oracle Cloud) dari commit git.
#
#   deploy/oracle/deploy.sh [git-ref]     # default: HEAD
#
# Butuh: alias SSH (default "temuin-oracle", ubah lewat DEPLOY_HOST) dengan
# akses sudo, Node 22 + nginx terpasang di server, dan file env produksi di
# /opt/temuin/shared/.env.production.local (pemilik temuin, chmod 600).
#
# Setiap deploy dibangun di folder rilis baru; symlink /opt/temuin/current
# baru dipindah setelah build sukses, dan otomatis kembali ke rilis lama bila
# server baru tidak sehat. Tiga rilis terakhir disimpan untuk rollback.
set -euo pipefail

HOST="${DEPLOY_HOST:-temuin-oracle}"
REF="${1:-HEAD}"

cd "$(git rev-parse --show-toplevel)"
SHA="$(git rev-parse --short "$REF")"
RELEASE="$(date -u +%Y%m%d%H%M%S)-$SHA"
if [ "$REF" = "HEAD" ] && [ -n "$(git status --porcelain)" ]; then
  echo "⚠ Ada perubahan yang belum di-commit; yang dideploy hanya commit $SHA."
fi

TARBALL="$(mktemp --suffix=.tar.gz)"
trap 'rm -f "$TARBALL"' EXIT
git archive --format=tar.gz -o "$TARBALL" "$REF"

echo "→ Upload $SHA ke $HOST ($RELEASE)"
scp -q "$TARBALL" "$HOST:/tmp/temuin-$RELEASE.tar.gz"

ssh "$HOST" "sudo bash -s -- '$RELEASE'" <<'REMOTE'
set -euo pipefail
RELEASE="$1"
BASE=/opt/temuin
DIR="$BASE/releases/$RELEASE"
ENV_FILE="$BASE/shared/.env.production.local"
ARCHIVE="/tmp/temuin-$RELEASE.tar.gz"
as_app() { sudo -u temuin -H env NEXT_TELEMETRY_DISABLED=1 "$@"; }

[ -f "$ENV_FILE" ] || { echo "✗ $ENV_FILE belum ada"; exit 1; }

# Rilis yang gagal (build error / tidak sehat) dibuang agar tidak menumpuk.
activated=0
trap '[ "$activated" = 1 ] || rm -rf "$DIR"' EXIT

mkdir -p "$DIR"
tar -xzf "$ARCHIVE" -C "$DIR"
rm -f "$ARCHIVE"
ln -sfn "$ENV_FILE" "$DIR/.env.production.local"
chown -R temuin:temuin "$DIR"

echo "→ npm ci"
(cd "$DIR" && as_app npm ci --no-audit --no-fund --loglevel=error)
echo "→ next build"
(cd "$DIR" && as_app npm run build)

# Pasang/perbarui konfigurasi systemd & nginx bila berubah.
if ! cmp -s "$DIR/deploy/oracle/temuin.service" /etc/systemd/system/temuin.service; then
  install -m 644 "$DIR/deploy/oracle/temuin.service" /etc/systemd/system/temuin.service
  systemctl daemon-reload
  systemctl enable temuin >/dev/null 2>&1
fi
if ! cmp -s "$DIR/deploy/oracle/nginx-temuin.conf" /etc/nginx/sites-available/temuin; then
  install -m 644 "$DIR/deploy/oracle/nginx-temuin.conf" /etc/nginx/sites-available/temuin
  ln -sfn /etc/nginx/sites-available/temuin /etc/nginx/sites-enabled/temuin
  rm -f /etc/nginx/sites-enabled/default
  nginx -t -q && systemctl reload nginx
fi
install -d -o temuin -g temuin -m 700 /var/backups/temuin
backup_changed=0
for unit in temuin-backup.service temuin-backup.timer; do
  if ! cmp -s "$DIR/deploy/oracle/$unit" "/etc/systemd/system/$unit"; then
    install -m 644 "$DIR/deploy/oracle/$unit" "/etc/systemd/system/$unit"
    backup_changed=1
  fi
done
if [ "$backup_changed" = 1 ]; then
  systemctl daemon-reload
  systemctl enable --now temuin-backup.timer >/dev/null 2>&1
fi

PREV="$(readlink -f "$BASE/current" 2>/dev/null || true)"
ln -sfn "$DIR" "$BASE/current.tmp" && mv -T "$BASE/current.tmp" "$BASE/current"
activated=1
systemctl restart temuin

healthy=0
for _ in $(seq 1 30); do
  if curl -fsS -o /dev/null http://127.0.0.1:3000/; then healthy=1; break; fi
  sleep 1
done
if [ "$healthy" != 1 ]; then
  echo "✗ Rilis baru tidak sehat"
  journalctl -u temuin -n 30 --no-pager || true
  if [ -n "$PREV" ] && [ -d "$PREV" ]; then
    echo "↩ Kembali ke $(basename "$PREV")"
    ln -sfn "$PREV" "$BASE/current.tmp" && mv -T "$BASE/current.tmp" "$BASE/current"
    systemctl restart temuin
    activated=0
  fi
  exit 1
fi

ls -1dt "$BASE"/releases/*/ | tail -n +4 | xargs -r rm -rf
echo "✓ Rilis $RELEASE aktif"
REMOTE

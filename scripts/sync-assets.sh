#!/usr/bin/env bash
set -euo pipefail

# Shared Ollupi media assets sync script:
#   - Brand SVGs (source: ollupi-desktop/assets/brand/) -> docs/public/logo/
#   - iOS screenshots (source: docs/public/screenshots/ios/) -> ollupi-ios/docs/screenshots/
#                                                               & docs/.vitepress/theme/product/
#
# Usage:
#   bash scripts/sync-assets.sh          # sync all shared assets
#   bash scripts/sync-assets.sh --check  # verify all shared assets are in sync

MODE="sync"
if [[ "${1:-}" == "--check" ]]; then
  MODE="check"
fi

DOCS_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SOURCES="${OLLUPI_SOURCES:-$(cd "$DOCS_ROOT/.." && pwd)}"

LOGO_DST="$DOCS_ROOT/docs/public/logo"
IOS_SHOTS_SRC="$DOCS_ROOT/docs/public/screenshots/ios"

DESKTOP_BRAND_SRC="$SOURCES/ollupi-desktop/assets/brand"
IOS_SHOTS_DST="$SOURCES/ollupi-ios/docs/screenshots"
PRODUCT_DST="$DOCS_ROOT/docs/.vitepress/theme/product"

BRAND_FILES=(
  app-icon-16.svg
  app-icon-dusk-dark-square.svg
  app-icon-dusk-small.svg
  app-icon-dusk-square.svg
  app-icon-dusk-tinted-square.svg
  app-icon-dusk.svg
  app-icon-small.svg
  app-icon.svg
  favicon.svg
  mark-dusk.svg
  mark.svg
  wordmark-dark.svg
  wordmark.svg
)

IOS_SHOT_FILES=(
  chat-dark.jpg
  chat-light.jpg
  home-dark.jpg
  home-light.jpg
  inbox-dark.jpg
  inbox-light.jpg
  login-dark.jpg
  login-light.jpg
)

PRODUCT_PAIRS=(
  "home-light.jpg:home-light.jpg"
  "chat-light.jpg:chat-light.jpg"
  "inbox-light.jpg:iphone.jpg"
)

drift=0

sync_file() {
  local src="$1"
  local dst="$2"
  local label="$3"

  if [[ ! -f "$src" ]]; then
    echo "missing source: $src" >&2
    exit 1
  fi

  if [[ "$MODE" == "check" ]]; then
    if [[ ! -f "$dst" ]] || ! cmp -s "$src" "$dst"; then
      echo "out of sync: $label" >&2
      drift=1
    fi
  else
    mkdir -p "$(dirname "$dst")"
    cp "$src" "$dst"
    echo "synced: $label"
  fi
}

for name in "${BRAND_FILES[@]}"; do
  sync_file "$DESKTOP_BRAND_SRC/$name" "$LOGO_DST/$name" "docs/public/logo/$name"
done

for name in wolfEngine.ts ball.ts; do
  sync_file "$SOURCES/ollupi-desktop/apps/desktop/src/renderer/src/views/common/wolf/$name" \
    "$PRODUCT_DST/$name" "docs/.vitepress/theme/product/$name"
done

for name in "${IOS_SHOT_FILES[@]}"; do
  sync_file "$IOS_SHOTS_SRC/$name" "$IOS_SHOTS_DST/$name" "ollupi-ios/docs/screenshots/$name"
done

for pair in "${PRODUCT_PAIRS[@]}"; do
  src_name="${pair%%:*}"
  dst_name="${pair##*:}"
  sync_file "$IOS_SHOTS_SRC/$src_name" "$PRODUCT_DST/$dst_name" "docs/.vitepress/theme/product/$dst_name"
done

if [[ "$MODE" == "check" ]]; then
  if [[ "$drift" -ne 0 ]]; then
    echo "Assets are out of sync with ollupi-docs. Run: pnpm sync:assets" >&2
    exit 1
  fi
  echo "OK: brand SVGs, wolf renderer and iOS screenshots are in sync."
fi

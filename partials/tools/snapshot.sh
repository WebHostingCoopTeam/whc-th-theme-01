#!/bin/bash
# snapshot.sh — save the current Townhall site zip before a revision round starts,
# so a future revert is a one-step restore instead of a manual undo.
# Usage: ./tools/snapshot.sh round7        (from ~/workspace)
#        ./tools/snapshot.sh round8-pre     (any label works)
# Produces: townhall-site-<label>-<YYYY-MM-DD>.zip next to townhall-site.zip,
# then verifies it by checksum and by listing its contents.
set -euo pipefail
cd "$(dirname "$0")/../.."  # tools/ -> townhall-site/ -> workspace root, where the zips live

LABEL="${1:-snapshot}"
DATE="$(TZ=America/New_York date +%Y-%m-%d)"  # Brian's local date, not the server's UTC date
SRC="townhall-site.zip"
DST="townhall-site-${LABEL}-${DATE}.zip"

if [ ! -f "$SRC" ]; then
  echo "No $SRC found — nothing to snapshot." >&2
  exit 1
fi
if [ -f "$DST" ]; then
  echo "$DST already exists — refusing to overwrite." >&2
  exit 1
fi

cp "$SRC" "$DST"
SRC_MD5="$(md5sum "$SRC" | cut -d' ' -f1)"
DST_MD5="$(md5sum "$DST" | cut -d' ' -f1)"
if [ "$SRC_MD5" != "$DST_MD5" ]; then
  echo "Checksum mismatch — snapshot is bad, removing $DST." >&2
  rm -f "$DST"
  exit 1
fi
FILES="$(unzip -l "$DST" | tail -1 | awk '{print $2}')"
echo "Saved $DST ($FILES files, md5 $DST_MD5)"

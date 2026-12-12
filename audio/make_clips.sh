#!/bin/bash
# Makes one audio clip per line in lines.tsv, in the voice Audrey (Premium), into clips/.
# Run from Terminal:  bash make_clips.sh "Unicorn name"
set -euo pipefail
VOICE="Audrey (Premium)"
UNI="${1:?Type the unicorn name after the command, for example: bash make_clips.sh Étoile}"
cd "$(dirname "$0")"
if ! say -v '?' | grep -q "^$VOICE"; then echo "The voice $VOICE is not installed on this Mac."; exit 1; fi
mkdir -p clips
n=0
while IFS=$'\t' read -r id text; do
  [ -z "${id:-}" ] && continue
  case "$id" in \#*) continue ;; esac
  text="${text//\{U\}/$UNI}"
  say -o "clips/$id.m4a" --file-format=m4af --data-format=aac -v "$VOICE" -r 160 "$text"
  n=$((n+1)); echo "$n  $id"
done < lines.tsv
echo "Done: $n clips in $(pwd)/clips"

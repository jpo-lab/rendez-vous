#!/bin/zsh
# Finder may launch Terminal with a shorter PATH than a development shell.
fail() {
  print -u2 -- "\n$1"
  read -k 1 "?Press any key to close."
  exit 1
}
cd "${0:A:h}" || fail "Could not find the game folder."
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null && [[ -s "${NVM_DIR:-$HOME/.nvm}/nvm.sh" ]]; then
  source "${NVM_DIR:-$HOME/.nvm}/nvm.sh"
fi
command -v node >/dev/null || fail "Node.js was not found. You can still open dist/rendez-vous.html in Chrome."
[[ -s data/paris.json.gz && -d data/tex ]] || fail "The map or texture folder is missing. The previous game has been kept."
print "Building Rendez-vous…"
node build.mjs || fail "The build failed. See the error above. Chrome has not been opened."
for file in dist/rendez-vous.html dist/paris-data.js dist/textures.js; do
  [[ -s "$file" ]] || fail "Missing game file: $file"
done
open -a "Google Chrome" "$PWD/dist/rendez-vous.html" || fail "Could not open Google Chrome. The game is in dist/rendez-vous.html."

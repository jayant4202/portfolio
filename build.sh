#!/usr/bin/env bash
# HTML_FILES, CSS_FILES and other file lists are deliberately unquoted so they split into one argument
# per file. Every path is build-controlled, and step 2b fails the build on names it cannot handle.
# shellcheck disable=SC2086
# Builds the deployable site from public/ into dist/ (or $OUT).
# It refuses to build — so nothing gets deployed — if anything could send visitors to the wrong
# website, break a page, or ship unsafe content.
#
#   SITE_URL=https://jayantgoswami.com bash build.sh
#
# Cloudflare Pages: Build command `bash build.sh`, output directory `dist`, env var SITE_URL.
set -euo pipefail
cd "$(dirname "$0")"

SITE_URL="${SITE_URL:-}"
OUT="${OUT:-dist}"
MAX_FILE_MB=25
# The only outside addresses the site may point to. Add one here deliberately if you ever need it.
ALLOWED_EXTERNAL='^(https://www\.linkedin\.com/in/jayant-goswami/|https://github\.com/jayant4202|https://github\.com/jayant4202/oauth-atlas|https://github\.com/jayant4202/lending-atlas|https://github\.com/jayant4202/campaign-crafter|https://github\.com/jayant4202/signaldesk|https://github\.com/jayant4202/ring-rosie|https://github\.com/jayant4202/portfolio/blob/portfolio-main/LICENSE|https://schema\.org)$'

fail() { echo "BUILD FAILED: $*" >&2; exit 1; }

# 1. A real site address is required (local previews may use http://localhost).
if [[ ! "$SITE_URL" =~ ^https://[a-z0-9-]+(\.[a-z0-9-]+)+$ && ! "$SITE_URL" =~ ^http://localhost(:[0-9]+)?$ ]]; then
  fail "set SITE_URL to your domain, e.g. SITE_URL=https://jayantgoswami.com (no trailing slash)"
fi
if [[ "$SITE_URL" == *.pages.dev ]]; then
  echo "WARNING: SITE_URL is a *.pages.dev address, so canonical links, the sitemap and security.txt will" >&2
  echo "         point there instead of your custom domain. Set SITE_URL=https://jayantgoswami.com." >&2
fi

rm -rf "${OUT:?}"
mkdir -p "$OUT"
cp -R public/. "$OUT/"
find "$OUT" -name '.DS_Store' -delete
# Authoring templates (public/**/_*.html) are starting points for new pages, not pages: never publish them.
find "$OUT" -name '_*.html' -delete

# 1b. Build stamp: which commit is live. The post-deploy smoke test waits for this to match the pushed
#     commit before checking the site. (The repository is public, so the commit ID reveals nothing new.)
COMMIT="${CF_PAGES_COMMIT_SHA:-${GITHUB_SHA:-local}}"
[[ "$COMMIT" =~ ^[0-9a-f]{7,40}$|^local$ ]] || COMMIT="unknown"
# site: the SITE_URL the build was made for. The smoke test uses it to tell a production build from a
# preview build of the same commit (previews are built with their own SITE_URL; TEST-005).
printf '{"commit":"%s","built_at":"%s","site":"%s"}\n' "$COMMIT" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$SITE_URL" > "$OUT/version.json"

# 2. Put the real domain into page links, link previews, sitemap and robots.txt.
while IFS= read -r f; do
  sed -i.bak "s#https://YOUR-DOMAIN\.com#${SITE_URL}#g" "$f" && rm -f "$f.bak"
done < <(grep -rlI 'https://YOUR-DOMAIN.com' "$OUT" || true)
if grep -rlI 'YOUR-DOMAIN' "$OUT"; then fail "placeholder domain still present in the files above"; fi

HTML_FILES=$(find "$OUT" -name '*.html')

# 2a. Inline the theme script. It must run before first paint, and as a separate file it was the
#     page's slowest render-blocking request (PageSpeed: ~0.5 s on mobile). The CSP allows exactly
#     this script by its SHA-256 hash, so any other inline script stays blocked. Editing theme.js
#     changes the hash: the build then fails and prints the new value for _headers and
#     lib/edge/security-headers.js.
THEME_SRC=public/assets/js/theme.js
theme_inline=$(grep -vE '^\s*//' "$THEME_SRC" | tr -d '\n' | sed -E 's/  +/ /g')
theme_hash="sha256-$(printf '%s' "$theme_inline" | openssl dgst -sha256 -binary | openssl base64 -A)"
for f in public/_headers lib/edge/security-headers.js; do
  grep -qF "'$theme_hash'" "$f" || fail "the inline theme script's CSP hash is missing from $f.
       Put '$theme_hash' in script-src (in both public/_headers and lib/edge/security-headers.js)."
done
THEME_INLINE="$theme_inline" perl -0pi -e 's#<script src="/assets/js/theme\.js"></script>#<script>$ENV{THEME_INLINE}</script>#g' $HTML_FILES
if grep -l 'src="/assets/js/theme.js"' $HTML_FILES; then fail "theme.js still loaded as a file in the pages above"; fi

# 2a''. Minify stylesheets and scripts (PERF-003) before they are hashed, so content hashes and
#       integrity checks cover exactly the bytes visitors download. theme.js is inlined above and stays
#       as written (its CSP hash is computed from the source). esbuild is a dev dependency: Cloudflare
#       Pages installs it during the build, so SKIP_DEPENDENCY_INSTALL must stay unset (OPS-004).
ESBUILD=node_modules/.bin/esbuild
[[ -x "$ESBUILD" ]] || fail "esbuild is missing: run npm ci (on Cloudflare Pages, leave SKIP_DEPENDENCY_INSTALL unset)"
min_before=0; min_after=0
while IFS= read -r f; do
  min_before=$((min_before + $(wc -c < "$f")))
  "$ESBUILD" "$f" --minify --charset=utf8 --legal-comments=none --log-level=warning --allow-overwrite --outfile="$f" \
    || fail "could not minify ${f#"$OUT"}"
  min_after=$((min_after + $(wc -c < "$f")))
done < <(find "$OUT/assets/css" "$OUT/assets/js" -type f \( -name '*.css' -o -name '*.js' \) ! -name 'theme.js')
echo "Minified CSS and JS: ${min_before} → ${min_after} bytes"

# 2a'. Pages are served at extensionless URLs (/work); Cloudflare 308-redirects /work.html there.
#      Linking or canonicalising to .html makes Google see redirects and duplicates, so forbid it.
html_urls=$(grep -hoE '(href|content)="(https?://[^"/]+)?/[^"]*\.html(#[^"]*)?"' $HTML_FILES | grep -vE '="https?://' || true)
html_urls+=$(grep -hoE "\"${SITE_URL}/[^\"]*\\.html[^\"]*\"" $HTML_FILES || true)
html_urls+=$(grep -oE '<loc>[^<]*\.html</loc>' "$OUT/sitemap.xml" || true)
[[ -z "$html_urls" ]] || fail "links, canonicals or sitemap entries ending in .html (use the extensionless URL):
$html_urls"

# 2b. Cache-busting with content-addressed filenames.
#
#     CSS, JS and images are copied to /assets/h/<name>.<hash>.<ext> and every reference is rewritten
#     to that copy. Only these hashed files are cached for a year (immutable, see _headers). The hash
#     makes that safe: a URL always means exactly one version of a file.
#
#     Why not a ?v= query string: Cloudflare Pages ignores query strings, so an old URL can return
#     new bytes (and a new URL old bytes, while a deploy is still propagating). With integrity checks
#     on CSS/JS, that mismatch makes the browser drop the stylesheet, and a year-long cache would pin
#     the broken copy. With hashed filenames, a file that isn't there yet is a 404 (never cached), and
#     the next load succeeds.
#
#     The hash also covers public/_headers: Cloudflare keeps the headers a file was first cached with,
#     so a header change must produce new URLs. Video and PDFs keep one stable, clean URL with a 1-day
#     cache: they are linked from outside the site and indexed by search engines, and a ?v= stamp
#     made Google see each version as a separate, duplicate page. _headers gives them a canonical
#     Link header so old ?v= URLs fold into the clean one.
HEADERS_SUM=$(cksum < public/_headers | cut -d' ' -f1)
mkdir -p "$OUT/assets/h"
fingerprint() { # fingerprint <asset path> <files to rewrite...>
  local asset=$1; shift
  [[ -f "$OUT$asset" ]] || return 0
  local h; h=$( { cat "$OUT$asset"; echo "$HEADERS_SUM"; } | openssl dgst -sha256 | awk '{print $NF}' | cut -c1-12)
  local file=${asset##*/}
  local target="/assets/h/${file%.*}.${h}.${file##*.}"
  cp "$OUT$asset" "$OUT$target"
  local f; for f in "$@"; do
    sed -i.bak -E "s#${asset//./\\.}([\" ),])#${target}\1#g" "$f" && rm -f "$f.bak"
  done
}
CSS_FILES=$(find "$OUT/assets/css" -name '*.css' 2>/dev/null || true)
# Images first (CSS references them), then CSS/JS, so each hash covers the final file contents.
for img in $(cd "$OUT" && find assets/img -type f | sed 's#^#/#'); do fingerprint "$img" $HTML_FILES $CSS_FILES; done
for asset in $(cd "$OUT" && find assets/css assets/js -type f | sed 's#^#/#'); do fingerprint "$asset" $HTML_FILES; done
unhashed=$(grep -hoE '(href|src|poster|content)="[^"]*/assets/(css|js|img)/[^"]*"' $HTML_FILES $CSS_FILES | sort -u || true)
unhashed+=$(grep -hoE 'url\([^)]*/assets/(css|js|img)/[^)]*\)' $CSS_FILES | sort -u || true)
[[ -z "$unhashed" ]] || fail "asset references not rewritten to /assets/h/ (file names with spaces or special characters?):
$unhashed"
queried=$(grep -hoE '(href|src|poster)="/assets/[^"]*\?[^"]*"' $HTML_FILES | sort -u || true)
[[ -z "$queried" ]] || fail "asset links with a query string (use a hashed filename or a clean URL):
$queried"

# 2c. Subresource Integrity: browsers refuse a stylesheet or script whose bytes don't match the hash
#     baked into the page, so a tampered or corrupted file can never run.
for asset in $(cd "$OUT" && find assets/h -type f \( -name '*.css' -o -name '*.js' \) | sed 's#^#/#'); do
  sri="sha384-$(openssl dgst -sha384 -binary "$OUT$asset" | openssl base64 -A)"
  for f in $HTML_FILES; do
    sed -i.bak -E "s#((href|src)=\"${asset//./\\.}\")#\1 integrity=\"${sri}\"#g" "$f" && rm -f "$f.bak"
  done
done
missing_sri=$(grep -hoE '<(script|link)[^>]*(src|href)="/assets/[^"]*\.(css|js)"[^>]*>' $HTML_FILES | grep -v 'integrity="sha384-' || true)
[[ -z "$missing_sri" ]] || fail "stylesheet or script without an integrity hash:
$missing_sri"

# 3. Every outside link must be on the allow-list (no surprise redirects to other sites).
bad=$(grep -hoE '(href|src|action|content|data-demo-url)="https?://[^"]+"' $HTML_FILES \
  | sed -E 's/^[a-z-]+="//; s/"$//' \
  | grep -vE "^${SITE_URL}(/|$)" | grep -vE "$ALLOWED_EXTERNAL" \
  | grep -vE '^https://[a-z0-9-]+\.(vercel|streamlit|lovable|replit)\.app(/|$)|^https://[a-z0-9-]+\.pages\.dev(/|$)' \
  | grep -vE '^https://[a-z0-9-]+\.apps\.jayantgoswami\.com(/|$)' \
  | sort -u || true)
[[ -z "$bad" ]] || fail "links to sites not on the allow-list:
$bad"

# 4. No script-style links, redirects or inline code (the security policy would block inline code anyway).
if grep -nE '(href|src|action)="(javascript|data|vbscript):' $HTML_FILES; then fail "unsafe link scheme"; fi
if grep -niE 'http-equiv="refresh"' $HTML_FILES; then fail "meta refresh redirect"; fi
if grep -nE '<[a-z][^>]*\s(style|on[a-z]+)=' $HTML_FILES; then fail "inline style or event handler"; fi
while IFS= read -r line; do
  [[ "$line" == *noopener* ]] || fail "link opens a new tab without rel=noopener: $line"
done < <(grep -hoE '<a [^>]*target="_blank"[^>]*>' $HTML_FILES || true)

# 4b. Every page's main structural tags must be closed, or the layout breaks.
for page in $HTML_FILES; do
  stripped=$(perl -0pe "s/<!--.*?-->//gs" "$page")
  for tag in div section article main aside header footer nav ul ol figure; do
    open=$( { printf "%s" "$stripped" | grep -oE "<${tag}[ >]" || true; } | wc -l | tr -d " ")
    close=$( { printf "%s" "$stripped" | grep -oE "</${tag}>" || true; } | wc -l | tr -d " ")
    [[ "$open" == "$close" ]] || fail "unclosed <${tag}> in ${page#"$OUT"} (${open} opened, ${close} closed)"
  done
done

# 5. Every internal link, script, image, video and PDF must exist.
missing=""
while IFS= read -r ref; do
  path="${ref%%[?#]*}"
  [[ -z "$path" ]] && continue
  [[ "$path" == */ ]] && path="${path}index.html"
  # Extensionless page URLs (/work) are served from /work.html or /work/index.html.
  [[ -e "$OUT$path" || -e "$OUT$path.html" || -e "$OUT$path/index.html" ]] || missing+="$ref"$'\n'
done < <(grep -hoE '(href|src|poster)="/[^"]*"' $HTML_FILES | sed -E 's/^[a-z]+="//; s/"$//' | sort -u)
[[ -z "$missing" ]] || fail "broken internal links:
$missing"

# 5b. Responsive images: every candidate in a srcset must exist and be a content-hashed file.
srcset_bad=""
while IFS= read -r ref; do
  [[ "$ref" == /* ]] || continue   # data: placeholders and their base64 tail are not site paths
  [[ "$ref" == /assets/h/* ]] || srcset_bad+="not content-hashed: $ref"$'\n'
  [[ -e "$OUT${ref%%\?*}" ]] || srcset_bad+="missing: $ref"$'\n'
done < <(grep -hoE 'srcset="[^"]*"' $HTML_FILES | sed -E 's/^srcset="//; s/"$//' | tr ',' '\n' | awk '{print $1}' | sort -u)
[[ -z "$srcset_bad" ]] || fail "bad srcset image references:
$srcset_bad"

# 6. Downloads: no active content in PDFs, nothing over the host's file-size limit.
while IFS= read -r pdf; do
  head -c 5 "$pdf" | grep -q '%PDF-' || fail "not a real PDF: $pdf"
  if LC_ALL=C grep -aqE '/(JavaScript|JS|Launch|EmbeddedFiles?|RichMedia|XFA|SubmitForm|ImportData)[^A-Za-z]' "$pdf"; then
    fail "PDF contains active content: $pdf"
  fi
  if LC_ALL=C grep -aoE '/URI *\((javascript|file|data|vbscript):' "$pdf"; then fail "PDF has an unsafe link: $pdf"; fi
done < <(find "$OUT" -name '*.pdf')
while IFS= read -r big; do fail "file over ${MAX_FILE_MB} MB (Cloudflare limit): $big"; done \
  < <(find "$OUT" -type f -size +"${MAX_FILE_MB}"M)

# 6b. Edge code: its security headers must match public/_headers exactly, the routes file must be valid,
#     and Functions may not call any network (the only fetch allowed is the site's own asset store).
HEADERS_JS=lib/edge/security-headers.js
if [[ -d functions ]]; then
  [[ -f "$HEADERS_JS" ]] || fail "$HEADERS_JS is missing"
  n=0
  while IFS= read -r line; do
    name="${line%%: *}"; value="${line#*: }"; value="${value//\"/\\\"}"
    grep -qE "REMOVED_HEADERS = \[.*\"${name}\"" "$HEADERS_JS" && continue # pinned in _headers, removed at the edge
    grep -qF "\"${name}\": \"${value}\"" "$HEADERS_JS" \
      || fail "security header '${name}' differs between public/_headers and ${HEADERS_JS}"
    n=$((n+1))
  done < <(awk '/^\/\*$/{on=1;next} on&&/^[^ ]/{on=0} on&&/^  [A-Za-z-]+: /{sub(/^  /,"");print}' public/_headers)
  for removed in $(grep -oE 'REMOVED_HEADERS = \[[^]]*\]' "$HEADERS_JS" | grep -oE '"[A-Za-z-]+"' | tr -d '"'); do
    awk '/^\/\*$/{on=1;next} on&&/^[^ ]/{on=0} on' public/_headers | grep -qxF "  ${removed}: https://YOUR-DOMAIN.com" \
      || fail "${HEADERS_JS} removes ${removed} but the /* block in public/_headers does not pin it to 'https://YOUR-DOMAIN.com'"
  done
  js_n=$(grep -cE '^  "[A-Za-z-]+": ' "$HEADERS_JS" || true)
  [[ "$n" -gt 0 && "$n" == "$js_n" ]] || fail "public/_headers has ${n} global headers but ${HEADERS_JS} has ${js_n}"
  if grep -rnE '(^|[^A-Za-z_.])fetch\(' functions lib | grep -v 'env\.ASSETS\.fetch('; then
    fail "edge code must not make outbound network calls"
  fi
  [[ -f "$OUT/_routes.json" ]] || fail "public/_routes.json is missing (it keeps static assets off Functions)"
  if ruby -e '' 2>/dev/null; then
    ruby -rjson -e 'r = JSON.parse(File.read(ARGV[0])); exit(r["version"] == 1 && !r["include"].empty? ? 0 : 1)' "$OUT/_routes.json" \
      || fail "public/_routes.json is not valid"
  elif python3 -c '' 2>/dev/null; then
    python3 -c 'import json,sys; r=json.load(open(sys.argv[1])); sys.exit(0 if r["version"]==1 and r["include"] else 1)' "$OUT/_routes.json" \
      || fail "public/_routes.json is not valid"
  fi
fi

# 7. Only files a website should serve.
if find "$OUT" -type f \( -name '*.sh' -o -name '*.md' -o -name '.env*' -o -name '*.key' -o -name '*.pem' \) | grep .; then
  fail "files that shouldn't be public are in public/"
fi

echo "Build OK: $(find "$OUT" -type f | wc -l | tr -d ' ') files in $OUT for $SITE_URL"

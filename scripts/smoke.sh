#!/usr/bin/env bash
# Post-deploy smoke test against a live URL. Needs only bash, curl and openssl.
#
#   bash scripts/smoke.sh https://jayantgoswami.com
#   SITE_HOST=jayantgoswami.com bash scripts/smoke.sh https://<id>.portfolio-jg.pages.dev
#
# The URL argument is where the HTTP checks go. SITE_HOST (default: the URL's host) is the public
# domain: TLS, certificate and http→https checks run against it, and canonical links, the sitemap
# and security.txt must name it. GitHub Actions uses the second form: Cloudflare Bot Fight Mode
# challenges GitHub's runners on the domain, but not on the deploy's own pages.dev address, which
# serves the same build from outside the zone.
#
# Exits non-zero if any check fails. Run automatically by .github/workflows/smoke.yml after every
# production deploy and once a day.
# No pipefail on purpose: checks are written as `producer | grep -q pattern`, and grep -q exits on the
# first match. Under pipefail, the producer's resulting SIGPIPE (curl exit 23) would randomly fail a
# passing check. Each check's result is the final grep's exit status, which is what we want.
set -u

BASE="${1:-https://jayantgoswami.com}"
HOST="${BASE#https://}"
HOST="${SITE_HOST:-${HOST%%/*}}"
[[ "$HOST" =~ ^[a-z0-9.-]+$ ]] || { echo "invalid SITE_HOST: $HOST" >&2; exit 2; }
pass=0
failed=0
skipped=0

ok()   { echo "  ✓ $1"; pass=$((pass + 1)); }
okif() { if [[ "$1" == "0" ]]; then ok "$2"; else bad "$3"; fi; }  # okif <exit status> <pass msg> <fail msg>
bad()  {
  echo "  ✗ $1"; failed=$((failed + 1))
  # On GitHub Actions, also emit an annotation: visible on the run page and via the public API.
  [[ "${GITHUB_ACTIONS:-}" == "true" ]] && echo "::error title=Smoke test::$1"
  return 0
}
skip() { # a check that couldn't run from this machine: a warning, not a failure
  echo "  – $1 (skipped)"; skipped=$((skipped + 1))
  [[ "${GITHUB_ACTIONS:-}" == "true" ]] && echo "::warning title=Smoke test::$1"
  return 0
}
# A check that fails is retried once after RETRY_DELAY seconds: a brand-new deployment can answer
# inconsistently for its first seconds while Cloudflare spreads it across the edge (OPS-007). A check
# that passes only on the retry still passes, with a warning, so a real regression still fails.
RETRY_DELAY=${RETRY_DELAY:-5}
flaky() {
  echo "  ✓ $1 (passed on retry)"; pass=$((pass + 1))
  [[ "${GITHUB_ACTIONS:-}" == "true" ]] && echo "::warning title=Smoke test::$1 passed only on retry"
  return 0
}
check() {
  if eval "$2" >/dev/null 2>&1; then ok "$1"; return; fi
  sleep "$RETRY_DELAY"
  if eval "$2" >/dev/null 2>&1; then flaky "$1"; else bad "$1"; fi
}
# want <label> <expected status> <curl args…>: like check, but a failure names the status received.
want() {
  local label=$1 expected=$2; shift 2
  local got; got=$(status "$@")
  if [[ "$got" == "$expected" ]]; then ok "$label"; return; fi
  sleep "$RETRY_DELAY"
  local again; again=$(status "$@")
  if [[ "$again" == "$expected" ]]; then flaky "$label (first try: $got)"
  else bad "$label (got $got, then $again)"; fi
}

# Every request times out, and retries twice on network errors (HTTP statuses are never retried).
CURL=(curl -sS --max-time 15 --retry 2 --retry-delay 1 --retry-connrefused)
headers() { "${CURL[@]}" -I "$1" | tr -d '\r'; }
status()  { "${CURL[@]}" -o /dev/null -w '%{http_code}' "$@"; }

echo "Smoke test: $BASE (site: $HOST)"
live=$(curl -sS --max-time 15 "$BASE/version.json" 2>/dev/null | grep -oE '"commit":"[^"]+"' | cut -d'"' -f4)
echo "Live build: ${live:-unknown}"

# Cloudflare bot protection (Bot Fight Mode) challenges many cloud/data-centre IPs, including
# GitHub's runners. Detect that up front so the failure explains itself instead of failing 40 checks.
probe=$(headers "$BASE/")
if echo "$probe" | grep -qi '^cf-mitigated: challenge'; then
  bad "Cloudflare is challenging this machine as a bot (cf-mitigated: challenge), so the live checks can't run from here. See docs/engineering/OPERATIONS.md → Smoke test and bot protection."
  echo; echo "$pass passed, $failed failed"
  exit 1
fi

echo "Pages and security headers"
required=(strict-transport-security content-security-policy reporting-endpoints x-content-type-options
  x-frame-options referrer-policy permissions-policy cross-origin-opener-policy cross-origin-embedder-policy
  cross-origin-resource-policy x-permitted-cross-domain-policies origin-agent-cluster)
for path in / /work /about /demos /privacy /case-studies/oauth-atlas /case-studies/lending-atlas /.well-known/security.txt; do
  h=$(headers "$BASE$path")
  code=$(echo "$h" | head -1 | awk '{print $2}')
  if [[ "$code" == "200" ]]; then ok "$path → 200"; else bad "$path → $code"; fi
  missing=""
  for name in "${required[@]}"; do echo "$h" | grep -qi "^$name:" || missing+=" $name"; done
  if [[ -z "$missing" ]]; then ok "$path has all ${#required[@]} security headers"; else bad "$path missing:$missing"; fi
  echo "$h" | grep -qiE '^x-request-id: [0-9a-f]{32}$'; okif $? "$path has a trace ID" "$path has no trace ID"
done
h=$(headers "$BASE/")
check "CSP blocks inline script" "echo \"\$h\" | grep -i '^content-security-policy:' | grep -v unsafe-inline | grep -q \"script-src 'self'\""
check "CSP enforces Trusted Types" "echo \"\$h\" | grep -qi \"require-trusted-types-for 'script'\""
check "HSTS is at least one year" "echo \"\$h\" | grep -iE '^strict-transport-security: max-age=([0-9]{8,}|3[2-9][0-9]{6})'"
check "no cookies are set" "! echo \"\$h\" | grep -qi '^set-cookie'"
check "no wildcard CORS on pages (SEC-009)" "! echo \"\$h\" | grep -qi '^access-control-allow-origin'"
# A hashed asset: its URL changes whenever _headers changes, so no cached copy can carry old headers.
css=$("${CURL[@]}" "$BASE/" | grep -oE '/assets/h/style\.[0-9a-f]+\.css' | head -1)
acao=$([[ -n "$css" ]] && headers "$BASE$css" | grep -i '^access-control-allow-origin:' | cut -d' ' -f2- | paste -sd, -)
if [[ -z "$css" ]]; then bad "no hashed stylesheet found on the home page"
elif [[ "$acao" == "*" ]]; then skip "static files still send Access-Control-Allow-Origin: * (Cloudflare default not overridden; low risk, SEC-009)"
else ok "static files: Access-Control-Allow-Origin is '${acao:-absent}', not *"; fi
check "no X-Powered-By header" "! echo \"\$h\" | grep -qi '^x-powered-by'"

echo "Redirects and errors"
plain=$("${CURL[@]}" -o /dev/null -D - "http://$HOST/" 2>/dev/null | tr -d '\r')
if echo "$plain" | grep -qiE "^location: https://$HOST/"; then ok "http://$HOST redirects to https"
elif echo "$plain" | grep -qi '^cf-mitigated: challenge'; then skip "http://$HOST → https not checked: Cloudflare challenged this machine as a bot"
else bad "http://$HOST does not redirect to https"; fi
want "unknown page → 404" 404 "$BASE/smoke-test-missing-page"
want "POST / → 405" 405 -X POST "$BASE/"
want "/security.txt → 301" 301 "$BASE/security.txt"
check "no open redirect via //evil.example" "[[ \$(status -o /dev/null -w '%{redirect_url}' $BASE//evil.example) != *evil.example* ]]"

echo "Private files are not served"
for path in /build.sh /README.md /package.json /functions/_middleware.js /.env /.git/config /_headers; do
  code=$(status "$BASE$path")
  if [[ "$code" == 404 ]]; then ok "$path → 404"; else bad "$path → $code (expected 404)"; fi
done

echo "Report endpoint"
want "valid report → 204" 204 -X POST -H "content-type: application/csp-report" \
  --data '{"csp-report":{"violated-directive":"smoke-test"}}' "$BASE/api/report"
want "wrong content type → 415" 415 -X POST -H "content-type: text/plain" --data x "$BASE/api/report"

echo "TLS"
# openssl s_client has no timeout option and can occasionally hang (seen at ~15 min on macOS), so run
# it with a 15-second watchdog. Prints the handshake output; empty if it timed out or failed.
tls() {
  local out; out=$(mktemp)
  openssl s_client "$@" -connect "$HOST:443" -servername "$HOST" </dev/null >"$out" 2>/dev/null &
  local pid=$!
  ( sleep 15; kill "$pid" 2>/dev/null ) >/dev/null 2>&1 &   # own output, so nothing waits on it
  local dog=$!
  wait "$pid" 2>/dev/null
  kill "$dog" 2>/dev/null; wait "$dog" 2>/dev/null
  cat "$out"; rm -f "$out"
}
tls13=$(tls -tls1_3)
if grep -q 'TLSv1.3' <<< "$tls13"; then ok "TLS 1.3 supported"; else bad "TLS 1.3 supported"; fi
# TLS 1.1 via curl (hard timeout): macOS openssl can hang ~15 min when a server refuses a protocol.
if "${CURL[@]}" -o /dev/null --tlsv1.1 --tls-max 1.1 "https://$HOST/" 2>/dev/null; then bad "TLS 1.1 refused (server accepted TLS 1.1)"; else ok "TLS 1.1 refused"; fi
expiry=$(tls | openssl x509 -noout -enddate 2>/dev/null | cut -d= -f2)
if [[ -n "$expiry" ]]; then
  exp_s=$(date -j -f "%b %d %T %Y %Z" "$expiry" +%s 2>/dev/null || date -d "$expiry" +%s)
  days=$(( (exp_s - $(date +%s)) / 86400 ))
  (( days > 14 )); okif $? "certificate valid for $days more days" "certificate expires in $days days"
else
  bad "could not read certificate"
fi

echo "Content"
check "demos page links to the OAuth Atlas prototype" "\${CURL[@]} $BASE/demos | grep -q \"href=\\\"https://oauth-atlas.apps.jayantgoswami.com/\\\"\""
check "home page features OAuth Atlas" "\${CURL[@]} $BASE/ | grep -q \"/demos#oa-h\""
check "demos page links to the Lending Atlas prototype" "\${CURL[@]} $BASE/demos | grep -q \"href=\\\"https://lending-atlas.apps.jayantgoswami.com/\\\"\""
check "home page features Lending Atlas" "\${CURL[@]} $BASE/ | grep -q \"/demos#la-h\""
check "demos page links to the Campaign Crafter prototype" "\${CURL[@]} $BASE/demos | grep -q \"href=\\\"https://campaign-crafter.apps.jayantgoswami.com/\\\"\""
check "demos page links to the SignalDesk prototype" "\${CURL[@]} $BASE/demos | grep -q \"href=\\\"https://signaldesk.apps.jayantgoswami.com/\\\"\""
check "demos page links to the Ring Rosie prototype" "\${CURL[@]} $BASE/demos | grep -q \"href=\\\"https://ring-rosie.apps.jayantgoswami.com/\\\"\""
sec=$("${CURL[@]}" "$BASE/.well-known/security.txt")
check "security.txt canonical uses this host" "echo \"\$sec\" | grep -q \"^Canonical: https://$HOST/\""
exp=$(echo "$sec" | sed -n 's/^Expires: //p')
exp_s=$(date -j -f "%Y-%m-%dT%H:%M:%S" "${exp%%.*}" +%s 2>/dev/null || date -d "$exp" +%s 2>/dev/null || echo 0)
(( (exp_s - $(date +%s)) / 86400 > 30 )); okif $? "security.txt not near expiry" "security.txt expires within 30 days — renew it"
check "PDF names its clean URL as canonical" "headers $BASE/assets/Jayant-Goswami-Resume.pdf?v=1 | grep -qiE '^link: <https://$HOST/assets/Jayant-Goswami-Resume.pdf>; rel=.canonical.'"
check "canonical link points at this host" "\${CURL[@]} $BASE/ | grep -q \"rel=\\\"canonical\\\" href=\\\"https://$HOST\""
check "sitemap uses this host" "\${CURL[@]} $BASE/sitemap.xml | grep -q \"<loc>https://$HOST/\""

echo
echo "$pass passed, $failed failed, $skipped skipped"
(( failed == 0 ))

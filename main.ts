// Fastest Log Secret Redactor: mask API keys, emails and card numbers.
//
// Strategy, in the brief's exact order:
//   1. keys  - one global regex replace (the engine's literal search for
//      sk_/pk_/mfk_ makes this pass cheap);
//   2. emails - a hand scanner anchored on '@' via indexOf. The brief's
//      email regex is by far the slowest of the three when applied to the
//      whole text (it attempts a match at almost every word character and
//      backtracks), while '@' is comparatively rare, so expanding left and
//      right from each '@' is much faster and exactly equivalent (see
//      redactEmails below);
//   3. cards - one global regex replace.
//
// The file is read and written as latin1, so every input byte is one string
// character and the output bytes are the input bytes with only the matches
// replaced. Every character the three patterns name is ASCII, and every
// non-ASCII byte (>= 0x80) is a non-word character outside all three
// character classes, exactly as the corresponding UTF-8 text would read
// under JavaScript regexes without the u flag. So working on bytes gives
// byte-for-byte the same result as working on the decoded text, without
// paying for UTF-8 decode/encode.

// require, not import: with no package.json beside it, Node parses main.ts
// as CommonJS, and an import line would make it reparse the file as an ES
// module (the MODULE_TYPELESS_PACKAGE_JSON warning) on every run.
const { readdirSync, readFileSync, writeFileSync } = require('node:fs');

// Character-class flags for the email scanner, indexed by byte value:
//   1 = may appear in an email local part  [A-Za-z0-9._%+-]
//   2 = may appear in an email domain      [A-Za-z0-9.-]
//   4 = is a letter                        [A-Za-z]
const FLAGS = new Uint8Array(256);
for (let c = 65; c <= 90; c++) FLAGS[c] = 7; // A-Z: local + domain + letter
for (let c = 97; c <= 122; c++) FLAGS[c] = 7; // a-z
for (let c = 48; c <= 57; c++) FLAGS[c] = 3; // 0-9: local + domain
FLAGS[46] = 3; // '.' local + domain
FLAGS[45] = 3; // '-' local + domain
FLAGS[95] = 1; // '_' local only
FLAGS[37] = 1; // '%' local only
FLAGS[43] = 1; // '+' local only

// Replace every match of /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g
// with '[EMAIL]', exactly as String.replace with that regex would.
//
// Why expanding from each '@' gives the same matches: a match contains
// exactly one '@' (neither side's class includes it). For a fixed '@', the
// local part can only be a suffix of the maximal run of local-part
// characters ending at the '@', and whether the domain matches does not
// depend on how much of that run is taken, so the leftmost match using
// this '@' takes the whole run (clamped at the end of the previous match,
// where the regex search resumes). The domain part [A-Za-z0-9.-]+ is
// greedy and then gives characters back until a '.' followed by at least
// two letters can end the match, which is the rightmost such '.' inside
// the maximal domain run, with the match ending after the maximal run of
// letters following it; at least one domain character must precede that
// '.', so it sits at position >= at + 2. If no such '.' exists, no match
// uses this '@' and the search moves past it.
function redactEmails(s) {
  const n = s.length;
  let parts = null;
  let last = 0; // start of the not-yet-copied tail; also the resume point
  let pos = 0; // where the search for the next '@' starts
  for (;;) {
    const at = s.indexOf('@', pos);
    if (at < 0) break;
    let start = at;
    while (start > last && (FLAGS[s.charCodeAt(start - 1)] & 1)) start--;
    if (start === at) {
      pos = at + 1; // empty local part: no match uses this '@'
      continue;
    }
    let domainEnd = at + 1;
    while (domainEnd < n && (FLAGS[s.charCodeAt(domainEnd)] & 2)) domainEnd++;
    let end = -1;
    for (let dot = domainEnd - 3; dot >= at + 2; dot--) {
      if (
        s.charCodeAt(dot) === 46 && // '.'
        (FLAGS[s.charCodeAt(dot + 1)] & 4) &&
        (FLAGS[s.charCodeAt(dot + 2)] & 4)
      ) {
        end = dot + 3;
        while (end < domainEnd && (FLAGS[s.charCodeAt(end)] & 4)) end++;
        break;
      }
    }
    if (end < 0) {
      pos = at + 1; // domain cannot match: no match uses this '@'
      continue;
    }
    if (parts === null) parts = [];
    parts.push(s.slice(last, start), '[EMAIL]');
    last = end;
    pos = end;
  }
  if (parts === null) return s;
  parts.push(s.slice(last));
  return parts.join('');
}

const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inputDir).find((f) => f.endsWith('.in'));

const text = readFileSync(inputDir + '/' + name, 'latin1');
const redacted = redactEmails(
  text.replace(/(?:sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g, '[KEY]'),
).replace(/\b(?:\d{4}[- ]?){3}\d{4}\b/g, '[CARD]');

writeFileSync(outputDir + '/' + name.slice(0, -3) + '.out', redacted, 'latin1');

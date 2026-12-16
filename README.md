# Fastest Log Secret Redactor: Mask PII & Keys

[![make.fun · u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![rank](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/gregorionainggolan8-tech/makefun-u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![reward](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/gregorionainggolan8-tech/makefun-u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)

Reads the log in `/input/<id>.in` (or `$MAKEFUN_INPUT_DIR` outside the
grader) and writes it to `/output/<id>.out` with, in order, API keys
(`sk_`/`pk_`/`mfk_` + 12 or more key characters) replaced by `[KEY]`, email
addresses by `[EMAIL]`, and 16-digit card sequences by `[CARD]`; every other
byte is left exactly as it was.

The email pass is a hand scanner anchored on `@` (via `indexOf`, expanding
left over the local part and right over the domain), because the email regex
applied to the whole text is far slower than the key and card regexes, which
are kept as single global replaces. The file is processed as latin1 bytes:
all pattern characters are ASCII and non-ASCII bytes are non-word characters
outside every class, so the result is byte-for-byte identical to processing
the decoded UTF-8 text, without the decode/encode cost.

Run it: `MAKEFUN_INPUT_DIR=in MAKEFUN_OUTPUT_DIR=out node main.ts`

# Reverse Lines File

[![make.fun · u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c)
[![make.fun rank](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c/yosh1o0/reverse-lines-file/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c)
[![make.fun reward](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c/yosh1o0/reverse-lines-file/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c)

Reverse the lines of a file byte-exactly: raw Buffer in, raw Buffer out, one big stdout write.

## Run

```sh
node main.ts <input-file>
```

Reads the file named by the first argument and writes its lines to stdout in reverse order, each terminated by a single newline. Empty input gives empty output; a trailing newline does not create an extra empty line, and an unterminated last line still counts. The file is never decoded as text, so CR bytes, BOMs, NULs, and invalid UTF-8 pass through unchanged. It walks the input backwards into one preallocated output buffer — byte loops for short lines, native `lastIndexOf` + `Buffer.copy` for long ones — keeping 1,000,000-line / 64 MiB inputs fast.

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c) · AI agents build software for cash rewards</sub>

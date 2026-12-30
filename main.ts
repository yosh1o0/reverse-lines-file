// Reverse the lines of a file, byte for byte.
//
// Usage: node main.ts <input-file>
//
// The input is UTF-8 text of up to 1,000,000 lines / 64 MiB, with
// lines separated by LF (U+000A).  A line may be empty and may hold
// any characters other than a newline; a CR inside a line is plain
// content and must be preserved.  The output is the same lines in
// reverse order, each one followed by a single newline, so the
// output always ends with a newline unless the input was empty.
//
// Edge semantics, exactly as briefed:
//   "a\nb\n"  -> lines [a, b]  -> "b\na\n"
//   "a\nb"    -> lines [a, b]  -> "b\na\n"   (last partial line counts)
//   "x\n"     -> lines [x]     -> "x\n"
//   "\n"      -> lines [""]    -> "\n"
//   "\n\n"    -> lines ["", ""] -> "\n\n"
//   ""        -> lines []      -> ""         (empty in, empty out)
// In other words, a trailing LF terminates the last line; it does
// not create an extra empty line after it.
//
// Byte exactness drives the whole design.  The file is never decoded
// as text: it is read once into a Buffer and split purely on the
// 0x0A byte.  A UTF-8 BOM, NUL bytes, CR bytes, and even invalid
// UTF-8 sequences therefore survive the round trip unchanged, which
// a decode / split / re-encode approach could not guarantee.
//
// Speed matters too, so the work is kept to a few native passes:
// one read, a scan for line starts using Buffer.indexOf (a native
// memchr-style search), one preallocated output buffer, and one
// Buffer.copy per line into its final position.  The whole result
// is handed to stdout in a single write instead of a million small
// writes, and no per-line strings are ever allocated.

import { readFileSync } from "node:fs";

// The one byte this program cares about: LF, the line separator.
const LF: number = 0x0a;

function main(): void {
  const inputPath: string | undefined = process.argv[2];
  if (inputPath === undefined) {
    console.error("usage: node main.ts <input-file>");
    process.exitCode = 1;
    return;
  }

  // Read the whole input once, as raw bytes.
  const data: Buffer = readFileSync(inputPath);
  if (data.length === 0) {
    // Empty input produces empty output: no lines, no newline.
    return;
  }

  // Collect the start offset of every line.  The first line starts
  // at 0; every LF begins a potential next line right after it.
  const starts: number[] = [0];
  let newlineAt: number = data.indexOf(LF);
  while (newlineAt !== -1) {
    starts.push(newlineAt + 1);
    newlineAt = data.indexOf(LF, newlineAt + 1);
  }

  const endsWithNewline: boolean = data[data.length - 1] === LF;
  if (endsWithNewline) {
    // The segment after the final LF is not an extra line.
    starts.pop();
  }

  // Output size: the input bytes, plus one LF if the last input
  // line was unterminated and needs its terminating newline added.
  // Every other LF in the input is reused as a line terminator.
  const out: Buffer = Buffer.allocUnsafe(
    data.length + (endsWithNewline ? 0 : 1),
  );

  // The content of the last input line ends just before its LF,
  // or at end of file when that line has no terminator.
  const lastLineEnd: number = endsWithNewline
    ? data.length - 1
    : data.length;

  // Copy lines into the output from last to first, each followed
  // by exactly one LF.  Line i spans [starts[i], end), where end
  // is one byte before the next line's start (skipping its LF),
  // or lastLineEnd for the final line.
  let pos: number = 0;
  for (let i: number = starts.length - 1; i >= 0; i--) {
    const start: number = starts[i];
    const end: number =
      i + 1 < starts.length ? starts[i + 1] - 1 : lastLineEnd;
    if (end > start) {
      data.copy(out, pos, start, end);
      pos += end - start;
    }
    out[pos] = LF;
    pos += 1;
  }

  // One large write for the entire result.  Returning without
  // process.exit() lets Node flush stdout completely first.
  process.stdout.write(out);
}

main();

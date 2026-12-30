// Reverse the lines of a file, byte for byte.
//
// Usage: node main.ts <input-file>
//
// Input: UTF-8 text, up to 1,000,000 lines / 64 MiB, LF-separated.
// A line may be empty; a CR inside a line is content, preserved.
// Output: the same lines reversed, each followed by one newline,
// so output ends with a newline unless the input was empty.
//
// Edge semantics: "a\nb\n" and "a\nb" both give "b\na\n" (a
// trailing LF terminates the last line, it is not an extra empty
// line; an unterminated last line still counts), "x\n" -> "x\n",
// "\n" -> "\n", "\n\n" -> "\n\n", and "" -> "".
//
// Byte exactness drives the design: the file is never decoded as
// text, only read once into a Buffer and split on the 0x0A byte,
// so a BOM, NULs, CRs, and invalid UTF-8 all survive unchanged.
//
// Speed: benchmarking a million-line file showed collecting line
// starts, then Buffer.copy per line, loses to walking backwards
// into one preallocated output buffer (no starts array, no per-line
// strings, one stdout write).  Short lines are copied byte by byte
// (copy call overhead dominates there); longer ones use native
// lastIndexOf + Buffer.copy, chosen per line and by head sample.

import { readFileSync } from "node:fs";

// The one byte this program cares about: LF, the line separator.
const LF: number = 0x0a;

// Lines up to this many bytes are copied byte by byte (32 was the
// measured sweet spot); longer lines use native search + copy.
const SHORT_LINE: number = 32;

// Head sample for average line length; over LONG_AVERAGE the pure
// native-copy loop runs instead of the hybrid one.
const SAMPLE_BYTES: number = 65536;
const LONG_AVERAGE: number = 40;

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

  const endsWithNewline: boolean = data[data.length - 1] === LF;

  // Output is the input size, plus one LF when the last line was
  // unterminated and needs its terminator added.
  const out: Buffer = Buffer.allocUnsafe(
    data.length + (endsWithNewline ? 0 : 1),
  );

  // Estimate average line length from a head sample.  This only
  // chooses between two loops with identical output, so an
  // unrepresentative sample costs speed, never correctness.
  const sampleLength: number = Math.min(data.length, SAMPLE_BYTES);
  let sampleNewlines: number = 0;
  for (let i: number = 0; i < sampleLength; i++) {
    if (data[i] === LF) sampleNewlines++;
  }
  const averageLine: number =
    sampleLength / Math.max(1, sampleNewlines);

  // Walk backwards one line at a time: the current line ends at
  // `end` (exclusive) and everything after it is already written.
  // Starting `end` before a trailing LF makes that LF a terminator,
  // not an extra empty line; starting at EOF keeps an unterminated
  // last line.  Empty lines copy nothing, then write their LF, so
  // "\n" yields "\n" and "\n\n" yields "\n\n".  The walk ends when
  // a line starts at offset 0.
  let pos: number = 0;
  let end: number = endsWithNewline ? data.length - 1 : data.length;

  if (averageLine > LONG_AVERAGE) {
    // Long lines: native search and native copy for every line.
    for (;;) {
      const start: number =
        end === 0 ? 0 : data.lastIndexOf(LF, end - 1) + 1;
      if (end > start) {
        data.copy(out, pos, start, end);
        pos += end - start;
      }
      out[pos++] = LF;
      if (start === 0) break;
      end = start - 1;
    }
  } else {
    // Short lines: scan back by hand up to SHORT_LINE bytes; a
    // line longer than that falls back to native search + copy.
    for (;;) {
      let start: number = end;
      const limit: number = end > SHORT_LINE ? end - SHORT_LINE : 0;
      while (start > limit && data[start - 1] !== LF) start--;
      if (start > 0 && data[start - 1] !== LF) {
        start = data.lastIndexOf(LF, start - 1) + 1;
        data.copy(out, pos, start, end);
        pos += end - start;
      } else {
        for (let i: number = start; i < end; i++) out[pos++] = data[i];
      }
      out[pos++] = LF;
      if (start === 0) break;
      end = start - 1;
    }
  }

  // One large write; no process.exit(), so stdout flushes fully.
  process.stdout.write(out);
}

main();

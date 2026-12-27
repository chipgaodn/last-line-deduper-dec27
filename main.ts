// Last-Line Deduper: keep each distinct line at its last occurrence,
// in the order of those last occurrences, byte-exactly.
//
// Walk the lines backwards so the first time a line is met is its last
// occurrence. Very short lines (up to 3 bytes) pack exactly into a
// number key; longer lines are keyed by their latin1 slice, where one
// character is one byte, so string equality is byte equality and no
// decoding can drop a byte-order mark or fold an accent. The output is
// copied from the original bytes, never re-encoded.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const name = readdirSync("/input").find((f) => f.endsWith(".in")) ?? "";
const buf = readFileSync("/input/" + name);
const n = buf.length;
const outName = "/output/" + name.slice(0, -3) + ".out";

if (n === 0) {
  writeFileSync(outName, "");
} else {
  // Line starts by one byte scan: every line ends with one LF, the
  // last one too, and no line is empty, so lines <= n / 2.
  const starts = new Uint32Array((n >> 1) + 1);
  let lines = 0;
  starts[lines++] = 0;
  for (let i = 0; i < n; i++) {
    if (buf[i] === 10 && i + 1 < n) starts[lines++] = i + 1;
  }

  const text = buf.toString("latin1");
  const seenShort = new Set<number>();
  const seenLong = new Set<string>();
  const keep = new Uint8Array(lines);

  for (let i = lines - 1; i >= 0; i--) {
    const s = starts[i];
    const e = (i + 1 < lines ? starts[i + 1] : n) - 1; // index of the LF
    const len = e - s;
    if (len <= 3) {
      let key = len;
      for (let j = 0; j < len; j++) key = key * 256 + buf[s + j];
      if (!seenShort.has(key)) {
        seenShort.add(key);
        keep[i] = 1;
      }
    } else {
      const line = text.slice(s, e);
      if (!seenLong.has(line)) {
        seenLong.add(line);
        keep[i] = 1;
      }
    }
  }

  const out = Buffer.allocUnsafe(n);
  let pos = 0;
  for (let i = 0; i < lines; i++) {
    if (!keep[i]) continue;
    const s = starts[i];
    const e = i + 1 < lines ? starts[i + 1] : n;
    buf.copy(out, pos, s, e);
    pos += e - s;
  }
  writeFileSync(outName, out.subarray(0, pos));
}

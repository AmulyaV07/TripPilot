// Writes uploaded bytes to local disk and reads them back.
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

// The first bytes of a file must match its declared type.
const signatures = [
  { type: "image/jpeg", bytes: [0xff, 0xd8, 0xff] },
  { type: "image/png", bytes: [0x89, 0x50, 0x4e, 0x47] },
  { type: "image/gif", bytes: [0x47, 0x49, 0x46, 0x38] },
  { type: "application/pdf", bytes: [0x25, 0x50, 0x44, 0x46] },
];

const startsWith = (buffer, bytes) =>
  bytes.every((byte, index) => buffer[index] === byte);

export function sniffType(buffer) {
  if (!buffer || buffer.length < 12) return null;
  if (startsWith(buffer, signatures[0].bytes)) return "image/jpeg";
  if (startsWith(buffer, signatures[1].bytes)) return "image/png";
  if (startsWith(buffer, signatures[2].bytes)) return "image/gif";
  if (startsWith(buffer, signatures[3].bytes)) return "application/pdf";
  if (buffer.slice(0, 4).toString("ascii") === "RIFF") {
    return buffer.slice(8, 12).toString("ascii") === "WEBP"
      ? "image/webp"
      : null;
  }
  return null;
}

export function createMediaFiles({ root }) {
  const base = resolve(root);
  // Every stored path is inside the media root; anything else is refused.
  const inside = (relative) => {
    const full = resolve(join(base, relative));
    if (full !== base && !full.startsWith(`${base}/`)) {
      throw new Error("Refusing a path outside the media root");
    }
    return full;
  };

  return {
    root: base,
    async save(relative, buffer) {
      const full = inside(relative);
      await mkdir(dirname(full), { recursive: true });
      await writeFile(full, buffer);
      return relative;
    },
    async read(relative) {
      return readFile(inside(relative));
    },
    async remove(relative) {
      await unlink(inside(relative)).catch(() => {});
    },
  };
}

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// Minimal zero-dependency RGBA PNG encoder for crisp Hub PWA icons
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', compressed),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// Same picture as hub/public/icon.svg, on its 128-unit grid. Later shapes sit on top.
const SHAPES = [
  { rgb: [224, 122, 95], hit: (x, y) => Math.hypot(x - 44, y - 48) <= 22 },
  { rgb: [91, 141, 239], hit: (x, y) => inRoundedRect(x, y, 68, 28, 38, 38, 10) },
  // Triangle (46,74) (72,106) (20,106)
  { rgb: [61, 153, 112], hit: (x, y) => y >= 74 && y <= 106 && Math.abs(x - 46) <= ((y - 74) * 26) / 32 },
  { rgb: [234, 179, 8], hit: (x, y) => Math.hypot(x - 88, y - 90) <= 16 },
];
const BACKGROUND = [251, 248, 243];

function inRoundedRect(px, py, rx, ry, rw, rh, rad) {
  const cx = Math.max(rx + rad, Math.min(px, rx + rw - rad));
  const cy = Math.max(ry + rad, Math.min(py, ry + rh - rad));
  return Math.hypot(px - cx, py - cy) <= rad;
}

function colorAt(x, y) {
  let rgb = BACKGROUND;
  for (const s of SHAPES) if (s.hit(x, y)) rgb = s.rgb;
  return rgb;
}

/** Full-bleed square; maskable icons shrink the picture into the safe zone. */
function renderHubIcon(size, maskable = false) {
  const buf = Buffer.alloc(size * size * 4);
  const scale = maskable ? 0.8 : 1;
  const SAMPLES = 4; // per axis, for smooth edges
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const sum = [0, 0, 0];
      for (let sy = 0; sy < SAMPLES; sy++) {
        for (let sx = 0; sx < SAMPLES; sx++) {
          const u = ((x + (sx + 0.5) / SAMPLES) / size) * 128;
          const v = ((y + (sy + 0.5) / SAMPLES) / size) * 128;
          const rgb = colorAt((u - 64) / scale + 64, (v - 64) / scale + 64);
          for (let c = 0; c < 3; c++) sum[c] += rgb[c];
        }
      }
      const off = (y * size + x) * 4;
      for (let c = 0; c < 3; c++) buf[off + c] = Math.round(sum[c] / (SAMPLES * SAMPLES));
      buf[off + 3] = 255;
    }
  }
  return encodePng(size, size, buf);
}

const outDir = path.resolve(process.cwd(), 'hub/public');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'apple-touch-icon.png'), renderHubIcon(180, false));
fs.writeFileSync(path.join(outDir, 'icon-192.png'), renderHubIcon(192, false));
fs.writeFileSync(path.join(outDir, 'icon-512.png'), renderHubIcon(512, false));
fs.writeFileSync(path.join(outDir, 'icon-maskable-512.png'), renderHubIcon(512, true));
console.log('Generated Hub PWA PNG icons in hub/public/');

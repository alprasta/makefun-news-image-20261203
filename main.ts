// news-image-20261203 — "The World: Thursday 3 December 2026"
// A hand-drawn newspaper front page that sums up 3 December 2026's world news.
// Lead story: Warren Buffett dies at 96 (announced 1 Dec; tributes and market
// reaction dominated the 3 Dec news cycle). Also: Kim Jong Un's state visit to
// Beijing, Russian drone strikes on Kyiv, and the day's other top stories.
// Pure Node 22, no dependencies, no network, fully deterministic: the same
// bytes are written on every run. Writes /output/entry.png (1024x1024 PNG).

const fs = require("node:fs");
const zlib = require("node:zlib");

const W = 1024;
const H = 1024;

// ---- palette (newsprint) ----
const PAPER = [246, 241, 230];
const INK = [20, 20, 20];
const RED = [158, 27, 27];
const BLUE = [31, 58, 95];
const ORANGE = [214, 96, 20];
const GREY = [150, 144, 132];
const LIGHTGREY = [205, 198, 184];
const WHITE = [255, 255, 255];

// ---- pixel buffer ----
const px = new Uint8Array(W * H * 3);
for (let i = 0; i < W * H; i++) {
  px[i * 3] = PAPER[0];
  px[i * 3 + 1] = PAPER[1];
  px[i * 3 + 2] = PAPER[2];
}

function setPixel(x, y, c) {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}

function fillRect(x, y, w, h, c) {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(W, Math.ceil(x + w));
  const y1 = Math.min(H, Math.ceil(y + h));
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) setPixel(xx, yy, c);
  }
}

function hline(x, y, w, c) {
  fillRect(x, y, w, 1, c);
}

function vline(x, y, h, c) {
  fillRect(x, y, 1, h, c);
}

function rectOutline(x, y, w, h, t, c) {
  fillRect(x, y, w, t, c);
  fillRect(x, y + h - t, w, t, c);
  fillRect(x, y, t, h, c);
  fillRect(x + w - t, y, t, h, c);
}

// Bresenham line, thickness t (square brush).
function line(x0, y0, x1, y1, t, c) {
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let x = x0;
  let y = y0;
  const r = Math.floor(t / 2);
  for (;;) {
    fillRect(x - r, y - r, t, t, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x += sx;
    }
    if (e2 < dx) {
      err += dx;
      y += sy;
    }
  }
}

function polyline(points, t, c) {
  for (let i = 0; i + 1 < points.length; i++) {
    line(points[i][0], points[i][1], points[i + 1][0], points[i + 1][1], t, c);
  }
}

function disc(cx, cy, r, c) {
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) setPixel(x, y, c);
    }
  }
}

// Five-pointed star, outer radius r, inner radius r*0.45.
function star(cx, cy, r, c) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    pts.push([
      Math.round(cx + rad * Math.cos(ang)),
      Math.round(cy + rad * Math.sin(ang)),
    ]);
  }
  // Fill by scanline: for each y, collect edge crossings of the polygon.
  const ys = pts.map((p) => p[1]);
  const yMin = Math.min.apply(null, ys);
  const yMax = Math.max.apply(null, ys);
  for (let y = yMin; y <= yMax; y++) {
    const xs = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
        const t = (y - a[1]) / (b[1] - a[1]);
        xs.push(a[0] + t * (b[0] - a[0]));
      }
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++) {
        setPixel(x, y, c);
      }
    }
  }
}

// ---- 5x7 bitmap font (uppercase only; newspaper all-caps style) ----
// Each glyph is 7 rows of 5 characters; "#" is ink, "." is blank.
const FONT = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
};

// Width of one character cell (5 pixels + 1 pixel gap) at a given scale.
function textWidth(text, scale) {
  return text.length * 6 * scale - scale;
}

// Draw text at (x, y); align is "left", "center" or "right" around x.
function drawText(text, x, y, scale, color, align) {
  const upper = text.toUpperCase();
  let startX = x;
  if (align === "center") startX = x - Math.floor(textWidth(upper, scale) / 2);
  if (align === "right") startX = x - textWidth(upper, scale);
  let cx = startX;
  for (const ch of upper) {
    const glyph = FONT[ch] || FONT["?"];
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (glyph[row][col] === "1") {
          fillRect(cx + col * scale, y + row * scale, scale, scale, color);
        }
      }
    }
    cx += 6 * scale;
  }
}

// ---- PNG encoding (truecolour, no interlace, filter 0) ----
const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const out = Buffer.alloc(8 + data.length + 4);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}

function encodePNG() {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    sig,
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---- front-page layout (1024 x 1024) ----
// Outer frame.
rectOutline(16, 16, 992, 992, 4, INK);

// Masthead.
drawText("THE WORLD", 512, 44, 11, INK, "center");
fillRect(40, 132, 944, 3, INK);
drawText("THURSDAY 3 DECEMBER 2026", 512, 146, 3, INK, "center");
fillRect(40, 176, 944, 4, RED);

// Kicker: the Oracle of Omaha, 1930-2026.
fillRect(40, 188, 944, 36, INK);
drawText("THE ORACLE OF OMAHA  1930 - 2026", 512, 195, 3, WHITE, "center");

// Lead headline, two lines, dominant.
drawText("BUFFETT DIES", 512, 238, 11, INK, "center");
drawText("AT 96", 512, 322, 11, INK, "center");

// Deck: what happened, plainly.
drawText("THE LEGENDARY INVESTOR DIES PEACEFULLY AT 96", 512, 414, 3, INK, "center");
drawText("TRIBUTES POUR IN AS BERKSHIRE SHARES EDGE HIGHER", 512, 442, 3, INK, "center");

// ---- Lead art: Berkshire's rise, 1965 -> 2026 ----
// Panel with caption, bar chart of growth, red trend line, star at the peak.
rectOutline(40, 470, 944, 190, 3, INK);
drawText("BERKSHIRE: $20M (1965) TO $1.2 TRILLION (2026)", 56, 482, 2, INK, "left");
const baseY = 630;
const barX = [130, 250, 370, 490, 610, 730, 840];
const barTop = [612, 602, 590, 575, 560, 542, 520];
const barW = 72;
for (let i = 0; i < barX.length; i++) {
  fillRect(barX[i], barTop[i], barW, baseY - barTop[i], BLUE);
}
hline(120, baseY, 800, INK);
hline(120, 575, 800, LIGHTGREY);
drawText("$20M", 130, 596, 2, INK, "left");
drawText("1965", 130, 636, 2, GREY, "left");
drawText("2026", 872, 636, 2, GREY, "left");
polyline(
  [
    [166, 606],
    [286, 596],
    [406, 584],
    [526, 569],
    [646, 554],
    [766, 536],
    [876, 514],
  ],
  4,
  RED
);
star(876, 506, 16, RED);
drawText("$1.2 TRILLION", 700, 486, 2, RED, "left");

// Divider.
fillRect(40, 674, 944, 3, INK);

// ---- Story 2: Kim Jong Un in Beijing ----
drawText("KIM IN BEIJING", 40, 690, 6, INK, "left");
drawText("FIRST STATE VISIT TO CHINA IN 44 YEARS", 40, 742, 2, INK, "left");
drawText("RED CARPET AND TALKS WITH XI JINPING", 40, 764, 2, INK, "left");
// Armoured train on a red carpet.
fillRect(648, 786, 336, 6, RED); // carpet
fillRect(660, 706, 96, 56, INK); // locomotive
fillRect(764, 706, 96, 56, INK); // car 1
fillRect(868, 706, 96, 56, INK); // car 2
fillRect(660, 706, 96, 8, RED); // roof stripe
fillRect(764, 706, 96, 8, RED);
fillRect(868, 706, 96, 8, RED);
for (const wx of [672, 696, 776, 800, 880, 904]) {
  fillRect(wx, 724, 16, 18, PAPER);
}
for (const cx of [692, 732, 796, 836, 900, 940]) {
  disc(cx, 770, 10, INK);
  disc(cx, 770, 4, PAPER);
}

// Divider.
fillRect(40, 806, 944, 3, INK);

// ---- Story 3: Kyiv under fire ----
drawText("KYIV UNDER FIRE", 40, 822, 6, INK, "left");
drawText("RUSSIAN DRONES HIT THE CAPITAL; GERMAN", 40, 874, 2, INK, "left");
drawText("EMBASSY DAMAGED, EIGHT PEOPLE KILLED", 40, 896, 2, INK, "left");
// Burning skyline: dark blocks, orange flames, sparks.
fillRect(660, 862, 70, 66, INK);
fillRect(740, 838, 70, 90, INK);
fillRect(820, 874, 60, 54, INK);
fillRect(890, 850, 74, 78, INK);
for (const wx of [672, 694, 752, 774, 902, 924]) {
  fillRect(wx, 878, 12, 14, PAPER);
}
// Flames as stacked triangles (drawn with lines of increasing width).
function flame(x, base, h, c) {
  for (let i = 0; i < h; i++) {
    const w = Math.max(1, Math.round((h - i) * 0.45));
    fillRect(x - w, base - i, w * 2, 1, c);
  }
}
flame(695, 862, 52, ORANGE);
flame(775, 838, 64, ORANGE);
flame(920, 850, 56, RED);
flame(695, 862, 30, RED);
disc(720, 812, 3, ORANGE);
disc(800, 800, 3, ORANGE);
disc(950, 820, 3, RED);
disc(660, 830, 3, ORANGE);

// ---- Footer: the rest of the day ----
fillRect(40, 946, 944, 50, INK);
drawText("ALSO TODAY: INDIA APPROVES 850 SEATS - CAINE DIES AT 93", 512, 954, 2, WHITE, "center");
drawText("ALASKA QUAKE 7.5 - BRENT OIL ABOVE $96", 512, 976, 2, WHITE, "center");

// ---- write the image ----
function main() {
  const png = encodePNG();
  fs.mkdirSync("/output", { recursive: true });
  fs.writeFileSync("/output/entry.png", png);
  console.log("wrote /output/entry.png " + png.length + " bytes, " + W + "x" + H);
}

main();

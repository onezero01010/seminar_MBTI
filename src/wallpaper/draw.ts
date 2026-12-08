import {
  MIN_FONT_SIZE,
  fontSpec,
  palettes,
  sizes,
  type Palette,
  type TemplateId,
  type WallpaperDesign,
} from "./options";

/** 결과 이미지 크기 (세로형 휴대전화 배경화면) */
export const W = 1080;
export const H = 1920;
/** 위쪽 25%: 잠금화면 시계 자리 */
export const SAFE_TOP = H * 0.25;
/** 아래쪽 15%: 잠금화면 아이콘 자리 */
export const SAFE_BOTTOM = H * 0.85;

const TEXT_COLOR = "#3a3434";
const LINE_HEIGHT = 1.5;
const CARD_X = 100;
const CARD_W = W - CARD_X * 2;
const TEXT_W = CARD_W - 120;
const CARD_PAD_TOP = 116;
const CARD_PAD_BOTTOM = 72;

interface Layout {
  /** 문구 카드의 가운데 y */
  textCy: number;
  /** 문구 카드가 차지할 수 있는 최대 높이 */
  textH: number;
  character: { top: number; size: number };
}

const layouts: Record<TemplateId, Layout> = {
  path: { textCy: 850, textH: 620, character: { top: 1168, size: 400 } },
  sun: { textCy: 830, textH: 620, character: { top: 1168, size: 400 } },
  sprout: { textCy: 830, textH: 620, character: { top: 1222, size: 400 } },
  night: { textCy: 910, textH: 580, character: { top: 1214, size: 380 } },
};

/** 캐릭터가 없을 때는 문구를 화면 가운데에 크게 둔다. */
const noCharacterLayout: Record<TemplateId, { textCy: number; textH: number }> = {
  path: { textCy: 990, textH: 820 },
  sun: { textCy: 990, textH: 820 },
  sprout: { textCy: 990, textH: 820 },
  night: { textCy: 1030, textH: 780 },
};

// ---------------------------------------------------------------------------
// 줄바꿈

type Measure = (text: string) => number;

/**
 * 문구를 maxWidth 안에 들어가게 줄바꿈한다.
 * 사용자가 넣은 줄바꿈은 그대로 두고, 그 안에서는 띄어쓰기(어절) 단위로 나눈다.
 * 마지막 줄만 짧게 남지 않도록 줄 길이를 고르게 맞춘다.
 */
export function wrapText(text: string, maxWidth: number, measure: Measure): string[] {
  const lines: string[] = [];
  for (const paragraph of text.replace(/\r\n?/g, "\n").split("\n")) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push("");
      continue;
    }
    lines.push(...balancedWrap(words, maxWidth, measure));
  }
  while (lines.length > 0 && lines[0] === "") lines.shift();
  while (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
  return lines;
}

function balancedWrap(words: string[], maxWidth: number, measure: Measure) {
  const base = greedyWrap(words, maxWidth, measure);
  if (base.length < 2) return base;
  // 쉼표·마침표에서 끊어도 줄 수가 늘지 않으면 그쪽을 택한다 ("나는 먼저 듣고," / "함께 걷는 …").
  const clauses = splitClauses(words);
  if (clauses.length > 1) {
    const byClause = clauses.flatMap((clause) => evenWrap(clause, maxWidth, measure));
    if (byClause.length <= base.length) return byClause;
  }
  return evenWrap(words, maxWidth, measure);
}

function splitClauses(words: string[]) {
  const clauses: string[][] = [];
  let current: string[] = [];
  for (const word of words) {
    current.push(word);
    if (/[,.!?…~]$/.test(word)) {
      clauses.push(current);
      current = [];
    }
  }
  if (current.length) clauses.push(current);
  return clauses;
}

/** 줄 수는 그대로 두고 줄 길이를 고르게 맞춘다. */
function evenWrap(words: string[], maxWidth: number, measure: Measure) {
  const base = greedyWrap(words, maxWidth, measure);
  if (base.length < 2) return base;
  // 줄 수가 그대로인 가장 좁은 폭을 찾으면 줄 길이가 고르게 된다.
  let lo = maxWidth * 0.5;
  let hi = maxWidth;
  let best = base;
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    const attempt = greedyWrap(words, mid, measure);
    if (attempt.length === base.length) {
      best = attempt;
      hi = mid;
    } else {
      lo = mid;
    }
  }
  return best;
}

function greedyWrap(words: string[], maxWidth: number, measure: Measure) {
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    for (const piece of splitLongWord(word, maxWidth, measure)) {
      const next = current ? `${current} ${piece}` : piece;
      if (current && measure(next) > maxWidth) {
        lines.push(current);
        current = piece;
      } else {
        current = next;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

/** 한 어절이 한 줄보다 길면 글자 단위로 나눈다. */
function splitLongWord(word: string, maxWidth: number, measure: Measure) {
  if (measure(word) <= maxWidth) return [word];
  const pieces: string[] = [];
  let current = "";
  for (const char of Array.from(word)) {
    if (current && measure(current + char) > maxWidth) {
      pieces.push(current);
      current = char;
    } else {
      current += char;
    }
  }
  if (current) pieces.push(current);
  return pieces;
}

export interface TextFit {
  lines: string[];
  fontSize: number;
  lineHeight: number;
}

/** 정한 글자 크기에서 시작해, 영역에 다 들어갈 때까지(최소 크기까지만) 줄인다. */
export function fitText(
  text: string,
  maxWidth: number,
  maxHeight: number,
  baseSize: number,
  minSize: number,
  measureAt: (size: number) => Measure,
): TextFit {
  let size = baseSize;
  for (;;) {
    const lines = wrapText(text, maxWidth, measureAt(size));
    const lineHeight = Math.round(size * LINE_HEIGHT);
    if (lines.length * lineHeight <= maxHeight || size <= minSize) {
      return { lines, fontSize: size, lineHeight };
    }
    size = Math.max(minSize, size - 2);
  }
}

// ---------------------------------------------------------------------------
// 그리기

export interface DrawOptions {
  /** 문구가 비어 있을 때 안내용 예시를 옅게 보여 준다 (미리보기 전용). */
  placeholder?: string;
}

/** 배경화면 전체를 1080×1920 좌표계로 그린다. 미리보기와 저장 이미지가 같은 함수를 쓴다. */
export function drawWallpaper(
  ctx: CanvasRenderingContext2D,
  design: WallpaperDesign,
  characterImage: HTMLImageElement | null,
  options: DrawOptions = {},
) {
  const palette = palettes[design.color];
  drawBackground(ctx, design.template, palette);

  const hasCharacter = design.character !== "none" && characterImage !== null;
  const layout = layouts[design.template];
  const { textCy, textH } = hasCharacter ? layout : noCharacterLayout[design.template];

  const isPlaceholder = design.text.trim() === "";
  const text = isPlaceholder ? (options.placeholder ?? "") : design.text;
  drawTextCard(ctx, design, palette, text, textCy, textH, isPlaceholder);

  if (hasCharacter && characterImage) {
    const { top, size } = layout.character;
    ctx.drawImage(characterImage, W / 2 - size / 2, top, size, size);
  }
}

function drawTextCard(
  ctx: CanvasRenderingContext2D,
  design: WallpaperDesign,
  palette: Palette,
  text: string,
  cy: number,
  maxH: number,
  isPlaceholder: boolean,
) {
  const fit = fitText(
    text,
    TEXT_W,
    maxH - CARD_PAD_TOP - CARD_PAD_BOTTOM,
    sizes[design.size].base,
    MIN_FONT_SIZE,
    (size) => {
      ctx.font = fontSpec(design.font, size);
      return (s) => ctx.measureText(s).width;
    },
  );
  const blockH = Math.max(1, fit.lines.length) * fit.lineHeight;
  const cardH = CARD_PAD_TOP + blockH + CARD_PAD_BOTTOM;
  const cardTop = cy - cardH / 2;

  ctx.save();
  ctx.shadowColor = "rgba(80, 60, 50, 0.10)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 12;
  roundRect(ctx, CARD_X, cardTop, CARD_W, cardH, 56);
  ctx.fillStyle = "rgba(255, 255, 255, 0.62)";
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRect(ctx, CARD_X, cardTop, CARD_W, cardH, 56);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  drawMotif(ctx, design.template, palette, W / 2, cardTop + 64);

  ctx.save();
  ctx.font = fontSpec(design.font, fit.fontSize);
  ctx.fillStyle = TEXT_COLOR;
  ctx.globalAlpha = isPlaceholder ? 0.38 : 1;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const firstY = cardTop + CARD_PAD_TOP + fit.lineHeight / 2;
  fit.lines.forEach((line, i) => {
    ctx.fillText(line, W / 2, firstY + i * fit.lineHeight);
  });
  ctx.restore();
}

/** 문구 카드 위에 들어가는 작은 장식 (템플릿마다 다르다). */
function drawMotif(ctx: CanvasRenderingContext2D, template: TemplateId, p: Palette, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = p.deep;
  ctx.strokeStyle = p.deep;
  ctx.globalAlpha = 0.75;
  ctx.lineCap = "round";
  ctx.lineWidth = 4;
  // 양옆 짧은 선
  ctx.beginPath();
  ctx.moveTo(-90, 0);
  ctx.lineTo(-44, 0);
  ctx.moveTo(44, 0);
  ctx.lineTo(90, 0);
  ctx.stroke();
  if (template === "path") {
    ctx.fill(new Path2D("M0 -6 C-6 -18 -24 -16 -24 -2 C-24 10 -8 18 0 26 C8 18 24 10 24 -2 C24 -16 6 -18 0 -6 Z"));
  } else if (template === "sun") {
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
      ctx.lineTo(Math.cos(a) * 26, Math.sin(a) * 26);
      ctx.stroke();
    }
  } else if (template === "sprout") {
    ctx.beginPath();
    ctx.moveTo(0, 20);
    ctx.lineTo(0, 0);
    ctx.stroke();
    ctx.fill(new Path2D("M0 2 C-4 -14 -18 -22 -28 -20 C-26 -6 -14 4 0 2 Z"));
    ctx.fill(new Path2D("M0 -2 C4 -18 18 -26 28 -24 C26 -10 14 0 0 -2 Z"));
  } else {
    star(ctx, 0, 0, 22);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// 템플릿 배경

/** 템플릿 배경과 장식만 그린다 (문구·캐릭터 제외). 템플릿 고르기 미리보기에도 쓴다. */
export function drawBackground(ctx: CanvasRenderingContext2D, template: TemplateId, p: Palette) {
  if (template === "path") drawPath(ctx, p);
  else if (template === "sun") drawSun(ctx, p);
  else if (template === "sprout") drawSprout(ctx, p);
  else drawNight(ctx, p);
}

function drawPath(ctx: CanvasRenderingContext2D, p: Palette) {
  verticalGradient(ctx, [
    [0, p.bg],
    [1, p.bg2],
  ]);
  cloud(ctx, 210, 330, 1, 0.8);
  cloud(ctx, 880, 220, 0.8, 0.7);
  cloud(ctx, 820, 1300, 0.6, 0.5);
  fillPath(ctx, "M0 1480 C220 1410 460 1450 700 1420 C860 1400 990 1430 1080 1450 L1080 1920 L0 1920 Z", p.soft);
  fillPath(ctx, "M0 1660 C280 1590 640 1650 1080 1580 L1080 1920 L0 1920 Z", p.accent, 0.9);
  fillPath(
    ctx,
    "M330 1920 C420 1800 610 1730 566 1620 C540 1556 566 1504 540 1460 L552 1460 C590 1500 596 1556 616 1620 C668 1750 650 1820 790 1920 Z",
    "#fffaf0",
    0.92,
  );
  const flowers: [number, number][] = [
    [120, 1540],
    [250, 1500],
    [880, 1500],
    [990, 1530],
    [160, 1760],
    [930, 1720],
    [260, 1850],
    [860, 1840],
  ];
  for (const [x, y] of flowers) {
    flower(ctx, x, y, 14, "#ffffff", p.deep);
  }
}

function drawSun(ctx: CanvasRenderingContext2D, p: Palette) {
  verticalGradient(ctx, [
    [0, mix(p.bg, "#fff1d2", 0.55)],
    [0.5, p.bg],
    [1, p.bg2],
  ]);
  const sx = 880;
  const sy = 250;
  const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, 1000);
  glow.addColorStop(0, "rgba(255, 210, 130, 0.55)");
  glow.addColorStop(1, "rgba(255, 210, 130, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // 햇살 줄기
  ctx.save();
  ctx.fillStyle = "#ffffff";
  ctx.globalAlpha = 0.22;
  for (const [x1, y1, x2, y2] of [
    [-120, 900, -40, 1180],
    [80, 1560, 300, 1760],
    [560, 1920, 780, 1920],
  ]) {
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = "#ffcf73";
  ctx.lineWidth = 16;
  ctx.lineCap = "round";
  for (let i = 0; i < 12; i++) {
    const a = (Math.PI * 2 * i) / 12 + 0.13;
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(a) * 160, sy + Math.sin(a) * 160);
    ctx.lineTo(sx + Math.cos(a) * 214, sy + Math.sin(a) * 214);
    ctx.stroke();
  }
  ctx.restore();
  circle(ctx, sx, sy, 124, "#ffd98c");
  circle(ctx, sx, sy, 92, "#ffe4a6");

  ellipse(ctx, 200, 1990, 520, 300, p.accent, 0.55);
  ellipse(ctx, 560, 1980, 820, 360, p.soft);
  const dots: [number, number][] = [
    [160, 760],
    [950, 900],
    [120, 1300],
    [980, 1380],
  ];
  for (const [x, y] of dots) circle(ctx, x, y, 9, "#ffffff", 0.8);
}

function drawSprout(ctx: CanvasRenderingContext2D, p: Palette) {
  verticalGradient(ctx, [
    [0, p.bg],
    [1, p.bg2],
  ]);
  const leaf = "#a8cf98";
  const leafDeep = "#86b876";

  // 떨어지는 작은 잎
  const falling: [number, number, number][] = [
    [230, 260, 0.6],
    [860, 400, 2.4],
    [140, 560, -0.4],
    [960, 640, 2.9],
  ];
  for (const [x, y, a] of falling) drawLeaf(ctx, x, y, 44, a, leaf, 0.55);

  // 양옆 덩굴
  strokePath(ctx, "M60 1920 C20 1700 130 1560 80 1380 C40 1240 120 1120 70 980 C40 900 70 820 96 760", leafDeep, 9, 0.8);
  strokePath(ctx, "M1020 1920 C1060 1760 960 1640 1010 1480 C1040 1380 990 1300 1004 1200", leafDeep, 9, 0.8);
  const leaves: [number, number, number][] = [
    [72, 1760, -0.5],
    [92, 1600, Math.PI + 0.6],
    [90, 1440, -0.6],
    [70, 1290, Math.PI + 0.5],
    [92, 1130, -0.5],
    [66, 980, Math.PI + 0.6],
    [84, 840, -0.7],
    [1010, 1780, Math.PI + 0.5],
    [1000, 1620, -0.5],
    [1018, 1470, Math.PI + 0.6],
    [1006, 1320, -0.4],
  ];
  leaves.forEach(([x, y, a], i) => drawLeaf(ctx, x, y, 78, a, i % 2 ? leafDeep : leaf, 0.95));

  fillPath(ctx, "M0 1690 C300 1630 780 1630 1080 1690 L1080 1920 L0 1920 Z", mix(p.bg2, "#cfe3c3", 0.7));
  fillPath(ctx, "M0 1790 C360 1740 700 1760 1080 1730 L1080 1920 L0 1920 Z", mix(p.accent, "#b9d6ac", 0.6), 0.8);
  ctx.save();
  ctx.strokeStyle = leafDeep;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  for (const x of [170, 230, 330, 750, 840, 920]) {
    ctx.beginPath();
    ctx.moveTo(x, 1700);
    ctx.quadraticCurveTo(x - 6, 1676, x - 14, 1660);
    ctx.moveTo(x + 10, 1702);
    ctx.quadraticCurveTo(x + 14, 1680, x + 22, 1666);
    ctx.stroke();
  }
  ctx.restore();
}

function drawNight(ctx: CanvasRenderingContext2D, p: Palette) {
  const sky = "#4a4f7c";
  verticalGradient(ctx, [
    [0, sky],
    [0.14, mix(sky, p.bg, 0.3)],
    [0.28, mix(sky, p.bg, 0.72)],
    [0.42, p.bg],
    [1, p.bg2],
  ]);
  const stars: [number, number, number][] = [
    [140, 150, 14],
    [330, 90, 9],
    [520, 210, 11],
    [260, 340, 8],
    [660, 110, 8],
    [980, 520, 9],
    [110, 470, 10],
    [420, 420, 6],
    [700, 360, 7],
    [960, 130, 7],
  ];
  ctx.save();
  ctx.fillStyle = "#fffaf0";
  for (const [x, y, r] of stars) {
    ctx.globalAlpha = 0.85;
    star(ctx, x, y, r);
    ctx.fill();
  }
  ctx.restore();

  const mx = 830;
  const my = 290;
  const glow = ctx.createRadialGradient(mx, my, 40, mx, my, 260);
  glow.addColorStop(0, "rgba(255, 241, 193, 0.22)");
  glow.addColorStop(1, "rgba(255, 241, 193, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, 700);
  // 초승달: 따로 그린 둥근 달에서 겹치는 원을 지워 낸 뒤 붙인다 (가장자리에 테두리가 남지 않게).
  const moon = document.createElement("canvas");
  moon.width = 200;
  moon.height = 200;
  const m = moon.getContext("2d");
  if (m) {
    m.fillStyle = "#fff1c1";
    m.beginPath();
    m.arc(100, 100, 92, 0, Math.PI * 2);
    m.fill();
    m.globalCompositeOperation = "destination-out";
    m.beginPath();
    m.arc(140, 74, 84, 0, Math.PI * 2);
    m.fill();
    ctx.drawImage(moon, mx - 100, my - 100);
  }

  fillPath(ctx, "M0 1600 C260 1530 520 1600 760 1560 C900 1536 1000 1556 1080 1580 L1080 1920 L0 1920 Z", p.soft);
  fillPath(ctx, "M0 1720 C340 1660 720 1730 1080 1670 L1080 1920 L0 1920 Z", p.accent, 0.85);
  const fireflies: [number, number][] = [
    [180, 1500],
    [900, 1470],
    [300, 1640],
    [800, 1650],
  ];
  for (const [x, y] of fireflies) {
    circle(ctx, x, y, 22, "#fff1c1", 0.25);
    circle(ctx, x, y, 8, "#fff1c1", 0.9);
  }
}

// ---------------------------------------------------------------------------
// 도형 도우미

function verticalGradient(ctx: CanvasRenderingContext2D, stops: [number, string][]) {
  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);
}

function fillPath(ctx: CanvasRenderingContext2D, d: string, color: string, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fill(new Path2D(d));
  ctx.restore();
}

function strokePath(ctx: CanvasRenderingContext2D, d: string, color: string, width: number, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.stroke(new Path2D(d));
  ctx.restore();
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function ellipse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
  alpha = 1,
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function cloud(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, alpha: number) {
  const parts: [number, number, number, number][] = [
    [0, 0, 92, 50],
    [-72, 16, 62, 38],
    [74, 18, 66, 36],
    [-10, -30, 56, 42],
  ];
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  for (const [dx, dy, rx, ry] of parts) {
    const cx = x + dx * s;
    const cy = y + dy * s;
    ctx.moveTo(cx + rx * s, cy);
    ctx.ellipse(cx, cy, rx * s, ry * s, 0, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.restore();
}

function flower(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, petal: string, center: string) {
  ctx.save();
  ctx.fillStyle = petal;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (Math.PI * 2 * i) / 5;
    const px = x + Math.cos(a) * r * 0.75;
    const py = y + Math.sin(a) * r * 0.75;
    ctx.moveTo(px + r * 0.6, py);
    ctx.arc(px, py, r * 0.6, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.globalAlpha = 0.7;
  ctx.fillStyle = center;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  angle: number,
  color: string,
  alpha = 1,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(len * 0.3, -len * 0.36, len * 0.72, -len * 0.34, len, 0);
  ctx.bezierCurveTo(len * 0.72, len * 0.34, len * 0.3, len * 0.36, 0, 0);
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.globalAlpha = alpha * 0.5;
  ctx.lineWidth = Math.max(2, len * 0.04);
  ctx.beginPath();
  ctx.moveTo(len * 0.12, 0);
  ctx.lineTo(len * 0.82, 0);
  ctx.stroke();
  ctx.restore();
}

/** 네 갈래 별 경로 (fill은 호출한 쪽에서) */
function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const k = r * 0.22;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + k, y - k, x + r, y);
  ctx.quadraticCurveTo(x + k, y + k, x, y + r);
  ctx.quadraticCurveTo(x - k, y + k, x - r, y);
  ctx.quadraticCurveTo(x - k, y - k, x, y - r);
  ctx.closePath();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** 두 색을 t 비율로 섞는다 (#rrggbb). */
export function mix(a: string, b: string, t: number) {
  const pa = parseHex(a);
  const pb = parseHex(b);
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

function parseHex(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}


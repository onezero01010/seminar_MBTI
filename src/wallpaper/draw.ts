import { getTemplateImage, isImageTemplate } from "./images";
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

/** 문구 카드의 가운데 y와, 카드가 차지할 수 있는 최대 높이 */
const CARD_AREA = { cy: 990, maxH: 820 };
/** 인물 그림이 있는 템플릿은 얼굴(y≈1270부터)을 가리지 않게 카드를 위쪽에 둔다. */
const CARD_AREA_ABOVE_PEOPLE = { cy: 860, maxH: 740 };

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
  options: DrawOptions = {},
) {
  // 그림 템플릿은 색이 정해져 있어 고른 배경 색상을 쓰지 않는다.
  const palette = palettes[isImageTemplate(design.template) ? "ivory" : design.color];
  const area = design.template === "walk" ? CARD_AREA_ABOVE_PEOPLE : CARD_AREA;
  drawBackground(ctx, design.template, palette);

  const isPlaceholder = design.text.trim() === "";
  const text = isPlaceholder ? (options.placeholder ?? "") : design.text;
  drawTextCard(ctx, design, palette, text, area.cy, area.maxH, isPlaceholder);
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
  if (template === "spring") {
    flower(ctx, 0, 0, 26, BLOSSOM, BLOSSOM_CENTER);
  } else if (template === "summer") {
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
  } else if (template === "autumn") {
    mapleLeaf(ctx, 0, 0, 28, 0.2, AUTUMN_COLORS[0]);
  } else if (template === "walk") {
    // 작은 십자가
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(0, 26);
    ctx.moveTo(-16, -8);
    ctx.lineTo(16, -8);
    ctx.stroke();
  } else {
    snowflake(ctx, 0, 0, 28, p.deep);
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// 템플릿 배경 (사계절)
// 하늘과 언덕은 고른 배경 색상을 따르고, 꽃·바다·단풍·눈 같은 계절 장식은 제 색을 유지한다.

/** 템플릿 배경과 장식만 그린다 (문구 제외). 템플릿 고르기 미리보기에도 쓴다. */
export function drawBackground(ctx: CanvasRenderingContext2D, template: TemplateId, p: Palette) {
  if (template === "spring") drawSpring(ctx, p);
  else if (template === "summer") drawSummer(ctx, p);
  else if (template === "autumn") drawAutumn(ctx, p);
  else if (template === "walk") drawImageTemplate(ctx, template);
  else drawWinter(ctx, p);
}

/** 그림 파일 템플릿. 그림이 아직 없으면 비슷한 색으로 채워 둔다. */
function drawImageTemplate(ctx: CanvasRenderingContext2D, template: TemplateId) {
  const image = getTemplateImage(template);
  if (image) {
    ctx.drawImage(image, 0, 0, W, H);
  } else {
    verticalGradient(ctx, [
      [0, "#fae3cb"],
      [1, "#fdf3dc"],
    ]);
  }
}

const BLOSSOM = "#f7b9c4";
const BLOSSOM_LIGHT = "#fcd9de";
const BLOSSOM_CENTER = "#e07f92";

/** 봄: 벚꽃 가지와 흩날리는 꽃잎, 튤립 언덕 */
function drawSpring(ctx: CanvasRenderingContext2D, p: Palette) {
  verticalGradient(ctx, [
    [0, p.bg],
    [1, mix(p.bg2, "#fde3e6", 0.4)],
  ]);
  cloud(ctx, 230, 400, 0.9, 0.75);
  cloud(ctx, 900, 1330, 0.6, 0.6);

  // 벚꽃 가지
  const bark = "#a98470";
  strokePath(ctx, "M1110 70 C960 100 850 190 660 196", bark, 20);
  strokePath(ctx, "M900 146 C850 90 780 70 716 66", bark, 12);
  strokePath(ctx, "M960 112 C950 220 900 290 896 370", bark, 12);
  const blossoms: [number, number, number][] = [
    [1040, 60, 50],
    [980, 150, 56],
    [880, 110, 46],
    [800, 190, 52],
    [716, 66, 40],
    [790, 62, 32],
    [660, 196, 42],
    [730, 230, 28],
    [936, 250, 44],
    [896, 370, 40],
    [1040, 200, 38],
    [858, 300, 26],
  ];
  blossoms.forEach(([x, y, r], i) => flower(ctx, x, y, r, i % 3 === 1 ? BLOSSOM_LIGHT : BLOSSOM, BLOSSOM_CENTER));

  // 흩날리는 꽃잎
  const petals: [number, number, number][] = [
    [560, 330, 0.5],
    [410, 210, -0.6],
    [120, 560, 1.1],
    [700, 470, 2.2],
    [1000, 560, 0.3],
    [48, 860, -0.4],
    [1030, 900, 1.8],
    [56, 1220, 0.8],
    [1020, 1180, -0.8],
    [300, 1450, 0.2],
    [720, 1480, 1.5],
  ];
  for (const [x, y, a] of petals) petal(ctx, x, y, 34, a, BLOSSOM);

  butterfly(ctx, 190, 1420, 1, "#f6cf7a");

  fillPath(ctx, "M0 1580 C240 1500 480 1560 720 1520 C880 1494 1000 1520 1080 1545 L1080 1920 L0 1920 Z", mix(p.soft, "#cfe6bf", 0.65));
  fillPath(ctx, "M0 1720 C300 1650 700 1720 1080 1640 L1080 1920 L0 1920 Z", mix(p.accent, "#aed59a", 0.7));
  const tulips: [number, number, number, string][] = [
    [110, 1760, 1, "#f08f9c"],
    [220, 1800, 1.15, "#f9cc6b"],
    [340, 1770, 0.95, "#ffffff"],
    [730, 1780, 1, "#f9cc6b"],
    [850, 1760, 1.15, "#f08f9c"],
    [970, 1740, 1, "#c7a5de"],
  ];
  for (const [x, y, s, color] of tulips) tulip(ctx, x, y, s, color);
  const daisies: [number, number][] = [
    [80, 1650],
    [420, 1650],
    [560, 1720],
    [640, 1610],
    [900, 1610],
    [480, 1850],
    [620, 1860],
  ];
  for (const [x, y] of daisies) flower(ctx, x, y, 18, "#ffffff", "#f0b23e");
}

/** 여름: 햇살과 뭉게구름, 돛단배가 떠 있는 바닷가 */
function drawSummer(ctx: CanvasRenderingContext2D, p: Palette) {
  verticalGradient(ctx, [
    [0, mix(p.bg2, "#bfe3f5", 0.5)],
    [0.6, p.bg],
    [1, p.bg],
  ]);
  const sx = 860;
  const sy = 240;
  const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, 640);
  glow.addColorStop(0, "rgba(255, 220, 130, 0.55)");
  glow.addColorStop(1, "rgba(255, 220, 130, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.strokeStyle = "#ffc95e";
  ctx.lineWidth = 16;
  ctx.lineCap = "round";
  for (let i = 0; i < 12; i++) {
    const a = (Math.PI * 2 * i) / 12 + 0.13;
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(a) * 146, sy + Math.sin(a) * 146);
    ctx.lineTo(sx + Math.cos(a) * 192, sy + Math.sin(a) * 192);
    ctx.stroke();
  }
  ctx.restore();
  circle(ctx, sx, sy, 114, "#ffd57e");
  circle(ctx, sx, sy, 86, "#ffe3a0");

  cloud(ctx, 230, 260, 1.35, 0.9);
  cloud(ctx, 640, 440, 0.85, 0.8);
  cloud(ctx, 1000, 520, 0.6, 0.7);

  // 갈매기
  for (const [x, y, s] of [
    [420, 480, 1],
    [500, 430, 0.7],
  ]) {
    strokePath(
      ctx,
      `M${x - 38 * s} ${y - 8 * s} Q${x - 18 * s} ${y - 26 * s} ${x} ${y} Q${x + 18 * s} ${y - 26 * s} ${x + 38 * s} ${y - 8 * s}`,
      "#7b8794",
      6,
      0.7,
    );
  }

  // 바다
  fillPath(ctx, "M0 1470 L1080 1470 L1080 1920 L0 1920 Z", mix(p.accent, "#8fd0e6", 0.75));
  sailboat(ctx, 830, 1490, 1);
  fillPath(ctx, `${waveTop(1540, 90, 16)} L1080 1920 L0 1920 Z`, mix(p.accent, "#6fbfdc", 0.8));
  fillPath(ctx, `${waveTop(1620, 135, 18)} L1080 1920 L0 1920 Z`, mix(p.accent, "#58adcf", 0.85));
  for (const [x, y] of [
    [160, 1510],
    [460, 1500],
    [330, 1590],
    [960, 1595],
  ]) {
    strokePath(ctx, `M${x} ${y} q22 -14 44 0 q22 14 44 0`, "#ffffff", 6, 0.7);
  }

  // 모래사장
  fillPath(ctx, "M0 1730 C220 1680 420 1760 640 1720 C820 1688 960 1710 1080 1740 L1080 1920 L0 1920 Z", "#ffffff", 0.85);
  fillPath(ctx, "M0 1756 C220 1706 420 1786 640 1746 C820 1714 960 1736 1080 1766 L1080 1920 L0 1920 Z", "#f8e3b6");
  for (const [x, y] of [
    [90, 1870],
    [420, 1840],
    [520, 1890],
    [700, 1810],
    [1010, 1850],
  ]) {
    circle(ctx, x, y, 6, "#dcbb7e", 0.8);
  }
  starfish(ctx, 240, 1820, 52, "#f49a7c");
  shell(ctx, 860, 1850, 1);
}

const AUTUMN_COLORS = ["#e98a4e", "#f0b14c", "#d9694a", "#f3c969"];

/** 가을: 흩날리는 단풍·은행잎, 알록달록한 나무와 도토리·버섯 */
function drawAutumn(ctx: CanvasRenderingContext2D, p: Palette) {
  verticalGradient(ctx, [
    [0, p.bg],
    [1, mix(p.bg2, "#fbdcb4", 0.6)],
  ]);
  cloud(ctx, 820, 250, 0.9, 0.7);

  const leaves: [number, number, number, number, "maple" | "ginkgo"][] = [
    [130, 130, 64, -0.4, "maple"],
    [340, 250, 52, 0.5, "ginkgo"],
    [580, 110, 46, 0.9, "maple"],
    [960, 110, 60, 0.3, "ginkgo"],
    [150, 430, 48, 0.8, "ginkgo"],
    [640, 420, 44, -0.7, "maple"],
    [950, 450, 62, -0.3, "maple"],
    [48, 760, 40, 0.2, "maple"],
    [1036, 820, 42, -0.6, "ginkgo"],
    [46, 1160, 42, -0.5, "ginkgo"],
    [1034, 1200, 40, 0.6, "maple"],
    [440, 1450, 40, 0.4, "maple"],
  ];
  leaves.forEach(([x, y, r, a, kind], i) => {
    if (kind === "maple") mapleLeaf(ctx, x, y, r, a, i % 4 === 2 ? AUTUMN_COLORS[2] : AUTUMN_COLORS[0]);
    else ginkgoLeaf(ctx, x, y, r, a, i % 2 ? AUTUMN_COLORS[1] : AUTUMN_COLORS[3]);
  });

  fillPath(ctx, "M0 1590 C260 1500 520 1590 780 1540 C920 1514 1020 1530 1080 1550 L1080 1920 L0 1920 Z", mix(p.soft, "#f4cf98", 0.6));
  const trees: [number, number, number, string][] = [
    [120, 1620, 1, AUTUMN_COLORS[0]],
    [262, 1610, 0.75, AUTUMN_COLORS[1]],
    [810, 1600, 0.75, AUTUMN_COLORS[2]],
    [960, 1620, 1.05, AUTUMN_COLORS[1]],
  ];
  for (const [x, y, s, color] of trees) roundTree(ctx, x, y, s, color);
  fillPath(ctx, "M0 1690 C320 1620 700 1700 1080 1630 L1080 1920 L0 1920 Z", mix(p.accent, "#e8b26c", 0.65));

  mushroom(ctx, 200, 1800, 1);
  mushroom(ctx, 286, 1816, 0.65);
  acorn(ctx, 800, 1800, 1, -0.3);
  acorn(ctx, 890, 1816, 0.85, 0.4);
  mapleLeaf(ctx, 480, 1780, 40, 1.2, AUTUMN_COLORS[2]);
  ginkgoLeaf(ctx, 620, 1840, 42, -0.9, AUTUMN_COLORS[3]);
  mapleLeaf(ctx, 1010, 1750, 36, -0.8, AUTUMN_COLORS[0]);
  ginkgoLeaf(ctx, 70, 1850, 40, 0.7, AUTUMN_COLORS[3]);
}

/** 겨울: 함박눈과 눈 덮인 나무, 불 켜진 작은 집과 눈사람 */
function drawWinter(ctx: CanvasRenderingContext2D, p: Palette) {
  verticalGradient(ctx, [
    [0, mix(p.accent, "#a3c2ec", 0.8)],
    [0.45, mix(p.bg2, "#d9e7f8", 0.75)],
    [1, p.bg],
  ]);
  const flakes: [number, number, number][] = [
    [150, 160, 50],
    [900, 200, 62],
    [540, 100, 36],
    [330, 380, 34],
    [720, 420, 40],
    [110, 520, 32],
    [1000, 500, 34],
  ];
  for (const [x, y, r] of flakes) snowflake(ctx, x, y, r, "#ffffff", 0.95);
  const snow: [number, number, number][] = [
    [60, 300, 11],
    [260, 240, 14],
    [420, 180, 9],
    [470, 330, 12],
    [640, 250, 13],
    [760, 110, 10],
    [830, 350, 9],
    [1020, 340, 13],
    [1000, 70, 9],
    [340, 70, 11],
    [560, 480, 9],
    [230, 480, 8],
    [50, 760, 12],
    [1034, 720, 10],
    [44, 1010, 9],
    [1040, 1000, 13],
    [54, 1290, 12],
    [1030, 1270, 10],
    [420, 1450, 11],
    [600, 1480, 9],
  ];
  for (const [x, y, r] of snow) circle(ctx, x, y, r, "#ffffff", 0.9);

  fillPath(ctx, "M0 1580 C240 1490 500 1580 760 1530 C900 1504 1010 1520 1080 1545 L1080 1920 L0 1920 Z", mix(p.soft, "#dce7f3", 0.6));
  pine(ctx, 90, 1640, 1);
  pine(ctx, 220, 1630, 0.72);
  cottage(ctx, 850, 1660);
  pine(ctx, 1020, 1660, 0.9);
  fillPath(ctx, "M0 1690 C300 1610 720 1700 1080 1630 L1080 1920 L0 1920 Z", "#ffffff", 0.95);
  fillPath(ctx, "M0 1830 C360 1770 720 1850 1080 1790 L1080 1920 L0 1920 Z", mix(p.bg2, "#e3ecf6", 0.6), 0.8);
  snowman(ctx, 300, 1800, p.deep);
}

// ---------------------------------------------------------------------------
// 계절 장식

/** 끝이 살짝 갈라진 벚꽃잎 한 장 */
function petal(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, angle: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(len / 40, len / 40);
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = color;
  ctx.fill(new Path2D("M0 0 C10 -20 30 -18 40 -7 L34 0 L40 7 C30 18 10 20 0 0 Z"));
  ctx.restore();
}

function tulip(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  strokePath(ctx, "M0 -60 L0 50", "#6fa865", 8);
  fillPath(ctx, "M0 50 C-8 14 -30 0 -40 -8 C-42 24 -24 46 0 50 Z", "#84bd76");
  fillPath(ctx, "M0 50 C8 20 28 6 38 0 C40 28 24 48 0 50 Z", "#84bd76");
  fillPath(ctx, "M-30 -112 L-14 -94 L0 -118 L14 -94 L30 -112 C36 -72 24 -50 0 -50 C-24 -50 -36 -72 -30 -112 Z", color);
  ctx.restore();
}

function butterfly(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.3);
  ctx.scale(s, s);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    fillPath(ctx, "M2 0 C14 -40 52 -46 54 -20 C55 0 30 8 2 4 Z", color);
    fillPath(ctx, "M2 4 C24 6 42 18 34 32 C24 44 6 26 2 8 Z", mix(color, "#ffffff", 0.35));
    ctx.restore();
  }
  strokePath(ctx, "M0 -14 L0 22", "#7a6358", 7);
  strokePath(ctx, "M0 -14 Q-4 -28 -14 -32 M0 -14 Q4 -28 14 -32", "#7a6358", 3);
  ctx.restore();
}

/** 왼쪽 끝에서 오른쪽 끝까지 이어지는 물결 윗선 */
function waveTop(y: number, half: number, amp: number) {
  let d = `M0 ${y}`;
  for (let x = 0, i = 0; x < W; x += half, i++) {
    d += ` q${half / 2} ${i % 2 ? amp : -amp} ${half} 0`;
  }
  return d;
}

function sailboat(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  strokePath(ctx, "M0 0 L0 -150", "#9a7560", 8);
  fillPath(ctx, "M10 -146 C62 -106 80 -62 84 -22 L10 -22 Z", "#ffffff");
  fillPath(ctx, "M-10 -126 C-44 -90 -58 -56 -62 -22 L-10 -22 Z", "#f7a58d");
  fillPath(ctx, "M-92 -6 L96 -6 C88 36 62 54 40 54 L-40 54 C-66 54 -86 34 -92 -6 Z", "#c98a63");
  ctx.restore();
}

function starfish(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.25);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = r * 0.32;
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI * i) / 5 - Math.PI / 2;
    const d = i % 2 ? r * 0.4 : r * 0.86;
    ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const a = (Math.PI * 2 * i) / 5 - Math.PI / 2;
    circle(ctx, Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48, r * 0.08, "#ffffff", 0.75);
  }
  ctx.restore();
}

function shell(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.rotate(-0.2);
  fillPath(ctx, "M-16 34 L16 34 L22 48 L-22 48 Z", "#eda9ae");
  fillPath(ctx, "M0 40 C-34 34 -58 6 -50 -14 C-46 -28 -32 -30 -28 -26 C-22 -40 -6 -42 0 -34 C6 -42 22 -40 28 -26 C32 -30 46 -28 50 -14 C58 6 34 34 0 40 Z", "#f7c6c6");
  strokePath(ctx, "M0 34 L0 -20 M-6 34 L-26 -12 M6 34 L26 -12", "#e39aa0", 4, 0.8);
  ctx.restore();
}

function mapleLeaf(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, angle: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(r / 50, r / 50);
  strokePath(ctx, "M0 18 Q4 40 -4 58", mix(color, "#7a4a30", 0.35), 5);
  fillPath(
    ctx,
    "M0 -50 L10 -28 L22 -34 L20 -10 L38 -22 L38 -10 L52 -8 L36 8 L40 16 L14 20 L0 28 L-14 20 L-40 16 L-36 8 L-52 -8 L-38 -10 L-38 -22 L-20 -10 L-22 -34 L-10 -28 Z",
    color,
  );
  strokePath(ctx, "M0 20 L0 -26 M0 16 L26 -4 M0 16 L-26 -4", "#ffffff", 3, 0.5);
  ctx.restore();
}

function ginkgoLeaf(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, angle: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(r / 50, r / 50);
  strokePath(ctx, "M0 22 Q2 42 10 58", mix(color, "#8a6420", 0.35), 5);
  fillPath(ctx, "M0 28 C-12 6 -34 -2 -54 -4 C-50 -34 -26 -46 -5 -42 L0 -26 L5 -42 C26 -46 50 -34 54 -4 C34 -2 12 6 0 28 Z", color);
  strokePath(ctx, "M-3 14 L-32 -16 M-1 10 L-14 -28 M1 10 L14 -28 M3 14 L32 -16", "#ffffff", 3, 0.5);
  ctx.restore();
}

function roundTree(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  strokePath(ctx, "M0 60 L0 -80 M0 -30 L30 -66", "#9a7057", 16);
  ellipse(ctx, 0, -130, 84, 100, color);
  ellipse(ctx, -24, -164, 26, 34, "#ffffff", 0.22);
  ctx.restore();
}

function mushroom(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  fillPath(ctx, "M-20 -10 L20 -10 C20 20 26 34 28 46 C12 56 -12 56 -28 46 C-26 34 -20 20 -20 -10 Z", "#fff3df");
  fillPath(ctx, "M-64 -4 C-64 -56 -30 -80 0 -80 C30 -80 64 -56 64 -4 C40 8 -40 8 -64 -4 Z", "#dd6f57");
  circle(ctx, -26, -36, 11, "#ffffff", 0.9);
  circle(ctx, 10, -54, 9, "#ffffff", 0.9);
  circle(ctx, 32, -24, 10, "#ffffff", 0.9);
  ctx.restore();
}

function acorn(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, angle: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(s, s);
  strokePath(ctx, "M0 -36 L4 -54", "#80583f", 8);
  fillPath(ctx, "M-30 -10 L30 -10 C32 24 14 42 0 54 C-14 42 -32 24 -30 -10 Z", "#cf935a");
  fillPath(ctx, "M-38 -6 C-40 -32 -18 -42 0 -42 C18 -42 40 -32 38 -6 C20 2 -20 2 -38 -6 Z", "#92664a");
  strokePath(ctx, "M-14 8 Q-14 22 -6 32", "#ffffff", 5, 0.45);
  ctx.restore();
}

function snowflake(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineWidth = Math.max(3, r * 0.11);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI * i) / 3 - Math.PI / 2;
    const at = (d: number, turn: number): [number, number] => [
      Math.cos(a) * r * 0.55 + Math.cos(a + turn) * d,
      Math.sin(a) * r * 0.55 + Math.sin(a + turn) * d,
    ];
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.moveTo(...at(r * 0.32, 0.8));
    ctx.lineTo(...at(0, 0));
    ctx.lineTo(...at(r * 0.32, -0.8));
  }
  ctx.stroke();
  ctx.restore();
}

function pine(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  strokePath(ctx, "M0 60 L0 -20", "#94735f", 20);
  for (const [top, half] of [
    [-110, 92],
    [-180, 74],
    [-244, 54],
  ]) {
    const bottom = top + 110;
    fillPath(ctx, `M0 ${top} L${half} ${bottom} Q0 ${bottom + 20} ${-half} ${bottom} Z`, "#7fa892");
    // 가지 위에 쌓인 눈
    const w = half * 0.5;
    const m = top + 55;
    fillPath(ctx, `M0 ${top - 4} L${w} ${m} Q${w * 0.6} ${m + 14} ${w * 0.3} ${m - 4} Q0 ${m + 18} ${-w * 0.3} ${m - 4} Q${-w * 0.6} ${m + 14} ${-w} ${m} Z`, "#ffffff", 0.95);
  }
  ctx.restore();
}

function cottage(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  fillPath(ctx, "M44 -190 L74 -190 L74 -110 L44 -110 Z", "#b58470");
  fillPath(ctx, "M38 -204 L80 -204 L80 -186 L38 -186 Z", "#ffffff");
  fillPath(ctx, "M-86 -100 L86 -100 L86 40 L-86 40 Z", "#d9a58a");
  fillPath(ctx, "M-116 -88 L0 -196 L116 -88 Q100 -70 82 -88 Q62 -68 42 -88 Q20 -68 0 -88 Q-20 -68 -42 -88 Q-62 -68 -82 -88 Q-100 -70 -116 -88 Z", "#ffffff");
  circle(ctx, -36, -30, 58, "#ffe39a", 0.35);
  fillPath(ctx, "M-62 -54 L-12 -54 L-12 -6 L-62 -6 Z", "#ffe39a");
  strokePath(ctx, "M-37 -54 L-37 -6 M-62 -30 L-12 -30", "#a8745c", 5);
  fillPath(ctx, "M22 40 L22 -36 Q42 -62 62 -36 L62 40 Z", "#a8745c");
  ctx.restore();
}

function snowman(ctx: CanvasRenderingContext2D, x: number, y: number, scarf: string) {
  const line = "#5b4b45";
  ctx.save();
  ctx.translate(x, y);
  ellipse(ctx, 0, 62, 100, 14, "#8fa3bd", 0.3);
  strokePath(ctx, "M-62 -30 L-112 -68 M62 -30 L112 -68", "#94735f", 8);
  for (const [cy, r] of [
    [-8, 74],
    [-118, 54],
  ]) {
    circle(ctx, 0, cy, r + 4, "#b9c9dc");
    circle(ctx, 0, cy, r, "#ffffff");
  }
  strokePath(ctx, "M-42 -76 Q0 -56 42 -76 M28 -68 L40 -22", scarf, 20);
  circle(ctx, -18, -126, 6, line);
  circle(ctx, 18, -126, 6, line);
  circle(ctx, -32, -110, 8, "#f2a7a0", 0.8);
  circle(ctx, 32, -110, 8, "#f2a7a0", 0.8);
  fillPath(ctx, "M-4 -120 L26 -110 L-4 -106 Z", "#f0964f");
  circle(ctx, 0, -14, 6, line);
  circle(ctx, 0, 18, 6, line);
  // 털모자
  fillPath(ctx, "M-46 -150 C-44 -204 44 -204 46 -150 Z", scarf);
  strokePath(ctx, "M-44 -150 L44 -150", "#ffffff", 20);
  strokePath(ctx, "M-44 -150 L44 -150", mix(scarf, "#ffffff", 0.6), 16);
  circle(ctx, 0, -198, 17, mix(scarf, "#ffffff", 0.6));
  ctx.restore();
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


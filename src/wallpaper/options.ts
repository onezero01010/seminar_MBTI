export type TemplateId = "spring" | "summer" | "autumn" | "winter" | "walk";
export type ColorId = "ivory" | "pink" | "sky" | "green" | "purple";
export type FontId = "jua" | "gaegu" | "melody" | "gamja" | "dongle" | "poor" | "single" | "pen";
export type SizeId = "small" | "medium" | "large";

export interface WallpaperDesign {
  text: string;
  template: TemplateId;
  color: ColorId;
  font: FontId;
  size: SizeId;
}

export interface Palette {
  label: string;
  /** 위쪽 배경 */
  bg: string;
  /** 아래쪽 배경 (살짝 진하게) */
  bg2: string;
  /** 장식에 쓰는 옅은 색 */
  soft: string;
  /** 장식에 쓰는 중간 색 */
  accent: string;
  /** 포인트 색 (작은 장식, 눈사람 목도리) */
  deep: string;
}

export const TEXT_MAX = 70;
export const TEXT_RECOMMENDED = 30;
export const MAX_LINES = 6;
export const PLACEHOLDER_TEXT = "나는 먼저 듣고, 함께 걷는 동반자입니다.";

export const defaultDesign: WallpaperDesign = {
  text: "",
  template: "spring",
  color: "ivory",
  font: "jua",
  size: "medium",
};

export const templateOptions: { id: TemplateId; label: string }[] = [
  { id: "spring", label: "봄 · 벚꽃 언덕" },
  { id: "summer", label: "여름 · 푸른 바다" },
  { id: "autumn", label: "가을 · 단풍 숲" },
  { id: "winter", label: "겨울 · 눈 오는 날" },
  { id: "walk", label: "동행 · 함께 걷는 길" },
];

export const palettes: Record<ColorId, Palette> = {
  ivory: {
    label: "아이보리",
    bg: "#fbf5ea",
    bg2: "#f3e7d2",
    soft: "#efe0c4",
    accent: "#e3cba1",
    deep: "#b48a52",
  },
  pink: {
    label: "연분홍",
    bg: "#fcecea",
    bg2: "#f6d9d6",
    soft: "#f3d0cc",
    accent: "#e9b4ae",
    deep: "#c4736c",
  },
  sky: {
    label: "연하늘",
    bg: "#e9f2f9",
    bg2: "#d6e6f3",
    soft: "#cadeef",
    accent: "#a8c6e2",
    deep: "#5f8db6",
  },
  green: {
    label: "연초록",
    bg: "#edf5e9",
    bg2: "#dbebd4",
    soft: "#cfe3c6",
    accent: "#b0d1a5",
    deep: "#6b9a60",
  },
  purple: {
    label: "연보라",
    bg: "#f1ecf7",
    bg2: "#e2d9ef",
    soft: "#d9cfec",
    accent: "#c1b0de",
    deep: "#8a72b4",
  },
};

export const colorOptions = (Object.keys(palettes) as ColorId[]).map((id) => ({
  id,
  label: palettes[id].label,
}));

export interface FontDef {
  label: string;
  description: string;
  family: string;
  weight: number;
  /** 글꼴마다 같은 px에서도 보이는 크기가 달라서 곱해 주는 값 */
  scale: number;
}

const FALLBACK = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

export const fonts: Record<FontId, FontDef> = {
  jua: { label: "주아체", description: "동글동글 또렷해요", family: `Jua, ${FALLBACK}`, weight: 400, scale: 1 },
  gaegu: { label: "개구체", description: "아이가 쓴 글씨 같아요", family: `Gaegu, ${FALLBACK}`, weight: 700, scale: 1 },
  melody: { label: "하이멜로디", description: "수줍고 귀여워요", family: `"Hi Melody", ${FALLBACK}`, weight: 400, scale: 1.04 },
  gamja: { label: "감자꽃체", description: "삐뚤빼뚤 정겨워요", family: `"Gamja Flower", ${FALLBACK}`, weight: 400, scale: 1.12 },
  dongle: { label: "동글체", description: "말랑말랑 포근해요", family: `Dongle, ${FALLBACK}`, weight: 700, scale: 1.6 },
  poor: { label: "푸어스토리", description: "동화책처럼 따뜻해요", family: `"Poor Story", ${FALLBACK}`, weight: 400, scale: 1.05 },
  single: { label: "싱글데이", description: "통통 튀고 발랄해요", family: `"Single Day", ${FALLBACK}`, weight: 400, scale: 1.1 },
  pen: { label: "나눔손글씨 펜", description: "손편지처럼 다정해요", family: `"Nanum Pen Script", ${FALLBACK}`, weight: 400, scale: 1.25 },
};

/** 위 글꼴을 한 번에 불러오는 스타일시트. 꾸미기 화면에 들어왔을 때만 불러온다. */
export const FONT_STYLESHEET =
  "https://fonts.googleapis.com/css2?family=Dongle:wght@700&family=Gaegu:wght@700&family=Gamja+Flower&family=Hi+Melody&family=Jua&family=Nanum+Pen+Script&family=Poor+Story&family=Single+Day&display=swap";

export const fontOptions = (Object.keys(fonts) as FontId[]).map((id) => ({ id, ...fonts[id] }));

/** 1080px 너비 이미지 기준 글자 크기. 문구가 길면 MIN_FONT_SIZE까지 줄어든다. */
export const sizes: Record<SizeId, { label: string; base: number }> = {
  small: { label: "작게", base: 62 },
  medium: { label: "보통", base: 76 },
  large: { label: "크게", base: 90 },
};
export const MIN_FONT_SIZE = 52;

export const sizeOptions = (Object.keys(sizes) as SizeId[]).map((id) => ({ id, ...sizes[id] }));

/** size는 글꼴 차이를 보정하기 전의 크기다. */
export function fontSpec(font: FontId, size: number) {
  const def = fonts[font];
  return `${def.weight} ${size * def.scale}px ${def.family}`;
}

/** 입력값 정리: 최대 글자 수와 줄 수를 넘지 않게 한다. */
export function normalizeText(value: string) {
  return value.replace(/\r\n?/g, "\n").split("\n").slice(0, MAX_LINES).join("\n").slice(0, TEXT_MAX);
}

const STORAGE_KEY = "wallpaper-design";

export function loadDesign(): WallpaperDesign {
  try {
    const stored = window.sessionStorage.getItem(STORAGE_KEY);
    if (!stored) return defaultDesign;
    const parsed = JSON.parse(stored) as Partial<WallpaperDesign>;
    return {
      text: typeof parsed.text === "string" ? normalizeText(parsed.text) : "",
      template: pick(parsed.template, templateOptions, defaultDesign.template),
      color: pick(parsed.color, colorOptions, defaultDesign.color),
      font: pick(parsed.font, fontOptions, defaultDesign.font),
      size: pick(parsed.size, sizeOptions, defaultDesign.size),
    };
  } catch {
    return defaultDesign;
  }
}

export function saveDesign(design: WallpaperDesign) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(design));
  } catch {
    // 저장 공간을 못 써도 꾸미기는 계속할 수 있다.
  }
}

function pick<T extends string>(value: unknown, options: { id: T }[], fallback: T): T {
  return options.some((option) => option.id === value) ? (value as T) : fallback;
}

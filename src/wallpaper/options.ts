export type TemplateId = "path" | "sun" | "sprout" | "night";
export type ColorId = "ivory" | "pink" | "sky" | "green" | "purple";
export type FontId = "basic" | "soft";
export type SizeId = "small" | "medium" | "large";
export type CharacterId = "walk" | "hands" | "sprout" | "none";

export interface WallpaperDesign {
  text: string;
  template: TemplateId;
  color: ColorId;
  font: FontId;
  size: SizeId;
  character: CharacterId;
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
  /** 포인트 색 (캐릭터 옷, 작은 장식) */
  deep: string;
}

export const TEXT_MAX = 70;
export const TEXT_RECOMMENDED = 30;
export const MAX_LINES = 6;
export const PLACEHOLDER_TEXT = "나는 먼저 듣고, 함께 걷는 동반자입니다.";

export const defaultDesign: WallpaperDesign = {
  text: "",
  template: "path",
  color: "ivory",
  font: "basic",
  size: "medium",
  character: "walk",
};

export const templateOptions: { id: TemplateId; label: string }[] = [
  { id: "path", label: "함께 걷는 길" },
  { id: "sun", label: "따뜻한 햇살" },
  { id: "sprout", label: "자라는 새싹" },
  { id: "night", label: "포근한 밤" },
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
}

export const fonts: Record<FontId, FontDef> = {
  basic: {
    label: "읽기 편한 글꼴",
    description: "또렷하고 깔끔해요",
    family: '"Pretendard Variable", Pretendard, "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif',
    weight: 600,
  },
  soft: {
    label: "부드러운 글꼴",
    description: "손편지처럼 따뜻해요",
    family: '"Gowun Batang", "Nanum Myeongjo", "AppleMyungjo", serif',
    weight: 700,
  },
};

export const fontOptions = (Object.keys(fonts) as FontId[]).map((id) => ({ id, ...fonts[id] }));

/** 1080px 너비 이미지 기준 글자 크기. 문구가 길면 MIN_FONT_SIZE까지 줄어든다. */
export const sizes: Record<SizeId, { label: string; base: number }> = {
  small: { label: "작게", base: 62 },
  medium: { label: "보통", base: 76 },
  large: { label: "크게", base: 90 },
};
export const MIN_FONT_SIZE = 52;

export const sizeOptions = (Object.keys(sizes) as SizeId[]).map((id) => ({ id, ...sizes[id] }));

export const characterOptions: { id: CharacterId; label: string }[] = [
  { id: "walk", label: "함께 걷는 두 사람" },
  { id: "hands", label: "서로를 감싸는 손" },
  { id: "sprout", label: "작은 새싹" },
  { id: "none", label: "캐릭터 없이" },
];

export function fontSpec(font: FontId, size: number) {
  const def = fonts[font];
  return `${def.weight} ${size}px ${def.family}`;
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
      character: pick(parsed.character, characterOptions, defaultDesign.character),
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

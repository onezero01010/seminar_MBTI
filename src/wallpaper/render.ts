import { H, W, drawWallpaper } from "./draw";
import { ensureTemplateImage } from "./images";
import { FONT_STYLESHEET, fontSpec, sizes, type FontId, type WallpaperDesign } from "./options";

let fontStyles: Promise<void> | null = null;

/** 글꼴 스타일시트를 한 번만 붙인다. 실패하면 다음에 다시 시도한다. */
export function ensureFontStyles(): Promise<void> {
  fontStyles ??= new Promise<void>((resolve, reject) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = FONT_STYLESHEET;
    link.onload = () => resolve();
    link.onerror = () => {
      link.remove();
      fontStyles = null;
      reject(new Error("font stylesheet failed to load"));
    };
    document.head.appendChild(link);
  });
  return fontStyles;
}

/**
 * 한글 웹 글꼴을 문구에 필요한 만큼 불러온다.
 * 글꼴 서버가 느리거나 막혀 있어도 멈추지 않도록 시간 제한을 둔다 (그때는 기기 기본 글꼴로 그려진다).
 */
export async function ensureFont(font: FontId, text: string, timeoutMs = 6000) {
  if (!("fonts" in document)) return;
  await Promise.race([ensureFontStyles().catch(() => undefined), wait(timeoutMs)]);
  const sample = `${text}가나다라마바사아자차카타파하0123456789`;
  const loads = Object.values(sizes).map((size) => document.fonts.load(fontSpec(font, size.base), sample));
  await Promise.race([Promise.allSettled(loads), wait(timeoutMs)]);
  await Promise.race([document.fonts.ready, wait(timeoutMs)]);
}

function wait(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/** 글꼴과 템플릿 그림이 준비된 뒤 1080×1920 PNG를 만든다. */
export async function renderWallpaperPng(design: WallpaperDesign): Promise<Blob> {
  await Promise.all([ensureFont(design.font, design.text), ensureTemplateImage(design.template)]);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas is not supported");
  drawWallpaper(ctx, design);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("could not create png");
  return blob;
}

function isIOS() {
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
}

export type SaveResult = "shared" | "downloaded" | "cancelled";

/**
 * 이미지를 저장한다.
 * 아이폰·아이패드는 공유 메뉴의 '이미지 저장'으로 사진 앱에 바로 넣을 수 있어 공유를 먼저 쓰고,
 * 그 밖의 기기는 파일로 내려받는다.
 */
export async function saveWallpaper(blob: Blob): Promise<SaveResult> {
  const fileName = `my-wallpaper-${new Date().toISOString().slice(0, 10)}.png`;
  const file = new File([blob], fileName, { type: "image/png" });
  if (isIOS() && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
      // 공유가 막혀 있으면 아래 다운로드로 넘어간다.
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  return "downloaded";
}

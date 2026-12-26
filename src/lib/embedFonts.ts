/**
 * 카드 이미지에 넣을 웹 글꼴 CSS를 직접 만든다.
 *
 * html-to-image의 기본 글꼴 처리는 외부 스타일시트(Google Fonts 등)에 규칙을 끼워 넣으려다
 * 브라우저 보안 제한에 막혀, 배포된 사이트에서는 글꼴이 빠진 채 저장된다.
 * 그래서 스타일시트를 직접 받아 카드에 쓰인 글자의 글꼴 조각만 data URL로 담는다.
 */
export async function buildFontEmbedCSS(root: HTMLElement): Promise<string> {
  const families = usedFamilies(root);
  const codePoints = new Set(Array.from(root.textContent ?? "", (char) => char.codePointAt(0)!));
  const links = document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]');

  const sheets = await Promise.allSettled(
    Array.from(links)
      .filter((link) => new URL(link.href).origin !== window.location.origin)
      .map(async (link) => {
        const css = await (await fetchOk(link.href)).text();
        const faces = selectFontFaces(css, families, codePoints);
        const embedded = await Promise.allSettled(faces.map((face) => inlineFontUrls(face, link.href)));
        return fulfilled(embedded).join("\n");
      }),
  );
  return fulfilled(sheets).join("\n");
}

/** 스타일시트에서 주어진 글꼴·글자에 필요한 @font-face 규칙만 고른다. */
export function selectFontFaces(css: string, families: Set<string>, codePoints: Set<number>): string[] {
  return (css.match(/@font-face\s*\{[^}]*\}/g) ?? []).filter((face) => {
    const family = /font-family:\s*([^;}]+)/.exec(face)?.[1];
    if (!family || !families.has(normalizeFamily(family))) return false;
    const range = /unicode-range:\s*([^;}]+)/i.exec(face)?.[1];
    return !range || coversAny(range, codePoints);
  });
}

function coversAny(unicodeRange: string, codePoints: Set<number>) {
  const ranges = unicodeRange.split(",").map((part) => {
    const [start, end = start] = part.trim().replace(/^U\+/i, "").split("-");
    // "U+4??" 같은 와일드카드 표기는 0~F 범위로 푼다.
    return [parseInt(start.replace(/\?/g, "0"), 16), parseInt(end.replace(/\?/g, "F"), 16)];
  });
  return Array.from(codePoints).some((code) => ranges.some(([from, to]) => code >= from && code <= to));
}

function usedFamilies(root: HTMLElement) {
  const families = new Set<string>();
  for (const element of [root, ...root.querySelectorAll("*")]) {
    getComputedStyle(element)
      .fontFamily.split(",")
      .forEach((family) => families.add(normalizeFamily(family)));
  }
  return families;
}

function normalizeFamily(family: string) {
  return family.trim().replace(/["']/g, "");
}

async function inlineFontUrls(face: string, baseUrl: string) {
  let result = face;
  for (const [match, url] of face.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
    const blob = await (await fetchOk(new URL(url, baseUrl).href)).blob();
    const dataUrl = await toDataUrl(blob);
    result = result.replace(match, () => `url("${dataUrl}")`);
  }
  return result;
}

/** 글꼴 서버가 느리거나 막혀 있어도 저장이 멈추지 않도록 시간 제한을 둔다. */
async function fetchOk(url: string) {
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`failed to load ${url}`);
  return response;
}

function toDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function fulfilled<T>(results: PromiseSettledResult<T>[]) {
  return results.flatMap((result) => (result.status === "fulfilled" ? [result.value] : []));
}

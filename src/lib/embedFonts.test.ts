import { describe, expect, it } from "vitest";
import { selectFontFaces } from "./embedFonts";

const face = (family: string, range?: string) =>
  `@font-face{font-family:'${family}';src:url(a.woff2)${range ? `;unicode-range:${range}` : ""}}`;
const codes = (text: string) => new Set(Array.from(text, (char) => char.codePointAt(0)!));

describe("selectFontFaces", () => {
  it("keeps only used families", () => {
    const css = face("Jua") + face("Gaegu");
    expect(selectFontFaces(css, new Set(["Jua"]), codes("가"))).toEqual([face("Jua")]);
  });

  it("keeps only subsets that contain the text", () => {
    const hangul = face("Jua", "U+ff01, U+ac00-ac10");
    const latin = face("Jua", "U+0-ff");
    const wildcard = face("Jua", "U+AC??");
    expect(selectFontFaces(hangul + latin + wildcard, new Set(["Jua"]), codes("가"))).toEqual([
      hangul,
      wildcard,
    ]);
  });
});

import { describe, expect, it } from "vitest";
import { fitText, wrapText } from "./draw";

// 글자 하나를 10px로 보는 단순한 측정
const measure = (s: string) => Array.from(s).length * 10;

describe("wrapText", () => {
  it("짧은 문구는 한 줄로 둔다", () => {
    expect(wrapText("함께 걷는 동반자", 200, measure)).toEqual(["함께 걷는 동반자"]);
  });

  it("어절 단위로 나누고, 줄 길이를 고르게 맞춘다", () => {
    const lines = wrapText("나는 먼저 듣고, 함께 걷는 동반자입니다.", 160, measure);
    expect(lines).toEqual(["나는 먼저 듣고,", "함께 걷는 동반자입니다."]);
    for (const line of lines) expect(measure(line)).toBeLessThanOrEqual(160);
  });

  it("사용자가 넣은 줄바꿈을 지킨다", () => {
    expect(wrapText("먼저 듣기\n\n함께 걷기\n", 500, measure)).toEqual(["먼저 듣기", "", "함께 걷기"]);
  });

  it("한 줄보다 긴 어절은 글자 단위로 나눈다", () => {
    const lines = wrapText("가나다라마바사아자차", 40, measure);
    expect(lines.join("")).toBe("가나다라마바사아자차");
    for (const line of lines) expect(measure(line)).toBeLessThanOrEqual(40);
  });
});

describe("fitText", () => {
  const measureAt = (size: number) => (s: string) => Array.from(s).length * size;

  it("영역에 들어가면 정한 크기를 그대로 쓴다", () => {
    expect(fitText("걱정 마", 760, 400, 76, 52, measureAt).fontSize).toBe(76);
  });

  it("길면 줄이되 최소 크기 아래로는 줄이지 않는다", () => {
    const long = "나는 아이들의 이야기를 끝까지 듣고 기다려 주며 걱정 마 괜찮아 하고 먼저 말을 건네는 동반자가 되고 싶습니다";
    const fit = fitText(long, 760, 200, 90, 52, measureAt);
    expect(fit.fontSize).toBe(52);
    expect(fit.lines.length).toBeGreaterThan(1);
  });
});

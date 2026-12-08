import { forwardRef } from "react";
import { Link } from "react-router-dom";
import { getPartnerCode, resultMap } from "../data/results";
import { getResultSlug } from "../lib/resultSlugs";
import type { ResultType } from "../types";
import { NunIllustration } from "./NunIllustration";
import { nunConfigs } from "./nunConfigs";

interface ResultCardProps {
  result: ResultType;
  /** 카드 맨 위 말풍선 문구 */
  eyebrow: string;
  /** 동반 짝꿍을 눌러 그 유형 설명으로 이동할 수 있게 한다 */
  partnerLink?: boolean;
}

/** 유형 설명 카드. 결과 페이지(이미지 저장 대상)와 유형 설명 페이지가 함께 쓴다. */
export const ResultCard = forwardRef<HTMLDivElement, ResultCardProps>(function ResultCard(
  { result, eyebrow, partnerLink = false },
  ref,
) {
  const theme = nunConfigs[result.code];
  const partner = resultMap[getPartnerCode(result.code)];
  const partnerBody = (
    <>
      <NunIllustration code={partner.code} className="w-14 shrink-0 sm:w-16" />
      <div>
        <p className="text-xs font-bold text-ink/55">서로 채워 주는 동반 짝꿍</p>
        <p className="font-display text-lg">{partner.name}</p>
        <p className="text-xs leading-5 text-ink/65">{partner.summary}</p>
      </div>
    </>
  );

  return (
    <div ref={ref} className="rounded-3xl bg-paper p-1.5">
      <div className="overflow-hidden rounded-3xl border-[2.5px] border-ink bg-white shadow-pop">
        <div
          className="relative flex flex-col items-center px-5 pb-5 pt-6 text-center"
          style={{ backgroundColor: theme.bg }}
        >
          <p className="rounded-full border-2 border-ink bg-white px-3 py-0.5 text-xs font-bold">
            {eyebrow}
          </p>
          <div className="mt-4 w-44 animate-pop-in sm:w-52">
            <NunIllustration
              code={result.code}
              title={`${result.name} 일러스트`}
              className="w-full drop-shadow-[4px_4px_0_#2b2d42]"
            />
          </div>
          <p
            className="mt-4 rounded-full px-3 py-0.5 text-sm font-bold text-white"
            style={{ backgroundColor: theme.accent }}
          >
            {result.emoji} {result.topKeyword}
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl">{result.name}</h1>
          <p className="mt-2 text-base font-bold leading-7 sm:text-lg">{result.summary}</p>
        </div>

        <div className="space-y-5 p-5 sm:p-7">
          <div className="space-y-2 text-[15px] leading-7 text-ink/80 sm:text-base sm:leading-8">
            {result.description.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {result.interpretation.map((item, i) => (
              <div
                key={item.title}
                className="rounded-2xl border-2 border-ink/80 p-4"
                style={{ backgroundColor: i === 3 ? "#fff8ec" : `${theme.bg}66` }}
              >
                <p className="font-display text-lg" style={{ color: i === 3 ? "#2b2d42" : theme.accent }}>
                  {i === 3 ? "💡 " : ""}
                  {item.title}
                </p>
                <p className="mt-1 text-sm leading-6 text-ink/80">{item.body}</p>
              </div>
            ))}
          </div>

          <div className="relative rounded-2xl border-2 border-ink bg-sunny/40 px-4 py-3 text-center">
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full border-2 border-ink bg-white px-2 text-xs font-bold">
              수녀님의 한마디
            </span>
            <p className="mt-1 font-display text-lg leading-7 sm:text-xl">“{result.oneLine}”</p>
          </div>

          {partnerLink ? (
            <Link
              to={`/types/${getResultSlug(partner.code)}`}
              className="flex items-center gap-3 rounded-2xl border-2 border-dashed border-ink/30 p-3 transition hover:border-berry hover:bg-berry/5"
            >
              {partnerBody}
            </Link>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl border-2 border-dashed border-ink/30 p-3">
              {partnerBody}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

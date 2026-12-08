import { toPng } from "html-to-image";
import { Download, RotateCcw, Share2, Sparkles } from "lucide-react";
import { useRef } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ResultCard } from "../components/ResultCard";
import { resultMap } from "../data/results";
import { getResultSlug, getTypeFromResultSlug } from "../lib/resultSlugs";
import { isComplete } from "../lib/scoring";
import { useQuiz } from "../state/useQuiz";
import type { TypeCode } from "../types";

export function ResultPage() {
  const cardRef = useRef<HTMLDivElement>(null);
  const { typeCode: resultParam } = useParams();
  const { answers, reset } = useQuiz();
  const resolvedType = resultParam
    ? getTypeFromResultSlug(resultParam) ?? (resultParam as TypeCode)
    : undefined;
  const shouldHideLegacyCode =
    resolvedType && resultParam === resolvedType ? getResultSlug(resolvedType) : null;
  const result = resolvedType ? resultMap[resolvedType] : undefined;

  if (!result) {
    return <Navigate to="/" replace />;
  }

  if (shouldHideLegacyCode) {
    return <Navigate to={`/result/${shouldHideLegacyCode}`} replace />;
  }

  if (!isComplete(answers)) {
    return <Navigate to="/" replace />;
  }

  const saveImage = async () => {
    if (!cardRef.current) {
      return;
    }
    const options = { pixelRatio: 2, backgroundColor: "#fff8ec" };
    let dataUrl: string;
    try {
      dataUrl = await toPng(cardRef.current, options);
    } catch {
      // Cross-origin web font CSS can block embedding; fall back to system fonts.
      dataUrl = await toPng(cardRef.current, { ...options, skipFonts: true });
    }
    const link = document.createElement("a");
    link.download = `sister-companion-${getResultSlug(result.code)}.png`;
    link.href = dataUrl;
    link.click();
  };

  const shareResult = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `나는 ${result.name}`,
          text: result.summary,
          url: shareUrl,
        });
      } catch {
        // user cancelled share sheet
      }
      return;
    }
    await navigator.clipboard.writeText(shareUrl);
    window.alert("결과 링크를 복사했어요.");
  };

  return (
    <section className="flex flex-1 flex-col gap-5 py-1 sm:py-3">
      <ResultCard ref={cardRef} result={result} eyebrow="우리 반 담임 수녀님의 동반 유형은" />

      <p className="text-center text-xs text-ink/60 sm:text-sm">
        모바일에서는 저장한 이미지를 꾹 눌러 보관할 수 있어요.
      </p>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={saveImage}
          className="btn-pop inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-berry px-4 font-bold text-white"
        >
          <Download aria-hidden="true" size={18} />
          결과 저장
        </button>
        <button
          type="button"
          onClick={shareResult}
          className="btn-pop inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white px-4 font-bold"
        >
          <Share2 aria-hidden="true" size={18} />
          공유하기
        </button>
        <Link
          to="/situation"
          onClick={reset}
          className="btn-pop inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white px-4 font-bold"
        >
          <RotateCcw aria-hidden="true" size={18} />
          다시하기
        </Link>
        <Link
          to="/types"
          className="btn-pop inline-flex min-h-12 items-center justify-center rounded-2xl bg-sunny px-4 font-bold"
        >
          모든 유형 보기
        </Link>
        <Link
          to="/wallpaper"
          state={{ from: `/result/${getResultSlug(result.code)}` }}
          className="btn-pop col-span-2 inline-flex min-h-16 items-center justify-center gap-2 rounded-2xl bg-lilac px-5 font-display text-2xl text-white"
        >
          <Sparkles aria-hidden="true" size={24} />
          나만의 페이지 만들기
        </Link>
      </div>
    </section>
  );
}

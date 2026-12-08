import { ArrowLeft, ChevronRight } from "lucide-react";
import { useEffect } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ResultCard } from "../components/ResultCard";
import { resultMap } from "../data/results";
import { getTypeFromResultSlug } from "../lib/resultSlugs";
import { useQuiz } from "../state/useQuiz";

/** 모든 유형 보기에서 고른 유형의 설명. 테스트를 하지 않아도 볼 수 있다. */
export function TypeDetailPage() {
  const { slug = "" } = useParams();
  const { reset } = useQuiz();
  const type = getTypeFromResultSlug(slug);

  // 목록 아래쪽 카드나 동반 짝꿍을 눌러 들어와도 카드 맨 위부터 보이게 한다.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  if (!type) {
    return <Navigate to="/types" replace />;
  }

  return (
    <section className="flex flex-1 flex-col gap-4 py-1 sm:gap-5 sm:py-3">
      <Link
        to="/types"
        className="inline-flex min-h-10 w-fit items-center gap-2 text-sm font-bold text-ink/60 hover:text-berry"
      >
        <ArrowLeft aria-hidden="true" size={18} />
        모든 유형 보기
      </Link>

      <ResultCard result={resultMap[type]} eyebrow="16가지 동반 유형 중 하나" partnerLink />

      <div className="grid grid-cols-2 gap-3">
        <Link
          to="/types"
          className="btn-pop inline-flex min-h-12 items-center justify-center rounded-2xl bg-sunny px-4 font-bold"
        >
          다른 유형 보기
        </Link>
        <Link
          to="/situation"
          onClick={reset}
          className="btn-pop inline-flex min-h-12 items-center justify-center gap-1 rounded-2xl bg-berry px-4 font-bold text-white"
        >
          나도 테스트하기
          <ChevronRight aria-hidden="true" size={18} />
        </Link>
      </div>
    </section>
  );
}

import { ChevronRight } from "lucide-react";
import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { NunIllustration } from "../components/NunIllustration";
import { useQuiz } from "../state/useQuiz";

const rooms = ["라우라", "로메로", "보스코"];

const inputClass =
  "min-h-14 w-full min-w-0 rounded-xl border-[2.5px] bg-white px-4 text-lg font-bold outline-none placeholder:font-medium placeholder:text-ink/45 focus:border-berry focus:ring-4 focus:ring-berry/25";

export function SituationPage() {
  const { profile, setProfile } = useQuiz();
  const navigate = useNavigate();
  const nameRef = useRef<HTMLInputElement>(null);
  const roomRef = useRef<HTMLInputElement>(null);
  const [submitted, setSubmitted] = useState(false);
  const nameEmpty = profile.name.trim() === "";
  const locationEmpty = !rooms.includes(profile.location);
  const nameError = submitted && nameEmpty;
  const locationError = submitted && locationEmpty;

  const start = () => {
    if (nameEmpty || locationEmpty) {
      setSubmitted(true);
      const target = nameEmpty ? nameRef.current : roomRef.current;
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    navigate("/q/1");
  };

  return (
    <section className="flex flex-1 flex-col justify-center gap-6 py-1 sm:gap-8 sm:py-3">
      <div className="text-center">
        <p className="text-sm font-bold text-berry">두근두근, 새 학기가 시작됩니다</p>
        <h1 className="mt-2 font-display text-3xl leading-tight sm:text-5xl">
          수녀님 앞으로
          <br />
          발령장이 도착했어요 ✉️
        </h1>
      </div>

      <div className="relative mx-auto w-full max-w-md animate-pop-in pt-10">
        <div className="absolute -top-2 left-1/2 z-10 w-24 -translate-x-1/2 animate-bob sm:w-28">
          <NunIllustration code="WELCOME" className="w-full drop-shadow-[3px_3px_0_#2b2d42]" />
        </div>
        <div className="relative rounded-3xl border-[2.5px] border-ink bg-white px-5 pb-6 pt-16 shadow-pop sm:px-8">
          <div className="rounded-2xl border-2 border-dashed border-ink/25 p-4 text-center sm:p-5">
            <p className="font-display text-2xl tracking-widest text-ink sm:text-3xl">발 령 장</p>
            <div className="mt-4 space-y-4 rounded-2xl border-2 border-ink bg-sunny/30 p-4 text-left">
              <p className="text-center text-base font-bold">✏️ 이름을 적고 방을 골라 주세요</p>
              <div>
                <label htmlFor="profile-name" className="mb-1.5 block text-lg font-bold">
                  이름
                </label>
                <input
                  ref={nameRef}
                  id="profile-name"
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  maxLength={40}
                  autoComplete="off"
                  placeholder="예) 김마리아"
                  aria-required="true"
                  aria-invalid={nameError}
                  aria-describedby={nameError ? "profile-name-error" : undefined}
                  className={`${inputClass} ${nameError ? "border-berry" : "border-ink"}`}
                />
                {nameError && (
                  <p id="profile-name-error" role="alert" className="mt-1.5 text-base font-bold text-red-700">
                    이름을 적어 주세요.
                  </p>
                )}
              </div>
              <fieldset
                aria-describedby={locationError ? "profile-location-error" : undefined}
              >
                <legend className="mb-1.5 text-lg font-bold">방 이름</legend>
                <div className="grid grid-cols-3 gap-2">
                  {rooms.map((room, index) => (
                    <label key={room} className="relative cursor-pointer">
                      <input
                        ref={index === 0 ? roomRef : undefined}
                        type="radio"
                        name="profile-location"
                        value={room}
                        checked={profile.location === room}
                        onChange={() => setProfile({ ...profile, location: room })}
                        required
                        className="peer sr-only"
                      />
                      <span
                        className={`flex min-h-14 items-center justify-center rounded-xl border-[2.5px] bg-white text-lg font-bold peer-checked:border-ink peer-checked:bg-berry peer-checked:text-white peer-focus-visible:ring-4 peer-focus-visible:ring-berry/40 ${
                          locationError ? "border-berry" : "border-ink"
                        }`}
                      >
                        {room}
                      </span>
                    </label>
                  ))}
                </div>
                {locationError && (
                  <p id="profile-location-error" role="alert" className="mt-1.5 text-base font-bold text-red-700">
                    방 이름을 골라 주세요.
                  </p>
                )}
              </fieldset>
            </div>
            <dl className="mt-4 space-y-2 text-left text-sm sm:text-base">
              <div className="flex gap-3">
                <dt className="w-14 shrink-0 font-bold text-ink/50">발령지</dt>
                <dd className="font-bold">살레시오 행복학교 2학년 3반</dd>
              </div>
              <div className="flex gap-3">
                <dt className="w-14 shrink-0 font-bold text-ink/50">직 책</dt>
                <dd className="font-bold">
                  <span className="rounded bg-sunny/70 px-1">담임 선생님</span>
                </dd>
              </div>
            </dl>
            <p className="mt-4 text-sm leading-6 text-ink/70">
              위 수녀님을 한 학년 동안 2학년 3반 아이들의
              <br />
              담임으로 임명합니다.
            </p>
          </div>
          <div className="absolute -bottom-4 -right-3 flex h-20 w-20 rotate-12 items-center justify-center rounded-full border-[3px] border-berry bg-white/90 font-display text-lg leading-tight text-berry sm:h-24 sm:w-24 sm:text-xl">
            환영
            <br />
            합니다
          </div>
        </div>
      </div>

      <p className="text-center text-sm font-semibold leading-6 text-ink/65">
        정답은 없어요. 수녀님 마음이 먼저 가는 쪽을 골라 주세요. 🙌
        <br />
        <span className="text-xs font-medium text-ink/50">
          이름과 방 이름은 세미나 결과 집계에만 쓰여요.
        </span>
      </p>

      <button
        type="button"
        onClick={start}
        className="btn-pop inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-mint px-5 py-3 font-display text-xl text-ink sm:min-h-14 sm:text-2xl"
      >
        교실 문 열기
        <ChevronRight aria-hidden="true" size={22} />
      </button>
    </section>
  );
}

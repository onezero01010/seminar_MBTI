import { ArrowLeft, Check, Download, Expand, Loader2, Pencil, RotateCcw, X } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { characterDataUrl } from "../wallpaper/characters";
import { drawBackground, drawWallpaper, H, W } from "../wallpaper/draw";
import {
  PLACEHOLDER_TEXT,
  TEXT_MAX,
  TEXT_RECOMMENDED,
  characterOptions,
  colorOptions,
  fontOptions,
  loadDesign,
  normalizeText,
  palettes,
  saveDesign,
  sizeOptions,
  templateOptions,
  type TemplateId,
  type WallpaperDesign,
} from "../wallpaper/options";
import {
  ensureCharacterImage,
  ensureFont,
  getCachedCharacterImage,
  renderWallpaperPng,
  saveWallpaper,
} from "../wallpaper/render";

/** 나의 동반 다짐 배경화면 만들기: 꾸미기 → 완성 이미지 확인·저장 */
export function WallpaperPage() {
  const location = useLocation();
  const backTo = (location.state as { from?: string } | null)?.from ?? "/";
  const [design, setDesign] = useState<WallpaperDesign>(loadDesign);
  const [step, setStep] = useState<"edit" | "done">("edit");

  useEffect(() => {
    saveDesign(design);
  }, [design]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  return step === "edit" ? (
    <EditStep design={design} onChange={setDesign} onDone={() => setStep("done")} backTo={backTo} />
  ) : (
    <DoneStep design={design} onEdit={() => setStep("edit")} />
  );
}

// ---------------------------------------------------------------------------
// 1. 꾸미기

function EditStep({
  design,
  onChange,
  onDone,
  backTo,
}: {
  design: WallpaperDesign;
  onChange: (design: WallpaperDesign) => void;
  onDone: () => void;
  backTo: string;
}) {
  const textRef = useRef<HTMLTextAreaElement>(null);
  const [emptyError, setEmptyError] = useState(false);
  const set = <K extends keyof WallpaperDesign>(key: K, value: WallpaperDesign[K]) =>
    onChange({ ...design, [key]: value });

  const submit = () => {
    if (design.text.trim() === "") {
      setEmptyError(true);
      textRef.current?.focus();
      textRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    onDone();
  };

  const length = design.text.length;
  const lengthHint =
    length === 0
      ? "줄을 바꾸고 싶은 곳에서 줄바꿈(엔터)을 눌러도 돼요."
      : length <= TEXT_RECOMMENDED
        ? "딱 보기 좋은 길이예요."
        : length <= 50
          ? "조금 길면 글씨가 살짝 작아져요."
          : "문구가 길면 글씨가 작아져요. 짧게 다듬으면 더 또렷해요.";

  return (
    <section className="flex flex-1 flex-col gap-4 break-keep py-1 sm:py-3">
      <Link
        to={backTo}
        className="inline-flex min-h-11 w-fit items-center gap-2 text-base font-bold text-ink/60 hover:text-berry"
      >
        <ArrowLeft aria-hidden="true" size={20} />
        이전으로
      </Link>

      <div className="space-y-2">
        <h1 className="font-display text-3xl leading-tight sm:text-4xl">나의 동반 다짐을 담아보세요</h1>
        <p className="text-lg leading-relaxed text-ink/75">준비한 다짐을 적고, 마음에 드는 배경을 골라보세요.</p>
      </div>

      <div className="md:grid md:grid-cols-[280px_minmax(0,1fr)] md:items-start md:gap-8">
        {/* 모바일에서는 설정을 바꾸는 동안에도 보이도록 위에 붙여 둔다. */}
        <div className="sticky top-0 z-20 -mx-4 bg-paper/95 px-4 pb-3 pt-2 backdrop-blur-sm md:top-6 md:mx-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
          <PhonePreview design={design} />
          <p className="mt-2 text-center text-sm text-ink/55">위쪽 시계 자리는 비워 두었어요. 시계는 저장되지 않아요.</p>
        </div>

        <div className="mt-5 space-y-8 md:mt-0">
          <Section step="1" title="다짐 문구">
            <textarea
              ref={textRef}
              value={design.text}
              onChange={(e) => {
                set("text", normalizeText(e.target.value));
                if (emptyError) setEmptyError(false);
              }}
              rows={3}
              maxLength={TEXT_MAX}
              placeholder={`예) ${PLACEHOLDER_TEXT}`}
              aria-label="다짐 문구"
              aria-describedby="wallpaper-text-help"
              aria-invalid={emptyError}
              className={`w-full resize-none rounded-2xl border-[3px] bg-white p-4 text-xl leading-relaxed outline-none placeholder:text-ink/35 focus:border-ink ${
                emptyError ? "border-berry" : "border-ink/20"
              }`}
            />
            <div id="wallpaper-text-help" className="flex items-start justify-between gap-3 text-base text-ink/65">
              <span>{lengthHint}</span>
              <span className="shrink-0 tabular-nums">
                {length} / {TEXT_MAX}자
              </span>
            </div>
            {emptyError && (
              <p role="alert" className="rounded-xl bg-berry/10 px-4 py-3 text-lg font-bold text-berry">
                다짐 문구를 먼저 적어 주세요.
              </p>
            )}
          </Section>

          <Section step="2" title="템플릿">
            <div className="grid grid-cols-2 gap-3">
              {templateOptions.map((option) => (
                <Choice
                  key={option.id}
                  selected={design.template === option.id}
                  onSelect={() => set("template", option.id)}
                  className="flex-col gap-2 p-2.5"
                >
                  <TemplateThumb template={option.id} design={design} />
                  <span>{option.label}</span>
                </Choice>
              ))}
            </div>
          </Section>

          <Section step="3" title="배경 색상">
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
              {colorOptions.map((option) => (
                <Choice
                  key={option.id}
                  selected={design.color === option.id}
                  onSelect={() => set("color", option.id)}
                  className="flex-col gap-1.5 px-1 py-2.5 text-base"
                >
                  <span
                    aria-hidden="true"
                    className="h-10 w-10 rounded-full border-2 border-ink/20"
                    style={{
                      background: `linear-gradient(${palettes[option.id].bg}, ${palettes[option.id].accent})`,
                    }}
                  />
                  <span className="whitespace-nowrap">{option.label}</span>
                </Choice>
              ))}
            </div>
          </Section>

          <Section step="4" title="글꼴">
            <div className="grid grid-cols-2 gap-3">
              {fontOptions.map((option) => (
                <Choice
                  key={option.id}
                  selected={design.font === option.id}
                  onSelect={() => set("font", option.id)}
                  className="flex-col gap-1 px-2 py-3"
                >
                  <span className="text-2xl" style={{ fontFamily: option.family, fontWeight: option.weight }}>
                    함께 걷기
                  </span>
                  <span className="text-base">{option.label}</span>
                  <span className="text-sm font-medium text-ink/55">{option.description}</span>
                </Choice>
              ))}
            </div>
          </Section>

          <Section step="5" title="글자 크기">
            <div className="grid grid-cols-3 gap-3">
              {sizeOptions.map((option, i) => (
                <Choice
                  key={option.id}
                  selected={design.size === option.id}
                  onSelect={() => set("size", option.id)}
                  className="flex-col gap-1 py-3"
                >
                  <span aria-hidden="true" className={["text-xl", "text-3xl", "text-4xl"][i]}>
                    가
                  </span>
                  <span className="text-base">{option.label}</span>
                </Choice>
              ))}
            </div>
          </Section>

          <Section step="6" title="캐릭터">
            <div className="grid grid-cols-2 gap-3">
              {characterOptions.map((option) => {
                const src = characterDataUrl(option.id, palettes[design.color]);
                return (
                  <Choice
                    key={option.id}
                    selected={design.character === option.id}
                    onSelect={() => set("character", option.id)}
                    className="flex-col gap-1 px-2 py-3 text-base"
                  >
                    {src ? (
                      <img src={src} alt="" className="h-20 w-20" />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-dashed border-ink/25 text-ink/35"
                      >
                        <X size={32} />
                      </span>
                    )}
                    <span>{option.label}</span>
                  </Choice>
                );
              })}
            </div>
          </Section>

          <button
            type="button"
            onClick={submit}
            className="btn-pop flex min-h-16 w-full items-center justify-center gap-2 rounded-2xl bg-berry px-5 font-display text-2xl text-white"
          >
            <Check aria-hidden="true" size={26} strokeWidth={3} />
            완성하고 저장하기
          </button>
        </div>
      </div>
    </section>
  );
}

function Section({ step, title, children }: { step: string; title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="flex items-center gap-2.5 text-xl font-bold">
        <span
          aria-hidden="true"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-base text-white"
        >
          {step}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** 선택 버튼: 선택되면 진한 테두리·배경색·체크 표시가 함께 바뀐다. */
function Choice({
  selected,
  onSelect,
  className = "",
  children,
}: {
  selected: boolean;
  onSelect: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={`relative flex min-h-14 items-center justify-center rounded-2xl border-[3px] text-lg font-bold transition ${
        selected ? "border-ink bg-sunny/35 shadow-pop-sm" : "border-ink/15 bg-white hover:border-ink/40"
      } ${className}`}
    >
      {children}
      {selected && (
        <span className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-berry text-white shadow">
          <Check aria-hidden="true" size={18} strokeWidth={3.5} />
        </span>
      )}
    </button>
  );
}

// ---------------------------------------------------------------------------
// 미리보기

function PhonePreview({ design }: { design: WallpaperDesign }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [assetVersion, setAssetVersion] = useState(0);
  const sampleText = design.text.trim() ? design.text : PLACEHOLDER_TEXT;

  // 글꼴·캐릭터를 불러오면 다시 그린다.
  useEffect(() => {
    let alive = true;
    void Promise.allSettled([
      ensureFont(design.font, sampleText),
      ensureCharacterImage(design.character, design.color),
    ]).then(() => {
      if (alive) setAssetVersion((v) => v + 1);
    });
    return () => {
      alive = false;
    };
  }, [design.font, design.character, design.color, sampleText]);

  useEffect(() => {
    if (!("fonts" in document)) return;
    const bump = () => setAssetVersion((v) => v + 1);
    document.fonts.addEventListener("loadingdone", bump);
    return () => document.fonts.removeEventListener("loadingdone", bump);
  }, []);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    drawWallpaper(ctx, design, getCachedCharacterImage(design.character, design.color), {
      placeholder: PLACEHOLDER_TEXT,
    });
  }, [design, assetVersion]);

  return (
    <div className="relative mx-auto aspect-[9/16] h-[34svh] max-h-[380px] overflow-hidden rounded-[1.75rem] border-[5px] border-ink bg-ink shadow-pop md:h-auto md:max-h-none md:w-full">
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        role="img"
        aria-label="배경화면 미리보기"
        className="block h-full w-full"
      />
      {/* 잠금화면 시계 자리 표시 (이미지에는 들어가지 않는다) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[7%] text-center text-ink/30">
        <p className="text-[0.55rem] font-bold sm:text-xs">12월 9일 수요일</p>
        <p className="text-2xl font-bold leading-none sm:text-5xl md:text-5xl">9:41</p>
      </div>
    </div>
  );
}

function TemplateThumb({ template, design }: { template: TemplateId; design: WallpaperDesign }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(0.2, 0, 0, 0.2, 0, 0);
    drawBackground(ctx, template, palettes[design.color]);
  }, [template, design.color]);
  return (
    <canvas
      ref={canvasRef}
      width={W * 0.2}
      height={H * 0.2}
      aria-hidden="true"
      className="aspect-[9/16] w-full max-w-[110px] rounded-xl border-2 border-ink/15"
    />
  );
}

// ---------------------------------------------------------------------------
// 2. 완성 이미지 확인 및 저장

type Status = "working" | "ready" | "error";

function DoneStep({ design, onEdit }: { design: WallpaperDesign; onEdit: () => void }) {
  const [status, setStatus] = useState<Status>("working");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const blobRef = useRef<Blob | null>(null);
  const [attempt, setAttempt] = useState(0);

  // 이미지를 만든다. 다시 시도할 때는 attempt를 올린다.
  // 만드는 중에는 저장 버튼이 꺼져 있고, 이전 시도의 결과는 버린다.
  useEffect(() => {
    let alive = true;
    renderWallpaperPng(design)
      .then((blob) => {
        if (!alive) return;
        blobRef.current = blob;
        setImageUrl(URL.createObjectURL(blob));
        setStatus("ready");
      })
      .catch(() => {
        if (alive) setStatus("error");
      });
    return () => {
      alive = false;
    };
  }, [design, attempt]);

  useEffect(
    () => () => {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    },
    [imageUrl],
  );

  const save = async () => {
    if (saving || !blobRef.current) return;
    setSaving(true);
    setNotice(null);
    try {
      const result = await saveWallpaper(blobRef.current);
      if (result === "downloaded") {
        setNotice("저장했어요! 사진첩(갤러리)이나 ‘다운로드’ 폴더에서 찾을 수 있어요.");
      } else if (result === "shared") {
        setNotice("‘이미지 저장’을 누르셨다면 사진 앱에 저장되었어요.");
      }
    } catch {
      setNotice("저장하지 못했어요. 아래 ‘이미지 크게 보기’를 눌러 길게 눌러서 저장해 주세요.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="flex flex-1 flex-col items-center gap-5 break-keep py-1 text-center sm:py-3">
      <div className="space-y-2">
        <h1 className="font-display text-3xl leading-tight sm:text-4xl">나만의 배경화면이 완성되었어요</h1>
        <p className="text-lg leading-relaxed text-ink/75">저장한 이미지를 휴대전화 배경화면으로 설정해보세요.</p>
      </div>

      <div className="relative aspect-[9/16] h-[min(58svh,600px)] overflow-hidden rounded-[1.75rem] border-[5px] border-ink bg-white shadow-pop">
        {status === "ready" && imageUrl ? (
          <img src={imageUrl} alt="완성한 나의 동반 다짐 배경화면" className="block h-full w-full" />
        ) : status === "working" ? (
          <div role="status" className="flex h-full flex-col items-center justify-center gap-3 p-6 text-lg font-bold text-ink/70">
            <Loader2 aria-hidden="true" size={40} className="animate-spin text-berry" />
            배경화면을 만들고 있어요.
            <span className="text-base font-medium">잠시만 기다려 주세요.</span>
          </div>
        ) : (
          <div role="alert" className="flex h-full flex-col items-center justify-center gap-4 p-6 text-lg leading-relaxed">
            <p className="font-bold">이미지를 만들지 못했어요.</p>
            <p className="text-base text-ink/70">적어 주신 문구와 선택은 그대로 있어요. 다시 한번 눌러 주세요.</p>
            <button
              type="button"
              onClick={() => {
                setStatus("working");
                setAttempt((n) => n + 1);
              }}
              className="btn-pop inline-flex min-h-14 items-center gap-2 rounded-2xl bg-sunny px-5 font-bold"
            >
              <RotateCcw aria-hidden="true" size={20} />
              다시 만들기
            </button>
          </div>
        )}
      </div>

      <div className="grid w-full max-w-md gap-3">
        <button
          type="button"
          onClick={() => void save()}
          disabled={status !== "ready" || saving}
          className="btn-pop flex min-h-16 items-center justify-center gap-2 rounded-2xl bg-berry px-5 font-display text-2xl text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? (
            <Loader2 aria-hidden="true" size={24} className="animate-spin" />
          ) : (
            <Download aria-hidden="true" size={24} />
          )}
          {status === "working" ? "만드는 중…" : saving ? "저장하는 중…" : "배경화면 이미지 저장"}
        </button>
        {notice && (
          <p role="status" className="rounded-xl bg-mint/15 px-4 py-3 text-lg font-bold">
            {notice}
          </p>
        )}
        <button
          type="button"
          onClick={onEdit}
          className="btn-pop flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-white px-5 text-xl font-bold"
        >
          <Pencil aria-hidden="true" size={20} />
          다시 꾸미기
        </button>
      </div>

      <div className="w-full max-w-md space-y-3 rounded-2xl border-2 border-dashed border-ink/25 bg-white/70 p-4 text-left text-base leading-relaxed">
        <p className="font-bold">저장 버튼이 잘 안 될 때는</p>
        <p>
          이미지를 크게 연 뒤, 이미지를 손가락으로 <b>길게 눌러</b> 주세요. 나오는 메뉴에서
          <b> ‘사진 앱에 저장’</b>(아이폰) 또는 <b>‘이미지 다운로드’</b>(안드로이드)를 누르면 돼요.
        </p>
        <button
          type="button"
          onClick={() => setZoomed(true)}
          disabled={status !== "ready"}
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border-[3px] border-ink bg-white text-lg font-bold disabled:opacity-50"
        >
          <Expand aria-hidden="true" size={20} />
          이미지 크게 보기
        </button>
      </div>

      {zoomed && imageUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="완성한 배경화면 크게 보기"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black/90 p-4"
        >
          <p className="text-center text-lg font-bold text-white">이미지를 길게 눌러 저장해 주세요.</p>
          <img
            src={imageUrl}
            alt="완성한 나의 동반 다짐 배경화면"
            className="max-h-[75svh] w-auto max-w-full rounded-2xl"
          />
          <button
            type="button"
            onClick={() => setZoomed(false)}
            className="flex min-h-14 items-center gap-2 rounded-2xl bg-white px-8 text-xl font-bold"
          >
            <X aria-hidden="true" size={22} />
            닫기
          </button>
        </div>
      )}
    </section>
  );
}

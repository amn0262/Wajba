import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Check,
  Clock,
  Copy,
  Flame,
  Minus,
  Pause,
  Play,
  Plus,
  Printer,
  RotateCcw,
  Share2,
  Timer,
  Users,
} from 'lucide-react';
import { Recipe } from '../types.ts';
import {
  formatDuration,
  formatTimerSeconds,
  scaleIngredientLine,
} from '../utils/arabic.ts';
import RecipeVisual from '../components/RecipeVisual.tsx';
import RecipeCard from '../components/RecipeCard.tsx';

interface RecipeDetailsProps {
  recipe: Recipe;
  relatedRecipes: Recipe[];
  isSaved: boolean;
  onToggleSave: (id: number) => void;
  onBack: () => void;
  onSelectRecipe: (id: number) => void;
  savedIds: number[];
  onToggleSaveCard: (e: React.MouseEvent, id: number) => void;
}

function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.35);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.15);
  } catch {
    // Ignore audio context restrictions gracefully
  }
}

const RecipeDetails: React.FC<RecipeDetailsProps> = ({
  recipe,
  relatedRecipes,
  isSaved,
  onToggleSave,
  onBack,
  onSelectRecipe,
  savedIds,
  onToggleSaveCard,
}) => {
  const [servings, setServings] = useState(recipe.servings);
  const [checkedIngredients, setCheckedIngredients] = useState<Record<string, boolean>>({});
  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);

  // Kitchen Timer State
  const defaultTimerMinutes = useMemo(() => {
    if (recipe.timerPresets && recipe.timerPresets.length > 0) {
      return recipe.timerPresets[1]?.minutes ?? recipe.timerPresets[0].minutes;
    }
    return Math.min(Math.max(recipe.time, 10), 180);
  }, [recipe]);

  const [timerDurationSec, setTimerDurationSec] = useState(defaultTimerMinutes * 60);
  const [timerRemainingSec, setTimerRemainingSec] = useState(defaultTimerMinutes * 60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerFinished, setTimerFinished] = useState(false);

  // Reset state whenever recipe changes
  useEffect(() => {
    window.scrollTo(0, 0);
    setServings(recipe.servings);
    setCheckedIngredients({});
    setCompletedSteps({});
    setTimerDurationSec(defaultTimerMinutes * 60);
    setTimerRemainingSec(defaultTimerMinutes * 60);
    setIsTimerRunning(false);
    setTimerFinished(false);
  }, [recipe.id, recipe.servings, defaultTimerMinutes]);

  // Countdown Effect
  useEffect(() => {
    if (!isTimerRunning) return;
    const interval = window.setInterval(() => {
      setTimerRemainingSec((prev) => {
        if (prev <= 1) {
          setIsTimerRunning(false);
          setTimerFinished(true);
          playGentleChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isTimerRunning]);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) window.clearTimeout(toastTimeoutRef.current);
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimeoutRef.current) window.clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = window.setTimeout(() => setToastMessage(null), 2600);
  };

  const scaleFactor = recipe.servings > 0 ? servings / recipe.servings : 1;

  const ingredientGroups = useMemo(() => {
    if (recipe.ingredientSections && recipe.ingredientSections.length > 0) {
      return recipe.ingredientSections;
    }
    return [{ title: 'المقادير', items: recipe.ingredients }];
  }, [recipe]);

  const totalIngredientCount = useMemo(
    () => ingredientGroups.reduce((sum, g) => sum + g.items.length, 0),
    [ingredientGroups]
  );

  const checkedCount = Object.values(checkedIngredients).filter(Boolean).length;
  const completedStepCount = Object.values(completedSteps).filter(Boolean).length;
  const stepProgress =
    recipe.steps.length > 0 ? Math.round((completedStepCount / recipe.steps.length) * 100) : 0;

  const toggleIngredient = (key: string) => {
    setCheckedIngredients((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleStep = (idx: number) => {
    setCompletedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const copyText = async (text: string, feedback: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        showToast(feedback);
      } else {
        showToast('تعذر النسخ التلقائي في هذا المتصفح');
      }
    } catch {
      showToast('تعذر النسخ التلقائي في هذا المتصفح');
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${recipe.name} — وجبة`,
          text: `${recipe.name}\n${recipe.intro}`,
          url,
        });
        return;
      } catch {
        // User cancelled or share failed; fall back to copy
      }
    }
    await copyText(url, 'تم نسخ رابط الوصفة');
  };

  const handleCopyIngredients = async () => {
    const lines: string[] = [`مقادير ${recipe.name} (${servings} أشخاص):`, ''];
    ingredientGroups.forEach((group) => {
      if (ingredientGroups.length > 1) {
        lines.push(`${group.title}:`);
      }
      group.items.forEach((item) => {
        lines.push(`- ${scaleIngredientLine(item, scaleFactor)}`);
      });
      lines.push('');
    });
    if (recipe.servingSections) {
      recipe.servingSections.forEach((section) => {
        lines.push(`${section.title}:`);
        section.items.forEach((item) => lines.push(`- ${item}`));
        lines.push('');
      });
    }
    await copyText(lines.join('\n').trim(), 'تم نسخ قائمة المقادير');
  };

  const selectTimerPreset = (minutes: number) => {
    setIsTimerRunning(false);
    setTimerFinished(false);
    setTimerDurationSec(minutes * 60);
    setTimerRemainingSec(minutes * 60);
  };

  const timerProgress =
    timerDurationSec > 0
      ? Math.round(((timerDurationSec - timerRemainingSec) / timerDurationSec) * 100)
      : 0;

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `${recipe.name}\n\n${recipe.intro}\n\nشاهد الوصفة كاملة:\n${window.location.href}`
  )}`;

  const timerPresets =
    recipe.timerPresets && recipe.timerPresets.length > 0
      ? recipe.timerPresets
      : [
          { label: '10 دقائق', minutes: 10 },
          { label: '20 دقيقة', minutes: 20 },
          { label: formatDuration(recipe.time), minutes: recipe.time },
        ];

  return (
    <div className="min-h-screen bg-canvas text-ink animate-fade-in">
      {/* Compact Single-Row Sticky Action Header */}
      <header className="sticky top-0 z-40 h-14 bg-canvas/95 backdrop-blur-md border-b border-black/[0.08] no-print">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-semibold text-ink hover:text-sumac transition-colors whitespace-nowrap shrink-0 py-1.5"
          >
            <ArrowRight className="w-4 h-4" strokeWidth={2} />
            <span>العودة للوصفات</span>
          </button>

          <span className="hidden md:block text-sm font-semibold text-ink-secondary truncate max-w-[40%]">
            {recipe.name}
          </span>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onToggleSave(recipe.id)}
              aria-label={isSaved ? 'إزالة من المحفوظات' : 'حفظ الوصفة'}
              aria-pressed={isSaved}
              className={`h-9 px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                isSaved
                  ? 'bg-sumac text-white border-sumac'
                  : 'bg-surface text-ink-secondary border-black/[0.1] hover:text-ink'
              }`}
            >
              <Bookmark
                className="w-4 h-4"
                strokeWidth={1.8}
                fill={isSaved ? 'currentColor' : 'none'}
              />
              <span className="hidden sm:inline">{isSaved ? 'محفوظة' : 'حفظ'}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              aria-label="طباعة الوصفة"
              className="w-9 h-9 rounded-lg border border-black/[0.1] bg-surface text-ink-secondary hover:text-ink inline-flex items-center justify-center transition-colors"
            >
              <Printer className="w-4 h-4" strokeWidth={1.8} />
            </button>

            <button
              type="button"
              onClick={handleShare}
              aria-label="مشاركة أو نسخ رابط الوصفة"
              className="w-9 h-9 rounded-lg border border-black/[0.1] bg-surface text-ink-secondary hover:text-ink inline-flex items-center justify-center transition-colors"
            >
              <Share2 className="w-4 h-4" strokeWidth={1.8} />
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="مشاركة عبر واتساب"
              className="h-9 px-3 rounded-lg bg-olive text-white hover:bg-olive/90 text-xs font-semibold inline-flex items-center justify-center transition-colors whitespace-nowrap"
            >
              واتساب
            </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10 pb-20 print-container">
        {/* Editorial Recipe Hero */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-stretch mb-10 sm:mb-12">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-ink-muted mb-4">
              <span className="font-semibold text-sumac">المطبخ ال{recipe.cuisine || 'سوري'}</span>
              <span aria-hidden="true">·</span>
              <span>{recipe.category}</span>
              <span aria-hidden="true">·</span>
              <span>{recipe.region}</span>
              {recipe.isVegetarian && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-olive font-medium">نباتي</span>
                </>
              )}
              {recipe.marinadeNote && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{recipe.marinadeNote}</span>
                </>
              )}
            </div>

            <h1 className="font-amiri font-bold text-3xl sm:text-4xl lg:text-[2.75rem] leading-[1.2] text-ink text-balance mb-4">
              {recipe.name}
            </h1>

            <p className="font-amiri text-lg sm:text-xl text-ink-secondary leading-relaxed max-w-2xl mb-8">
              {recipe.intro}
            </p>

            {/* Clean Typographic Metadata Strip */}
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-y-4 gap-x-6 pt-6 border-t border-black/[0.09] tabular-nums">
              <div>
                <dt className="text-xs text-ink-muted flex items-center gap-1.5 mb-1">
                  <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
                  وقت الطهي
                </dt>
                <dd className="text-sm sm:text-base font-bold text-ink">
                  {formatDuration(recipe.time)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted flex items-center gap-1.5 mb-1">
                  <Users className="w-3.5 h-3.5" strokeWidth={1.75} />
                  الكمية
                </dt>
                <dd className="text-sm sm:text-base font-bold text-ink">
                  {servings} أشخاص
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted mb-1">الصعوبة</dt>
                <dd className="text-sm sm:text-base font-bold text-ink">
                  {recipe.difficulty}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted flex items-center gap-1.5 mb-1">
                  <Flame className="w-3.5 h-3.5" strokeWidth={1.75} />
                  {recipe.prepTemp ? 'حرارة الفرن' : 'المكون الرئيسي'}
                </dt>
                <dd className="text-sm sm:text-base font-bold text-ink truncate">
                  {recipe.prepTemp || recipe.mainIngredient}
                </dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-6">
            <RecipeVisual
              recipe={recipe}
              variant="hero"
              className="w-full h-full min-h-[260px] sm:min-h-[340px] lg:min-h-[380px] rounded-2xl border border-black/[0.08] aspect-[4/3] lg:aspect-auto"
            />
          </div>
        </section>

        {/* Two-Column Culinary Workbench */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Right Column in RTL: Ingredients + Serving Scaler + Kitchen Timer */}
          <aside className="lg:col-span-5 lg:sticky lg:top-20 space-y-6">
            {/* Ingredients Card */}
            <div className="bg-surface rounded-2xl border border-black/[0.08] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-black/[0.07]">
                <div>
                  <h2 className="text-lg font-bold text-ink">المقادير</h2>
                  <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
                    {checkedCount > 0
                      ? `تم تجهيز ${checkedCount} من ${totalIngredientCount}`
                      : `${totalIngredientCount} مكون`}
                  </p>
                </div>

                {/* Serving Size Scaler */}
                <div
                  className="inline-flex items-center gap-1 bg-canvas rounded-lg p-1 border border-black/[0.08] no-print"
                  aria-label="تعديل عدد الأشخاص"
                >
                  <button
                    type="button"
                    onClick={() => setServings((s) => Math.max(1, s - 1))}
                    aria-label="إنقاص عدد الأشخاص"
                    className="w-7 h-7 rounded-md flex items-center justify-center text-ink hover:bg-surface transition-colors"
                  >
                    <Minus className="w-3.5 h-3.5" strokeWidth={2} />
                  </button>
                  <span className="px-2 text-xs font-bold text-ink tabular-nums min-w-[2.5rem] text-center">
                    {servings}
                  </span>
                  <button
                    type="button"
                    onClick={() => setServings((s) => Math.min(40, s + 1))}
                    aria-label="زيادة عدد الأشخاص"
                    className="w-7 h-7 rounded-md flex items-center justify-center text-ink hover:bg-surface transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                  </button>
                </div>
              </div>

              {servings !== recipe.servings && (
                <div className="mt-3 flex items-center justify-between text-xs text-sumac bg-sumac-soft px-3 py-2 rounded-lg no-print">
                  <span>تم تعديل الكميات لتناسب {servings} أشخاص</span>
                  <button
                    type="button"
                    onClick={() => setServings(recipe.servings)}
                    className="font-bold underline"
                  >
                    إعادة للأصل ({recipe.servings})
                  </button>
                </div>
              )}

              {/* Grouped or Single Ingredient List */}
              <div className="mt-5 space-y-6">
                {ingredientGroups.map((group, gIdx) => (
                  <div key={gIdx}>
                    {ingredientGroups.length > 1 && (
                      <div className="mb-3 pb-2 border-b border-black/[0.06]">
                        <h3 className="text-sm font-bold text-sumac">{group.title}</h3>
                        {group.subtitle && (
                          <p className="text-xs text-ink-muted mt-0.5">{group.subtitle}</p>
                        )}
                      </div>
                    )}
                    <ul className="space-y-1.5">
                      {group.items.map((rawItem, idx) => {
                        const key = `${gIdx}-${idx}`;
                        const checked = Boolean(checkedIngredients[key]);
                        const displayItem = scaleIngredientLine(rawItem, scaleFactor);
                        return (
                          <li key={key}>
                            <button
                              type="button"
                              onClick={() => toggleIngredient(key)}
                              aria-pressed={checked}
                              className={`w-full text-right flex items-start gap-3 py-2 px-2.5 rounded-lg transition-colors ${
                                checked ? 'bg-canvas/70' : 'hover:bg-canvas/60'
                              }`}
                            >
                              <span
                                className={`mt-1 w-[18px] h-[18px] rounded-[5px] border shrink-0 flex items-center justify-center transition-colors ${
                                  checked
                                    ? 'bg-olive border-olive text-white'
                                    : 'border-black/25 bg-surface'
                                }`}
                              >
                                {checked && <Check className="w-3 h-3" strokeWidth={3} />}
                              </span>
                              <span
                                className={`font-amiri text-[17px] leading-snug transition-colors ${
                                  checked ? 'line-through text-ink-muted' : 'text-ink'
                                }`}
                              >
                                {displayItem}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>

              {/* Quick Actions */}
              <div className="mt-5 pt-4 border-t border-black/[0.07] flex items-center justify-between gap-3 no-print">
                <button
                  type="button"
                  onClick={handleCopyIngredients}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-sumac transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" strokeWidth={1.8} />
                  نسخ المقادير
                </button>
                {checkedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setCheckedIngredients({})}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.8} />
                    إلغاء التحديد
                  </button>
                )}
              </div>
            </div>

            {/* Kitchen Timer Card */}
            <div className="bg-surface rounded-2xl border border-black/[0.08] p-5 sm:p-6 no-print">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold text-ink inline-flex items-center gap-2">
                  <Timer className="w-4 h-4 text-sumac" strokeWidth={1.9} />
                  مؤقت المطبخ
                </h2>
                {timerFinished && (
                  <span className="text-xs font-bold text-olive">انتهى الوقت</span>
                )}
              </div>

              {/* Presets */}
              <div className="flex flex-wrap gap-1.5 mb-5">
                {timerPresets.map((preset) => {
                  const active = timerDurationSec === preset.minutes * 60;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => selectTimerPreset(preset.minutes)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap tabular-nums ${
                        active
                          ? 'bg-ink text-white border-ink'
                          : 'bg-canvas text-ink-secondary border-black/[0.08] hover:text-ink'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              {/* Display */}
              <div className="text-center py-2">
                <div
                  className={`text-4xl font-bold tabular-nums tracking-wider ${
                    timerFinished ? 'text-olive' : 'text-ink'
                  }`}
                  aria-live="polite"
                >
                  {formatTimerSeconds(timerRemainingSec)}
                </div>
              </div>

              {/* Progress Bar */}
              <div className="h-1.5 w-full bg-canvas rounded-full overflow-hidden my-4">
                <div
                  className="h-full bg-sumac transition-all duration-300"
                  style={{ width: `${timerProgress}%` }}
                />
              </div>

              {/* Controls */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (timerRemainingSec === 0) {
                      setTimerRemainingSec(timerDurationSec);
                      setTimerFinished(false);
                    }
                    setIsTimerRunning((r) => !r);
                  }}
                  className="flex-1 h-10 rounded-lg bg-sumac hover:bg-sumac-hover text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  {isTimerRunning ? (
                    <>
                      <Pause className="w-4 h-4" strokeWidth={2} />
                      إيقاف مؤقت
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" strokeWidth={2} />
                      {timerRemainingSec === 0 ? 'إعادة البدء' : 'بدء المؤقت'}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsTimerRunning(false);
                    setTimerFinished(false);
                    setTimerRemainingSec(timerDurationSec);
                  }}
                  aria-label="إعادة ضبط المؤقت"
                  className="w-10 h-10 rounded-lg border border-black/[0.1] bg-canvas text-ink-secondary hover:text-ink inline-flex items-center justify-center transition-colors"
                >
                  <RotateCcw className="w-4 h-4" strokeWidth={1.8} />
                </button>
              </div>
            </div>
          </aside>

          {/* Left Column in RTL: Steps + Serving Suggestions */}
          <div className="lg:col-span-7 space-y-10">
            <div>
              <div className="flex items-end justify-between gap-4 pb-4 border-b border-black/[0.09] mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-ink">طريقة التحضير</h2>
                  <p className="text-xs text-ink-muted mt-1 no-print">
                    اضغط على أي خطوة لتمييزها عند إتمامها
                  </p>
                </div>
                <span className="text-xs font-semibold text-ink-secondary tabular-nums whitespace-nowrap">
                  {completedStepCount} / {recipe.steps.length} مكتمل
                </span>
              </div>

              {/* Subtle Step Completion Bar */}
              <div className="h-1 w-full bg-subtle rounded-full overflow-hidden mb-7 no-print">
                <div
                  className="h-full bg-olive transition-all duration-300"
                  style={{ width: `${stepProgress}%` }}
                />
              </div>

              <ol className="space-y-4">
                {recipe.steps.map((step, idx) => {
                  const done = Boolean(completedSteps[idx]);
                  const stepNum = String(idx + 1).padStart(2, '0');
                  return (
                    <li key={idx}>
                      <button
                        type="button"
                        onClick={() => toggleStep(idx)}
                        aria-pressed={done}
                        className={`w-full text-right p-5 rounded-xl border transition-all duration-200 flex items-start gap-4 ${
                          done
                            ? 'bg-canvas/80 border-black/[0.05]'
                            : 'bg-surface border-black/[0.08] hover:border-black/20'
                        }`}
                      >
                        <span
                          className={`w-9 h-9 rounded-full shrink-0 flex items-center justify-center text-xs font-bold tabular-nums border transition-colors ${
                            done
                              ? 'bg-olive border-olive text-white'
                              : 'bg-canvas border-black/[0.1] text-sumac'
                          }`}
                        >
                          {done ? <Check className="w-4 h-4" strokeWidth={2.5} /> : stepNum}
                        </span>
                        <div className="flex-1 pt-0.5">
                          <p
                            className={`font-amiri text-xl leading-[1.85] transition-colors ${
                              done ? 'text-ink-muted line-through' : 'text-ink'
                            }`}
                          >
                            {step}
                          </p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Serving Suggestions / Bread Glaze (e.g., for Roasted Chicken) */}
            {recipe.servingSections && recipe.servingSections.length > 0 && (
              <div className="pt-8 border-t border-black/[0.09]">
                <h2 className="text-2xl font-bold text-ink mb-2">أفكار للتقديم</h2>
                <p className="text-sm text-ink-muted mb-6">
                  إضافات اختيارية تُبرز النكهة الشامية على المائدة
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {recipe.servingSections.map((section, idx) => (
                    <div
                      key={idx}
                      className="bg-surface rounded-xl border border-black/[0.08] p-5"
                    >
                      <h3 className="text-sm font-bold text-sumac pb-2.5 mb-3 border-b border-black/[0.06]">
                        {section.title}
                      </h3>
                      <ul className="space-y-2">
                        {section.items.map((item, iIdx) => (
                          <li
                            key={iIdx}
                            className="font-amiri text-[17px] text-ink-secondary flex items-start gap-2.5"
                          >
                            <span
                              className="mt-2.5 w-1.5 h-1.5 rounded-full bg-sumac/60 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Related Recipes */}
        {relatedRecipes.length > 0 && (
          <section className="mt-16 pt-12 border-t border-black/[0.09] no-print">
            <div className="flex items-end justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-ink">وصفات قد تعجبك أيضاً</h2>
                <p className="text-sm text-ink-muted mt-1">مختارات قريبة من ذوق هذا الطبق</p>
              </div>
              <button
                type="button"
                onClick={onBack}
                className="text-sm font-semibold text-sumac hover:underline whitespace-nowrap"
              >
                عرض الكل
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedRecipes.map((rel) => (
                <RecipeCard
                  key={rel.id}
                  recipe={rel}
                  onClick={() => onSelectRecipe(rel.id)}
                  isSaved={savedIds.includes(rel.id)}
                  onToggleSave={onToggleSaveCard}
                />
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Quiet Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-ink text-white text-sm font-medium px-5 py-2.5 rounded-full shadow-lg animate-fade-in no-print"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
};

export default RecipeDetails;
import React, { useEffect } from 'react';
import { X, RotateCcw } from 'lucide-react';
import { Cuisine, Difficulty, FilterState, SortOption } from '../types.ts';

interface FilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  uniqueRegions: string[];
  uniqueIngredients: string[];
  resultCount: number;
}

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'featured', label: 'المميزة أولاً' },
  { value: 'fastest', label: 'الأسرع تحضيراً' },
  { value: 'easiest', label: 'الأسهل' },
  { value: 'alphabetical', label: 'أبجدياً' },
];

const DIFFICULTIES: Difficulty[] = ['سهل', 'متوسط', 'صعب'];
const CUISINES: { value: Cuisine; label: string }[] = [
  { value: 'الكل', label: 'الكل' },
  { value: 'سوري', label: 'السوري' },
  { value: 'تركي', label: 'التركي' },
  { value: 'لبناني', label: 'اللبناني' },
  { value: 'عراقي', label: 'العراقي' },
];

const FilterModal: React.FC<FilterModalProps> = ({
  isOpen,
  onClose,
  filters,
  setFilters,
  uniqueRegions,
  uniqueIngredients,
  resultCount,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const resetFilters = () => {
    setFilters({
      cuisine: 'الكل',
      region: null,
      difficulty: null,
      mainIngredient: null,
      isVegetarian: null,
      sortBy: 'featured',
    });
  };

  const activeCount =
    (filters.cuisine !== 'الكل' ? 1 : 0) +
    (filters.region ? 1 : 0) +
    (filters.difficulty ? 1 : 0) +
    (filters.mainIngredient ? 1 : 0) +
    (filters.isVegetarian ? 1 : 0) +
    (filters.sortBy !== 'featured' ? 1 : 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="filter-dialog-title"
    >
      <div
        className="bg-surface w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl border border-black/[0.08] shadow-2xl max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-black/[0.08] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <h2 id="filter-dialog-title" className="text-lg font-bold text-ink">
              تصفية وترتيب الوصفات
            </h2>
            {activeCount > 0 && (
              <span className="text-xs text-ink-muted tabular-nums">
                ({activeCount} نشط)
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة التصفية"
            className="w-9 h-9 rounded-full flex items-center justify-center text-ink-secondary hover:bg-subtle hover:text-ink transition-colors"
          >
            <X className="w-5 h-5" strokeWidth={1.8} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 space-y-7 overflow-y-auto no-scrollbar">
          {/* Cuisine Filter */}
          <div>
            <h3 className="text-sm font-bold text-ink mb-3">المطبخ</h3>
            <div className="flex flex-wrap gap-2">
              {CUISINES.map((c) => {
                const active = filters.cuisine === c.value;
                return (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setFilters((prev) => ({ ...prev, cuisine: c.value, region: null }))}
                    className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors border whitespace-nowrap ${
                      active
                        ? 'bg-sumac text-white border-sumac'
                        : 'bg-surface text-ink-secondary border-black/[0.1] hover:border-black/25 hover:text-ink'
                    }`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sort Order */}
          <div>
            <h3 className="text-sm font-bold text-ink mb-3">ترتيب النتائج</h3>
            <div className="grid grid-cols-2 gap-2">
              {SORT_OPTIONS.map((opt) => {
                const active = filters.sortBy === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFilters((prev) => ({ ...prev, sortBy: opt.value }))}
                    className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-colors border whitespace-nowrap ${
                      active
                        ? 'bg-ink text-white border-ink'
                        : 'bg-canvas text-ink-secondary border-black/[0.08] hover:border-black/25 hover:text-ink'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Region Filter */}
          <div>
            <h3 className="text-sm font-bold text-ink mb-3">المنطقة</h3>
            <div className="flex flex-wrap gap-2">
              {uniqueRegions.map((r) => {
                const active = filters.region === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() =>
                      setFilters((prev) => ({ ...prev, region: prev.region === r ? null : r }))
                    }
                    className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors border whitespace-nowrap ${
                      active
                        ? 'bg-sumac text-white border-sumac'
                        : 'bg-surface text-ink-secondary border-black/[0.1] hover:border-black/25 hover:text-ink'
                    }`}
                  >
                    {r}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Difficulty Filter */}
          <div>
            <h3 className="text-sm font-bold text-ink mb-3">مستوى الصعوبة</h3>
            <div className="grid grid-cols-3 gap-2">
              {DIFFICULTIES.map((d) => {
                const active = filters.difficulty === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() =>
                      setFilters((prev) => ({
                        ...prev,
                        difficulty: prev.difficulty === d ? null : d,
                      }))
                    }
                    className={`py-2.5 rounded-lg text-sm font-medium transition-colors border whitespace-nowrap ${
                      active
                        ? 'bg-sumac text-white border-sumac'
                        : 'bg-surface text-ink-secondary border-black/[0.1] hover:border-black/25 hover:text-ink'
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main Ingredient Filter */}
          <div>
            <h3 className="text-sm font-bold text-ink mb-3">المكون الرئيسي</h3>
            <select
              value={filters.mainIngredient || ''}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  mainIngredient: e.target.value || null,
                }))
              }
              aria-label="اختيار المكون الرئيسي"
              className="w-full h-11 px-3.5 rounded-lg bg-canvas border border-black/[0.12] text-sm text-ink focus:outline-none focus:border-sumac"
            >
              <option value="">جميع المكونات</option>
              {uniqueIngredients.map((ing) => (
                <option key={ing} value={ing}>
                  {ing}
                </option>
              ))}
            </select>
          </div>

          {/* Vegetarian Toggle */}
          <div className="flex items-center justify-between py-3 px-4 rounded-xl bg-olive-soft border border-olive/15">
            <div>
              <span className="block text-sm font-bold text-olive">وصفات نباتية فقط</span>
              <span className="block text-xs text-ink-secondary mt-0.5">
                إظهار الأطباق الخالية من اللحوم والدجاج
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(filters.isVegetarian)}
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  isVegetarian: prev.isVegetarian ? null : true,
                }))
              }
              className={`relative w-12 h-7 rounded-full transition-colors duration-200 shrink-0 ${
                filters.isVegetarian ? 'bg-olive' : 'bg-black/20'
              }`}
            >
              <span
                className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                  filters.isVegetarian ? 'left-1' : 'right-1'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-black/[0.08] bg-canvas/70 flex items-center gap-3">
          <button
            type="button"
            onClick={resetFilters}
            disabled={activeCount === 0}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-semibold text-ink-secondary hover:text-ink hover:bg-subtle disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" strokeWidth={1.8} />
            إعادة تعيين
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-5 py-2.5 rounded-lg text-sm font-bold text-white bg-sumac hover:bg-sumac-hover transition-colors whitespace-nowrap tabular-nums"
          >
            عرض النتائج ({resultCount})
          </button>
        </div>
      </div>
    </div>
  );
};

export default FilterModal;
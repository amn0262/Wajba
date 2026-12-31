import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  Bookmark,
  ChevronDown,
  Clock,
  Flame,
  Search,
  Shuffle,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { RECIPES_DATA } from './constants.ts';
import { Category, Cuisine, Difficulty, FilterState, RecipeCuisine } from './types.ts';
import { formatDuration, normalizeArabic } from './utils/arabic.ts';
import RecipeCard from './components/RecipeCard.tsx';
import RecipeDetails from './pages/RecipeDetails.tsx';
import FilterModal from './components/FilterModal.tsx';
import RecipeVisual from './components/RecipeVisual.tsx';

const SAVED_STORAGE_KEY = 'wajba_saved_recipe_ids_v1';
const PAGE_SIZE = 24;

const ALL_CATEGORIES: Category[] = [
  'الكل',
  'وجبات رئيسية',
  'مقبلات',
  'حلويات',
  'شوربات',
  'معجنات',
  'مشروبات',
];

const CUISINE_META: {
  id: RecipeCuisine;
  title: string;
  subtitle: string;
  accentClass: string;
}[] = [
  {
    id: 'سوري',
    title: 'المطبخ السوري',
    subtitle: 'دمشق · حلب · حمص · حماة · الساحل',
    accentClass: 'bg-[#8b2635]',
  },
  {
    id: 'تركي',
    title: 'المطبخ التركي',
    subtitle: 'إسطنبول · بورصة · غازي عنتاب',
    accentClass: 'bg-[#2f3d4e]',
  },
  {
    id: 'لبناني',
    title: 'المطبخ اللبناني',
    subtitle: 'بيروت · جبل لبنان · البقاع',
    accentClass: 'bg-[#2d4534]',
  },
  {
    id: 'عراقي',
    title: 'المطبخ العراقي',
    subtitle: 'بغداد · الموصل · البصرة · النجف',
    accentClass: 'bg-[#6b4d2a]',
  },
];

const DIFFICULTY_RANK: Record<Difficulty, number> = {
  سهل: 1,
  متوسط: 2,
  صعب: 3,
};

const DEFAULT_FILTERS: FilterState = {
  cuisine: 'الكل',
  region: null,
  difficulty: null,
  mainIngredient: null,
  isVegetarian: null,
  sortBy: 'featured',
};

const App: React.FC = () => {
  const [view, setView] = useState<'home' | 'details'>('home');
  const [selectedRecipeId, setSelectedRecipeId] = useState<number | null>(null);

  // Saved / Bookmarked recipes in localStorage
  const [savedIds, setSavedIds] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'number') : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedIds]);

  // Search, Filter & Pagination State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<Category>('الكل');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Reset pagination whenever filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [searchQuery, selectedCategory, showSavedOnly, advancedFilters]);

  // Featured hero spotlight (starts with Syrian Roasted Chicken)
  const featuredCandidates = useMemo(
    () => RECIPES_DATA.filter((r) => Boolean(r.image)),
    []
  );
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const featuredRecipe = featuredCandidates[featuredIndex] ?? RECIPES_DATA[0];

  // Curated photographic gallery row (cross-cuisine showcase, excluding current hero)
  const showcaseRecipes = useMemo(() => {
    const others = featuredCandidates.filter((r) => r.id !== featuredRecipe?.id);
    const preferredOrder: RecipeCuisine[] = ['سوري', 'تركي', 'لبناني', 'عراقي'];
    const picked: typeof others = [];
    for (const cuisine of preferredOrder) {
      const match = others.find(
        (r) => (r.cuisine || 'سوري') === cuisine && !picked.some((p) => p.id === r.id)
      );
      if (match) picked.push(match);
    }
    for (const r of others) {
      if (picked.length >= 4) break;
      if (!picked.some((p) => p.id === r.id)) picked.push(r);
    }
    return picked;
  }, [featuredCandidates, featuredRecipe?.id]);

  // Counts per cuisine
  const cuisineCounts = useMemo(() => {
    const map: Record<RecipeCuisine, number> = {
      سوري: 0,
      تركي: 0,
      لبناني: 0,
      عراقي: 0,
    };
    RECIPES_DATA.forEach((r) => {
      const c = r.cuisine || 'سوري';
      map[c] += 1;
    });
    return map;
  }, []);

  const catalogRef = useRef<HTMLElement | null>(null);

  // Deep Linking on Mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const idParam = params.get('id');
    if (idParam) {
      const id = parseInt(idParam, 10);
      const found = RECIPES_DATA.find((r) => r.id === id);
      if (found) {
        setSelectedRecipeId(id);
        setView('details');
      }
    }
  }, []);

  const navigateToRecipe = (id: number) => {
    setSelectedRecipeId(id);
    setView('details');
    const newUrl = `${window.location.pathname}?id=${id}`;
    window.history.pushState({ id }, '', newUrl);
  };

  const navigateHome = () => {
    setView('home');
    setSelectedRecipeId(null);
    window.history.pushState({}, '', window.location.pathname);
  };

  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const idParam = params.get('id');
      if (idParam) {
        const id = parseInt(idParam, 10);
        if (RECIPES_DATA.some((r) => r.id === id)) {
          setSelectedRecipeId(id);
          setView('details');
          return;
        }
      }
      setView('home');
      setSelectedRecipeId(null);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const toggleSaveId = (id: number) => {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSaveFromCard = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    toggleSaveId(id);
  };

  // Dynamic Region options scoped by selected cuisine
  const uniqueRegions = useMemo(() => {
    const pool =
      advancedFilters.cuisine === 'الكل'
        ? RECIPES_DATA
        : RECIPES_DATA.filter((r) => (r.cuisine || 'سوري') === advancedFilters.cuisine);
    return Array.from(new Set(pool.map((r) => r.region)));
  }, [advancedFilters.cuisine]);

  const uniqueIngredients = useMemo(
    () =>
      Array.from(new Set(RECIPES_DATA.map((r) => r.mainIngredient))).sort((a, b) =>
        a.localeCompare(b, 'ar')
      ),
    []
  );

  const activeFilterCount =
    (advancedFilters.cuisine !== 'الكل' ? 1 : 0) +
    (advancedFilters.region ? 1 : 0) +
    (advancedFilters.difficulty ? 1 : 0) +
    (advancedFilters.mainIngredient ? 1 : 0) +
    (advancedFilters.isVegetarian ? 1 : 0) +
    (advancedFilters.sortBy !== 'featured' ? 1 : 0);

  // Normalized Arabic Search + Cuisine/Category Filtering + Sorting
  const filteredRecipes = useMemo(() => {
    const normalizedQuery = normalizeArabic(searchQuery);

    const list = RECIPES_DATA.filter((recipe) => {
      const cuisine = recipe.cuisine || 'سوري';
      if (showSavedOnly && !savedIds.includes(recipe.id)) return false;

      if (advancedFilters.cuisine !== 'الكل' && cuisine !== advancedFilters.cuisine) {
        return false;
      }

      if (normalizedQuery) {
        const matches =
          normalizeArabic(recipe.name).includes(normalizedQuery) ||
          normalizeArabic(cuisine).includes(normalizedQuery) ||
          normalizeArabic(recipe.region).includes(normalizedQuery) ||
          normalizeArabic(recipe.category).includes(normalizedQuery) ||
          normalizeArabic(recipe.intro).includes(normalizedQuery) ||
          normalizeArabic(recipe.mainIngredient).includes(normalizedQuery) ||
          recipe.ingredients.some((ing) => normalizeArabic(ing).includes(normalizedQuery));
        if (!matches) return false;
      }

      if (!showSavedOnly && selectedCategory !== 'الكل' && recipe.category !== selectedCategory) {
        return false;
      }

      if (advancedFilters.region && recipe.region !== advancedFilters.region) return false;
      if (advancedFilters.difficulty && recipe.difficulty !== advancedFilters.difficulty) {
        return false;
      }
      if (
        advancedFilters.mainIngredient &&
        recipe.mainIngredient !== advancedFilters.mainIngredient
      ) {
        return false;
      }
      if (advancedFilters.isVegetarian && !recipe.isVegetarian) return false;

      return true;
    });

    const sorted = [...list];
    switch (advancedFilters.sortBy) {
      case 'fastest':
        sorted.sort((a, b) => a.time - b.time);
        break;
      case 'easiest':
        sorted.sort(
          (a, b) =>
            DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty] || a.time - b.time
        );
        break;
      case 'alphabetical':
        sorted.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
        break;
      case 'featured':
      default:
        sorted.sort((a, b) => {
          if (a.featured && !b.featured) return -1;
          if (!a.featured && b.featured) return 1;
          if (a.image && !b.image) return -1;
          if (!a.image && b.image) return 1;
          // Prioritize Syrian cuisine naturally in default order
          const aSyrian = (a.cuisine || 'سوري') === 'سوري';
          const bSyrian = (b.cuisine || 'سوري') === 'سوري';
          if (aSyrian && !bSyrian) return -1;
          if (!aSyrian && bSyrian) return 1;
          return 0;
        });
        break;
    }

    return sorted;
  }, [searchQuery, selectedCategory, showSavedOnly, savedIds, advancedFilters]);

  const visibleRecipes = filteredRecipes.slice(0, visibleCount);
  const remainingCount = filteredRecipes.length - visibleRecipes.length;

  const resetAllFilters = () => {
    setSearchQuery('');
    setSelectedCategory('الكل');
    setShowSavedOnly(false);
    setAdvancedFilters(DEFAULT_FILTERS);
  };

  const selectCuisine = (cuisine: Cuisine, shouldScroll = true) => {
    setShowSavedOnly(false);
    setAdvancedFilters((prev) => ({ ...prev, cuisine, region: null }));
    if (shouldScroll) {
      catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const cycleFeatured = () => {
    if (featuredCandidates.length <= 1) return;
    setFeaturedIndex((idx) => (idx + 1) % featuredCandidates.length);
  };

  // RENDER DETAILS VIEW
  if (view === 'details' && selectedRecipeId !== null) {
    const recipe = RECIPES_DATA.find((r) => r.id === selectedRecipeId);
    if (recipe) {
      const related = RECIPES_DATA.filter(
        (r) =>
          r.id !== recipe.id &&
          ((r.cuisine || 'سوري') === (recipe.cuisine || 'سوري') ||
            r.category === recipe.category)
      )
        .sort((a, b) => Number(Boolean(b.image)) - Number(Boolean(a.image)))
        .slice(0, 3);

      return (
        <RecipeDetails
          recipe={recipe}
          relatedRecipes={related}
          isSaved={savedIds.includes(recipe.id)}
          onToggleSave={toggleSaveId}
          onBack={navigateHome}
          onSelectRecipe={navigateToRecipe}
          savedIds={savedIds}
          onToggleSaveCard={handleToggleSaveFromCard}
        />
      );
    }
  }

  const isDefaultHome =
    !searchQuery.trim() &&
    selectedCategory === 'الكل' &&
    !showSavedOnly &&
    activeFilterCount === 0;

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      {/* Strict 3-Zone Top Bar Contract (Single Row, <= 64px height) */}
      <header className="sticky top-0 z-30 h-16 bg-canvas/95 backdrop-blur-md border-b border-black/[0.08]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <button
            type="button"
            onClick={() => {
              resetAllFilters();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-amiri font-bold text-3xl leading-none text-sumac whitespace-nowrap shrink-0"
          >
            وجبة
          </button>

          {/* Zone 2: 5 Concise Single-line Cuisine Nav Links */}
          <nav
            aria-label="المطابخ"
            className="hidden md:flex items-center gap-7 text-sm font-semibold text-ink-secondary"
          >
            {(
              [
                { value: 'الكل', label: 'الكل' },
                { value: 'سوري', label: 'السوري' },
                { value: 'تركي', label: 'التركي' },
                { value: 'لبناني', label: 'اللبناني' },
                { value: 'عراقي', label: 'العراقي' },
              ] as { value: Cuisine; label: string }[]
            ).map((item) => {
              const active = !showSavedOnly && advancedFilters.cuisine === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => selectCuisine(item.value, true)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-ink border-sumac' : 'border-transparent hover:text-ink'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setIsFilterModalOpen(true)}
              className={`h-10 px-4 rounded-lg text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 border ${
                activeFilterCount > 0
                  ? 'bg-sumac text-white border-sumac hover:bg-sumac-hover'
                  : 'bg-ink text-white border-ink hover:bg-ink/90'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" strokeWidth={1.9} />
              <span>تصفية</span>
              {activeFilterCount > 0 && (
                <span className="tabular-nums text-xs opacity-90">({activeFilterCount})</span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-20">
        {/* Upgraded Editorial Magazine Cover Hero */}
        {isDefaultHome && featuredRecipe && (
          <section className="mb-14 sm:mb-16 animate-fade-in">
            <div className="relative rounded-2xl overflow-hidden bg-[#1a1916] min-h-[420px] sm:min-h-[470px] lg:min-h-[510px] grid grid-cols-1 lg:grid-cols-12 items-stretch border border-black/[0.08]">
              {/* Full Visual Background with Measured Scrim */}
              <div
                onClick={() => navigateToRecipe(featuredRecipe.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigateToRecipe(featuredRecipe.id);
                  }
                }}
                aria-label={`فتح وصفة ${featuredRecipe.name}`}
                className="relative lg:col-span-7 h-64 sm:h-80 lg:h-auto overflow-hidden cursor-pointer group order-1 lg:order-2"
              >
                <RecipeVisual
                  recipe={featuredRecipe}
                  variant="hero"
                  className="w-full h-full"
                  imageClassName="group-hover:scale-[1.03]"
                />
                <div
                  className="hidden lg:block absolute inset-y-0 right-0 w-28 bg-gradient-to-l from-[#1a1916] to-transparent pointer-events-none"
                  aria-hidden="true"
                />
              </div>

              {/* Editorial Typography Overlay Column */}
              <div className="lg:col-span-5 relative z-10 p-6 sm:p-9 lg:p-11 flex flex-col justify-between text-white order-2 lg:order-1">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-white/75 mb-5">
                    <span className="font-semibold text-[#e6b3b9]">
                      {featuredRecipe.featured ? 'وصفة مميزة' : 'مختار اليوم'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>المطبخ ال{featuredRecipe.cuisine || 'سوري'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{featuredRecipe.region}</span>
                  </div>

                  <h1 className="font-amiri font-bold text-3xl sm:text-4xl lg:text-[2.85rem] leading-[1.2] text-white text-balance mb-4">
                    {featuredRecipe.name}
                  </h1>

                  <p className="font-amiri text-lg sm:text-[1.18rem] text-white/80 leading-[1.75] max-w-md mb-8">
                    {featuredRecipe.intro}
                  </p>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => navigateToRecipe(featuredRecipe.id)}
                      className="h-11 px-6 rounded-lg bg-sumac hover:bg-sumac-hover text-white text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                    >
                      <span>عرض الوصفة</span>
                      <ArrowLeft className="w-4 h-4" strokeWidth={2} />
                    </button>

                    <button
                      type="button"
                      onClick={cycleFeatured}
                      className="h-11 px-4 rounded-lg border border-white/25 hover:bg-white/10 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                    >
                      <Shuffle className="w-4 h-4 opacity-85" strokeWidth={1.8} />
                      <span>طبق آخر</span>
                    </button>
                  </div>
                </div>

                {/* Quiet Fact Strip inside Hero */}
                <dl className="grid grid-cols-3 gap-4 mt-8 pt-6 border-t border-white/15 tabular-nums">
                  <div>
                    <dt className="text-[11px] text-white/60 mb-0.5 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
                      المدة
                    </dt>
                    <dd className="text-sm font-semibold text-white">
                      {formatDuration(featuredRecipe.time)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-white/60 mb-0.5">الصعوبة</dt>
                    <dd className="text-sm font-semibold text-white">
                      {featuredRecipe.difficulty}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-white/60 mb-0.5 flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5" strokeWidth={1.75} />
                      {featuredRecipe.prepTemp ? 'الحرارة' : 'التصنيف'}
                    </dt>
                    <dd className="text-sm font-semibold text-white truncate">
                      {featuredRecipe.prepTemp || featuredRecipe.category}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* 4-Column Cuisine Gateway Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-5">
              {CUISINE_META.map((c) => {
                const count = cuisineCounts[c.id];
                const isPrimary = c.id === 'سوري';
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => selectCuisine(c.id, true)}
                    className={`group text-right p-5 rounded-xl border transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_-14px_rgba(26,25,22,0.22)] flex flex-col justify-between ${
                      isPrimary
                        ? 'bg-surface border-sumac/35'
                        : 'bg-surface border-black/[0.08] hover:border-black/20'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-xs font-semibold text-ink-muted tabular-nums">
                        {count} وصفة{isPrimary ? ' · المطبخ الرئيسي' : ''}
                      </span>
                      <span
                        className={`w-6 h-0.5 rounded-full transition-all duration-200 group-hover:w-9 ${c.accentClass}`}
                        aria-hidden="true"
                      />
                    </div>
                    <div>
                      <h2 className="font-amiri text-2xl font-bold text-ink group-hover:text-sumac transition-colors">
                        {c.title}
                      </h2>
                      <p className="text-xs text-ink-muted mt-1 truncate">{c.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Curated Cross-Cuisine Photographed Showcase */}
        {isDefaultHome && showcaseRecipes.length > 0 && (
          <section className="mb-14 sm:mb-16 animate-fade-in">
            <div className="flex items-end justify-between pb-4 border-b border-black/[0.09] mb-6">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-ink">مختارات بالصور</h2>
                <p className="text-sm text-ink-muted mt-1">
                  أشهر الأطباق من سوريا وتركيا ولبنان والعراق
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
                className="text-sm font-semibold text-sumac hover:underline whitespace-nowrap"
              >
                تصفح الكل ({RECIPES_DATA.length})
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
              {showcaseRecipes.map((dish) => (
                <RecipeCard
                  key={dish.id}
                  recipe={dish}
                  onClick={() => navigateToRecipe(dish.id)}
                  isSaved={savedIds.includes(dish.id)}
                  onToggleSave={handleToggleSaveFromCard}
                />
              ))}
            </div>
          </section>
        )}

        {/* Complete Searchable & Filterable Catalog */}
        <section ref={catalogRef} className="scroll-mt-20">
          {/* Toolbar Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-black/[0.09] mb-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-ink">
                {showSavedOnly
                  ? 'الوصفات المحفوظة'
                  : advancedFilters.cuisine !== 'الكل'
                  ? `وصفات المطبخ ال${advancedFilters.cuisine}`
                  : searchQuery.trim()
                  ? 'نتائج البحث'
                  : selectedCategory === 'الكل'
                  ? 'جميع الوصفات'
                  : selectedCategory}
              </h2>
              <p className="text-sm text-ink-muted mt-1 tabular-nums">
                {filteredRecipes.length} وصفة مطابقة
                {!showSavedOnly &&
                  advancedFilters.cuisine === 'الكل' &&
                  selectedCategory === 'الكل' &&
                  !searchQuery.trim() && (
                    <span> · {RECIPES_DATA.length} طبقاً عربياً وتركياً أصيلاً</span>
                  )}
              </p>
            </div>

            {/* Search Input */}
            <div className="relative w-full md:w-80 lg:w-96">
              <Search
                className="w-4 h-4 text-ink-muted absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.9}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن وصفة، مطبخ، مكون، أو مدينة..."
                aria-label="ابحث في الوصفات"
                className="w-full h-11 pr-10 pl-9 rounded-lg bg-surface border border-black/[0.11] text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-sumac transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="مسح البحث"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-subtle transition-colors"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={2} />
                </button>
              )}
            </div>
          </div>

          {/* Row 1: Cuisine Filter Segmented Strip */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 mb-3">
            {(
              [
                { value: 'الكل', label: `الكل (${RECIPES_DATA.length})` },
                { value: 'سوري', label: `سوري (${cuisineCounts['سوري']})` },
                { value: 'تركي', label: `تركي (${cuisineCounts['تركي']})` },
                { value: 'لبناني', label: `لبناني (${cuisineCounts['لبناني']})` },
                { value: 'عراقي', label: `عراقي (${cuisineCounts['عراقي']})` },
              ] as { value: Cuisine; label: string }[]
            ).map((c) => {
              const active = !showSavedOnly && advancedFilters.cuisine === c.value;
              return (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => selectCuisine(c.value, false)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors border tabular-nums ${
                    active
                      ? 'bg-sumac text-white border-sumac'
                      : 'bg-surface text-ink-secondary border-black/[0.08] hover:border-black/25 hover:text-ink'
                  }`}
                >
                  {c.label}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setShowSavedOnly((prev) => !prev);
                setSelectedCategory('الكل');
                setAdvancedFilters((prev) => ({ ...prev, cuisine: 'الكل', region: null }));
              }}
              className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors border inline-flex items-center gap-1.5 tabular-nums ${
                showSavedOnly
                  ? 'bg-ink text-white border-ink'
                  : 'bg-surface text-ink-secondary border-black/[0.08] hover:border-black/25 hover:text-ink'
              }`}
            >
              <Bookmark
                className="w-3.5 h-3.5"
                strokeWidth={1.9}
                fill={showSavedOnly ? 'currentColor' : 'none'}
              />
              <span>المحفوظات</span>
              {savedIds.length > 0 && <span className="opacity-85">({savedIds.length})</span>}
            </button>
          </div>

          {/* Row 2: Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 mb-6">
            {ALL_CATEGORIES.map((cat) => {
              const active = !showSavedOnly && selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setShowSavedOnly(false);
                    setSelectedCategory(cat);
                  }}
                  className={`px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-ink text-white'
                      : 'bg-subtle text-ink-secondary hover:text-ink'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Active Advanced Filter Summary Bar */}
          {activeFilterCount > 0 && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-6 text-xs text-ink-secondary">
              <span className="font-semibold text-ink">التصفية النشطة:</span>
              {advancedFilters.cuisine !== 'الكل' && (
                <button
                  type="button"
                  onClick={() =>
                    setAdvancedFilters((prev) => ({ ...prev, cuisine: 'الكل', region: null }))
                  }
                  className="inline-flex items-center gap-1 text-sumac hover:underline"
                >
                  المطبخ: {advancedFilters.cuisine}
                  <X className="w-3 h-3" strokeWidth={2.2} />
                </button>
              )}
              {advancedFilters.region && (
                <button
                  type="button"
                  onClick={() => setAdvancedFilters((prev) => ({ ...prev, region: null }))}
                  className="inline-flex items-center gap-1 text-sumac hover:underline"
                >
                  المدينة: {advancedFilters.region}
                  <X className="w-3 h-3" strokeWidth={2.2} />
                </button>
              )}
              {advancedFilters.difficulty && (
                <button
                  type="button"
                  onClick={() => setAdvancedFilters((prev) => ({ ...prev, difficulty: null }))}
                  className="inline-flex items-center gap-1 text-sumac hover:underline"
                >
                  الصعوبة: {advancedFilters.difficulty}
                  <X className="w-3 h-3" strokeWidth={2.2} />
                </button>
              )}
              {advancedFilters.mainIngredient && (
                <button
                  type="button"
                  onClick={() =>
                    setAdvancedFilters((prev) => ({ ...prev, mainIngredient: null }))
                  }
                  className="inline-flex items-center gap-1 text-sumac hover:underline"
                >
                  المكون: {advancedFilters.mainIngredient}
                  <X className="w-3 h-3" strokeWidth={2.2} />
                </button>
              )}
              {advancedFilters.isVegetarian && (
                <button
                  type="button"
                  onClick={() =>
                    setAdvancedFilters((prev) => ({ ...prev, isVegetarian: null }))
                  }
                  className="inline-flex items-center gap-1 text-olive hover:underline"
                >
                  نباتي فقط
                  <X className="w-3 h-3" strokeWidth={2.2} />
                </button>
              )}
              {advancedFilters.sortBy !== 'featured' && (
                <button
                  type="button"
                  onClick={() =>
                    setAdvancedFilters((prev) => ({ ...prev, sortBy: 'featured' }))
                  }
                  className="inline-flex items-center gap-1 text-ink hover:underline"
                >
                  ترتيب مخصص
                  <X className="w-3 h-3" strokeWidth={2.2} />
                </button>
              )}
              <button
                type="button"
                onClick={resetAllFilters}
                className="font-bold text-ink underline hover:text-sumac"
              >
                مسح الكل
              </button>
            </div>
          )}

          {/* Editorial Recipe Grid */}
          {visibleRecipes.length > 0 ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
                {visibleRecipes.map((recipe) => (
                  <RecipeCard
                    key={recipe.id}
                    recipe={recipe}
                    onClick={() => navigateToRecipe(recipe.id)}
                    isSaved={savedIds.includes(recipe.id)}
                    onToggleSave={handleToggleSaveFromCard}
                  />
                ))}
              </div>

              {remainingCount > 0 && (
                <div className="mt-10 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="h-12 px-8 rounded-lg border border-black/[0.14] bg-surface hover:border-sumac hover:text-sumac text-ink text-sm font-bold inline-flex items-center gap-2 transition-colors tabular-nums"
                  >
                    <span>
                      عرض المزيد من الوصفات (متبقي {remainingCount})
                    </span>
                    <ChevronDown className="w-4 h-4" strokeWidth={2} />
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="py-20 text-center bg-surface rounded-2xl border border-black/[0.08] px-6">
              <p className="font-amiri text-2xl font-bold text-ink mb-2">
                {showSavedOnly
                  ? 'لا توجد وصفات محفوظة حتى الآن'
                  : 'لم يتم العثور على وصفات مطابقة'}
              </p>
              <p className="text-sm text-ink-secondary mb-6 max-w-md mx-auto">
                {showSavedOnly
                  ? 'اضغط على رمز الحفظ في أي وصفة لإضافتها إلى قائمتك والعودة إليها لاحقاً.'
                  : 'جرّب البحث بكلمة أخرى أو قم بإعادة تعيين الفلاتر لإظهار جميع الأطباق.'}
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="h-10 px-5 rounded-lg bg-sumac text-white text-sm font-bold hover:bg-sumac-hover transition-colors"
              >
                عرض جميع الوصفات
              </button>
            </div>
          )}
        </section>
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-black/[0.08] bg-surface mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-ink-secondary">
          <div className="flex items-center gap-3">
            <span className="font-amiri font-bold text-2xl text-sumac">وجبة</span>
            <span className="text-ink-muted" aria-hidden="true">|</span>
            <span>المطبخ السوري · التركي · اللبناني · العراقي</span>
          </div>
          <p className="text-xs sm:text-sm text-ink-muted">
            تصميم وتطوير{' '}
            <a
              href="https://www.behance.net/aymenbakkour"
              target="_blank"
              rel="noopener noreferrer"
              className="text-ink font-semibold hover:text-sumac hover:underline transition-colors"
            >
              أيمن بكور
            </a>
          </p>
        </div>
      </footer>

      <FilterModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        filters={advancedFilters}
        setFilters={setAdvancedFilters}
        uniqueRegions={uniqueRegions}
        uniqueIngredients={uniqueIngredients}
        resultCount={filteredRecipes.length}
      />
    </div>
  );
};

export default App;
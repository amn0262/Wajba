import React from 'react';
import { Bookmark, Clock } from 'lucide-react';
import { Recipe } from '../types.ts';
import { formatDuration } from '../utils/arabic.ts';
import RecipeVisual from './RecipeVisual.tsx';

interface RecipeCardProps {
  recipe: Recipe;
  onClick: () => void;
  isSaved: boolean;
  onToggleSave: (e: React.MouseEvent, id: number) => void;
}

const RecipeCard: React.FC<RecipeCardProps> = ({
  recipe,
  onClick,
  isSaved,
  onToggleSave,
}) => {
  return (
    <article
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`عرض وصفة ${recipe.name}`}
      className="group bg-surface rounded-xl border border-black/[0.08] overflow-hidden cursor-pointer flex flex-col h-full transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_-14px_rgba(26,25,22,0.22)] focus-visible:outline-sumac animate-fade-in"
    >
      {/* Visual Frame (Uniform 4:3 Ratio) */}
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        <RecipeVisual
          recipe={recipe}
          className="w-full h-full"
          imageClassName="group-hover:scale-[1.03]"
        />

        {/* Single Functional Bookmark Affordance */}
        <button
          type="button"
          onClick={(e) => onToggleSave(e, recipe.id)}
          aria-label={isSaved ? `إزالة ${recipe.name} من المحفوظات` : `حفظ ${recipe.name} في المحفوظات`}
          aria-pressed={isSaved}
          className={`absolute top-3 left-3 w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 border ${
            isSaved
              ? 'bg-sumac text-white border-sumac shadow-sm'
              : 'bg-white/90 text-ink hover:bg-white border-black/10 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100'
          }`}
        >
          <Bookmark
            className="w-4 h-4"
            strokeWidth={1.8}
            fill={isSaved ? 'currentColor' : 'none'}
          />
        </button>
      </div>

      {/* Editorial Text Block — Zero Pill Enclosures */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col">
        <div className="flex items-center gap-1.5 text-xs text-ink-muted mb-2 truncate tabular-nums">
          <span className="font-semibold text-sumac shrink-0">{recipe.cuisine || 'سوري'}</span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0">{recipe.region}</span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0">{recipe.difficulty}</span>
          {recipe.isVegetarian && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-olive font-medium shrink-0">نباتي</span>
            </>
          )}
        </div>

        <h3 className="font-bold text-base sm:text-lg text-ink leading-snug mb-1.5 line-clamp-1 group-hover:text-sumac transition-colors duration-200">
          {recipe.name}
        </h3>

        <p className="font-amiri text-[15px] text-ink-secondary leading-relaxed line-clamp-2 mb-4">
          {recipe.intro}
        </p>

        <div className="mt-auto pt-3 border-t border-black/[0.06] flex items-center justify-between text-xs text-ink-muted tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 opacity-75" strokeWidth={1.75} />
            {formatDuration(recipe.time)}
          </span>
          <span>{recipe.category}</span>
        </div>
      </div>
    </article>
  );
};

export default RecipeCard;
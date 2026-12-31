import React, { useState } from 'react';
import {
  UtensilsCrossed,
  Salad,
  CakeSlice,
  Soup,
  Croissant,
  Coffee,
} from 'lucide-react';
import { Category, Recipe, RecipeCuisine } from '../types.ts';

interface RecipeVisualProps {
  recipe: Recipe;
  className?: string;
  imageClassName?: string;
  variant?: 'card' | 'hero';
}

const categoryIcons: Record<Category, React.FC<{ className?: string; strokeWidth?: number }>> = {
  'الكل': UtensilsCrossed,
  'وجبات رئيسية': UtensilsCrossed,
  'مقبلات': Salad,
  'حلويات': CakeSlice,
  'شوربات': Soup,
  'معجنات': Croissant,
  'مشروبات': Coffee,
};

const cuisineTone: Record<RecipeCuisine, string> = {
  'سوري': 'bg-[#efe9e4] text-[#6d2633]',
  'تركي': 'bg-[#eaecef] text-[#2f3d4e]',
  'لبناني': 'bg-[#e8ede8] text-[#2d4534]',
  'عراقي': 'bg-[#f0ebe2] text-[#5e4528]',
};

const RecipeVisual: React.FC<RecipeVisualProps> = ({
  recipe,
  className = '',
  imageClassName = '',
  variant = 'card',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const CategoryIcon = categoryIcons[recipe.category] || UtensilsCrossed;
  const cuisine: RecipeCuisine = recipe.cuisine || 'سوري';
  const tone = cuisineTone[cuisine];

  if (recipe.image && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-subtle ${className}`}>
        <img
          src={recipe.image}
          alt={`طبق ${recipe.name} — ${cuisine}`}
          referrerPolicy="no-referrer"
          loading={variant === 'hero' ? 'eager' : 'lazy'}
          onError={() => setImgFailed(true)}
          className={`w-full h-full object-cover transition-transform duration-500 ease-out ${imageClassName}`}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden damask-pattern flex flex-col items-center justify-center p-6 text-center select-none ${tone} ${className}`}
      role="img"
      aria-label={`طبق ${recipe.name} من المطبخ ال${cuisine}`}
    >
      <div className="w-11 h-11 rounded-full border border-black/15 bg-white/55 flex items-center justify-center mb-3">
        <CategoryIcon className="w-5 h-5" strokeWidth={1.6} />
      </div>
      <span className="text-[11px] font-semibold opacity-80 mb-1 tracking-normal">
        {cuisine} · {recipe.region}
      </span>
      <span
        className={`font-amiri font-bold leading-snug text-balance max-w-[14ch] ${
          variant === 'hero' ? 'text-3xl md:text-4xl' : 'text-xl'
        }`}
      >
        {recipe.name}
      </span>
      <span className="mt-2.5 w-8 h-px bg-black/20" aria-hidden="true" />
    </div>
  );
};

export default RecipeVisual;

export type Cuisine = 'الكل' | 'سوري' | 'تركي' | 'لبناني' | 'عراقي';
export type RecipeCuisine = Exclude<Cuisine, 'الكل'>;

export type Category =
  | 'الكل'
  | 'وجبات رئيسية'
  | 'مقبلات'
  | 'حلويات'
  | 'شوربات'
  | 'معجنات'
  | 'مشروبات';

export type Difficulty = 'سهل' | 'متوسط' | 'صعب';

export type SortOption = 'featured' | 'fastest' | 'easiest' | 'alphabetical';

export interface RecipeSection {
  title: string;
  subtitle?: string;
  items: string[];
}

export interface RecipeTimerPreset {
  label: string;
  minutes: number;
}

export interface Recipe {
  id: number;
  name: string;
  icon: string;
  servings: number;
  cuisine?: RecipeCuisine;
  category: Category;
  region: string;
  time: number; // in minutes
  isVegetarian: boolean;
  difficulty: Difficulty;
  mainIngredient: string;
  intro: string;
  ingredients: string[];
  steps: string[];
  image?: string;
  featured?: boolean;
  prepTemp?: string;
  marinadeNote?: string;
  ingredientSections?: RecipeSection[];
  servingSections?: RecipeSection[];
  timerPresets?: RecipeTimerPreset[];
}

export interface FilterState {
  cuisine: Cuisine;
  region: string | null;
  difficulty: Difficulty | null;
  mainIngredient: string | null;
  isVegetarian: boolean | null;
  sortBy: SortOption;
}
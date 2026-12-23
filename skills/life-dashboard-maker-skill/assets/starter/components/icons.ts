import {
  BookOpen, CalendarDays, Car, Dumbbell, GraduationCap, Heart, House, Images, Landmark, Leaf, Link2,
  ListChecks, Music, Newspaper, PawPrint, Plane, School, ShoppingBag, Star, UtensilsCrossed, type LucideIcon,
} from "lucide-react";

// Names to use in dashboard.config.ts. More at lucide.dev/icons: import the
// icon above and give it a name here.
export const ICONS = {
  book: BookOpen, calendar: CalendarDays, car: Car, fitness: Dumbbell, learning: GraduationCap, heart: Heart,
  home: House, photos: Images, money: Landmark, garden: Leaf, links: Link2, list: ListChecks, music: Music,
  news: Newspaper, pet: PawPrint, travel: Plane, school: School, shopping: ShoppingBag, star: Star,
  food: UtensilsCrossed,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

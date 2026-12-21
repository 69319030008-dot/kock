import {
  Award,
  Briefcase,
  Car,
  Film,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  PiggyBank,
  PlusCircle,
  Receipt,
  ShoppingBag,
  Store,
  TrendingUp,
  Utensils,
  Zap,
} from 'lucide-react';

const ICON_MAP = {
  Briefcase,
  Laptop,
  TrendingUp,
  Award,
  Store,
  PlusCircle,
  Utensils,
  Home,
  Car,
  ShoppingBag,
  Zap,
  HeartPulse,
  Film,
  GraduationCap,
  PiggyBank,
  Receipt,
};

interface CategoryIconProps {
  name: string;
  className?: string;
}

export function CategoryIcon({ name, className = 'w-4 h-4' }: CategoryIconProps) {
  const IconComponent = ICON_MAP[name as keyof typeof ICON_MAP] ?? Receipt;
  return <IconComponent className={className} aria-hidden="true" />;
}

import * as React from 'react';
import type { PartCategoryName } from '@sparesell/shared';
import {
  BatteryCharging,
  Cog,
  Disc,
  Filter,
  Gauge,
  Lightbulb,
  Sparkles,
  CircleDot,
} from 'lucide-react';

export interface CategoryIconProps {
  category: PartCategoryName | string;
  className?: string;
}

export function CategoryIcon({ category, className = 'w-7 h-7' }: CategoryIconProps) {
  switch (category) {
    case 'Engine Parts':
      return <Cog className={className} aria-hidden="true" />;
    case 'Brake Parts':
      return <Disc className={className} aria-hidden="true" />;
    case 'Filters':
      return <Filter className={className} aria-hidden="true" />;
    case 'Battery':
      return <BatteryCharging className={className} aria-hidden="true" />;
    case 'Suspension':
      return <Gauge className={className} aria-hidden="true" />;
    case 'Lighting':
      return <Lightbulb className={className} aria-hidden="true" />;
    case 'Tyres & Rims':
      return <CircleDot className={className} aria-hidden="true" />;
    case 'Accessories':
    default:
      return <Sparkles className={className} aria-hidden="true" />;
  }
}

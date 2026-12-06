import {
  Car,
  CircleEllipsis,
  Clapperboard,
  Dumbbell,
  Fuel,
  Gift,
  GraduationCap,
  HeartPulse,
  House,
  PawPrint,
  Plane,
  Receipt,
  ShoppingBag,
  ShoppingBasket,
  Smartphone,
  Utensils,
  type LucideIcon,
} from 'lucide-react'

import { cn } from '@/lib/utils'

// Fixed lists from database.md → "Business rules".
export const CATEGORY_COLORS = {
  orange: '#f97316',
  green: '#22c55e',
  blue: '#3b82f6',
  pink: '#ec4899',
  yellow: '#eab308',
  violet: '#8b5cf6',
  red: '#ef4444',
  cyan: '#06b6d4',
  teal: '#14b8a6',
  slate: '#64748b',
} as const
export type CategoryColor = keyof typeof CATEGORY_COLORS
export const CATEGORY_COLOR_KEYS = Object.keys(CATEGORY_COLORS) as [CategoryColor, ...CategoryColor[]]

export const CATEGORY_ICONS = {
  utensils: Utensils,
  'shopping-basket': ShoppingBasket,
  car: Car,
  'shopping-bag': ShoppingBag,
  receipt: Receipt,
  house: House,
  'heart-pulse': HeartPulse,
  clapperboard: Clapperboard,
  'circle-ellipsis': CircleEllipsis,
  plane: Plane,
  'graduation-cap': GraduationCap,
  gift: Gift,
  fuel: Fuel,
  smartphone: Smartphone,
  'paw-print': PawPrint,
  dumbbell: Dumbbell,
} as const satisfies Record<string, LucideIcon>
export type CategoryIcon = keyof typeof CATEGORY_ICONS
export const CATEGORY_ICON_KEYS = Object.keys(CATEGORY_ICONS) as [CategoryIcon, ...CategoryIcon[]]

export const PAYMENT_METHODS = {
  CASH: 'Cash',
  UPI: 'UPI',
  CARD: 'Card',
  OTHER: 'Other',
} as const
export type PaymentMethod = keyof typeof PAYMENT_METHODS
export const PAYMENT_METHOD_KEYS = Object.keys(PAYMENT_METHODS) as [PaymentMethod, ...PaymentMethod[]]

export type Category = {
  id: string
  name: string
  color: CategoryColor
  icon: CategoryIcon
  isFallback: boolean
}

/** Round tinted tile with the category's icon. */
export function CategoryAvatar({
  category,
  className,
}: {
  category: Pick<Category, 'color' | 'icon'>
  className?: string
}) {
  const Icon = CATEGORY_ICONS[category.icon]
  const hex = CATEGORY_COLORS[category.color]
  return (
    <span
      className={cn('inline-flex size-8 shrink-0 items-center justify-center rounded-full', className)}
      style={{ backgroundColor: `${hex}26`, color: hex }}
      aria-hidden
    >
      <Icon className="size-4" />
    </span>
  )
}

/** Small pill: coloured dot + name. */
export function CategoryBadge({ category, className }: { category: Category; className?: string }) {
  const Icon = CATEGORY_ICONS[category.icon]
  const hex = CATEGORY_COLORS[category.color]
  return (
    <span
      className={cn(
        'inline-flex max-w-full items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        className,
      )}
      style={{ borderColor: `${hex}55`, backgroundColor: `${hex}14` }}
    >
      <Icon className="size-3 shrink-0" style={{ color: hex }} aria-hidden />
      <span className="truncate">{category.name}</span>
    </span>
  )
}

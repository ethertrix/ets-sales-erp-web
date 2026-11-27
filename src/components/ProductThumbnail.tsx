'use client';

import {
  BedDouble,
  Bug,
  Building2,
  Car,
  Droplets,
  Dumbbell,
  Factory,
  GraduationCap,
  HardHat,
  Home,
  Layers,
  Megaphone,
  School,
  ShieldCheck,
  Shirt,
  Sparkles,
  Stethoscope,
  UserCheck,
  UtensilsCrossed,
  Warehouse,
  Wrench,
} from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  GraduationCap,
  Sparkles,
  HardHat,
  BedDouble,
  Building2,
  Droplets,
  Wrench,
  UtensilsCrossed,
  Stethoscope,
  Home,
  Shirt,
  Warehouse,
  Car,
  Dumbbell,
  School,
  UserCheck,
  Bug,
  Factory,
  ShieldCheck,
  Megaphone,
};

const GRADIENTS = [
  'from-indigo-600 to-violet-700',
  'from-emerald-600 to-teal-700',
  'from-sky-600 to-blue-700',
  'from-amber-600 to-orange-700',
  'from-rose-600 to-pink-700',
  'from-slate-800 to-indigo-900',
];

export function ProductThumbnail({
  code,
  name,
  iconName,
  thumbnailUrl,
  parentCategory,
}: {
  code: string;
  name: string;
  iconName?: string;
  thumbnailUrl?: string | null;
  parentCategory?: string;
}) {
  if (thumbnailUrl) {
    return (
      <div className="relative h-32 w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={thumbnailUrl} alt={name} className="w-full h-full object-cover" />
        <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-900/80 text-white text-[10px] font-bold">
          {code}
        </span>
      </div>
    );
  }

  const Icon = (iconName && ICON_MAP[iconName]) || Layers;
  const num = Number(code.replace(/\D/g, '')) || 1;
  const grad = GRADIENTS[num % GRADIENTS.length];

  return (
    <div
      className={`relative h-28 w-full rounded-xl bg-gradient-to-br ${grad} p-4 flex items-center justify-between text-white overflow-hidden`}
    >
      <div className="z-10">
        <span className="px-2 py-0.5 rounded bg-white/20 text-[10px] font-bold tracking-wider uppercase">
          {code} {parentCategory ? `• ${parentCategory}` : ''}
        </span>
        <div className="text-sm font-bold mt-2 line-clamp-1">{name}</div>
      </div>
      <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center shrink-0 z-10">
        <Icon className="w-6 h-6 text-white" />
      </div>
      <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-white/10" />
    </div>
  );
}

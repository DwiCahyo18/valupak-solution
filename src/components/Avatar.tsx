'use client';

import React from 'react';
import { cn, getInitials } from '@/lib/utils';

const AVATAR_PALETTE = [
  'bg-emerald-600 text-white',
  'bg-teal-600 text-white',
  'bg-slate-800 text-white',
  'bg-sky-700 text-white',
  'bg-indigo-600 text-white',
  'bg-cyan-700 text-white',
];

function hashName(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) {
    h = (h * 31 + name.charCodeAt(i)) % 997;
  }
  return Math.abs(h);
}

interface AvatarProps {
  name: string;
  src?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

export function Avatar({ name, src, size = 'sm', className }: AvatarProps) {
  const sizeClass = {
    xs: 'h-6 w-6 text-[10px]',
    sm: 'h-7 w-7 text-xs',
    md: 'h-9 w-9 text-xs',
    lg: 'h-11 w-11 text-sm',
  }[size];

  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name}
        className={cn(
          'rounded-full object-cover ring-1 ring-slate-200 shrink-0',
          sizeClass,
          className
        )}
      />
    );
  }

  const colorClass = AVATAR_PALETTE[hashName(name || 'VP') % AVATAR_PALETTE.length];

  return (
    <span
      title={name}
      className={cn(
        'inline-flex items-center justify-center rounded-full font-semibold tracking-tight shrink-0 select-none',
        sizeClass,
        colorClass,
        className
      )}
    >
      {getInitials(name)}
    </span>
  );
}

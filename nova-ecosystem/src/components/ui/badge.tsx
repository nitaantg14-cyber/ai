import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

export const badgeVariants = cva(
  'inline-flex w-fit items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold leading-none',
  {
    variants: {
      variant: {
        neutral: 'border-[var(--line)] text-[var(--muted)]',
        success: 'border-[var(--green)]/20 bg-[var(--green-soft)] text-[var(--green)]',
        warning: 'border-[var(--amber)]/20 bg-[var(--amber-soft)] text-[var(--amber)]',
        danger: 'border-[var(--red)]/20 bg-[var(--red-soft)] text-[var(--red)]',
        purple: 'border-[var(--purple)]/20 bg-[var(--purple-soft)] text-[var(--purple)]',
        cyan: 'border-[var(--cyan)]/20 bg-[var(--cyan-soft)] text-[var(--cyan)]',
      },
    },
    defaultVariants: { variant: 'neutral' },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--purple)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)] disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-[var(--purple)] text-white shadow-[0_8px_24px_rgba(118,80,223,.25)] hover:-translate-y-0.5 hover:bg-[var(--purple-deep)]',
        secondary: 'border border-[var(--line-strong)] bg-[var(--panel-soft)] text-[var(--text-soft)] hover:border-[var(--purple)] hover:bg-[var(--panel-raised)]',
        outline: 'border border-[var(--line)] bg-transparent text-[var(--text-soft)] hover:bg-[var(--panel-soft)] hover:text-[var(--text)]',
        ghost: 'text-[var(--muted)] hover:bg-[var(--panel-soft)] hover:text-[var(--text)]',
        destructive: 'border border-[var(--line)] bg-[var(--red-soft)] text-[var(--red)] hover:bg-[var(--red-soft)] hover:brightness-110',
        link: 'text-[var(--purple)] underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 rounded-lg px-3 text-xs',
        lg: 'h-11 rounded-xl px-6',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = 'Button';

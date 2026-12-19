import { forwardRef } from 'react';
import { LoaderCircle } from 'lucide-react';
import { cn } from '@/lib/cn';

const VARIANTS = {
  primary: 'bg-fill text-white hover:brightness-110',
  outline: 'border border-line bg-paper text-foreground hover:border-accent',
  ghost: 'text-muted hover:text-foreground',
};

/** Shared with links that should look like buttons */
export function buttonStyles(variant: keyof typeof VARIANTS = 'primary', className?: string): string {
  return cn(
    'inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full px-6 text-base font-semibold',
    'transition-[transform,filter,border-color,color] duration-150 active:scale-[0.97]',
    'disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',
    VARIANTS[variant],
    className
  );
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof VARIANTS;
  isLoading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, isLoading, disabled, children, type = 'button', ...props }, ref) => (
    <button ref={ref} type={type} disabled={disabled || isLoading} className={buttonStyles(variant, className)} {...props}>
      {isLoading && <LoaderCircle className="size-5 animate-spin" aria-hidden />}
      {children}
    </button>
  )
);
Button.displayName = 'Button';

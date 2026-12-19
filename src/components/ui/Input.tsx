import { forwardRef } from 'react';
import { cn } from '@/lib/cn';

/** Text stays at 16px: anything smaller makes iPhones zoom in on focus. */
export const fieldStyles =
  'w-full min-h-12 rounded-xl border border-line bg-paper px-4 py-3 text-base text-foreground placeholder:text-muted focus:border-accent focus:outline-2 focus:outline-accent';

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => <input ref={ref} className={cn(fieldStyles, className)} {...props} />
);
Input.displayName = 'Input';

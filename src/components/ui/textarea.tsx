import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={cn(
        'border-border-strong bg-surface-soft text-foreground min-h-24 w-full resize-y rounded-lg border px-3 py-2 text-sm outline-none',
        'placeholder:text-subtle focus:border-cyan focus:ring-cyan/20 focus:ring-2',
        'disabled:cursor-not-allowed disabled:opacity-60',
        className,
      )}
      {...props}
    />
  );
});

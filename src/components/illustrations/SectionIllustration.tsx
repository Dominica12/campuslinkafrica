import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Decorative section banner: short text left, small illustration right. Hidden from screen readers. */
export default function SectionIllustration({ text, children, className }: { text?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('mx-4 mt-3 flex items-center gap-3 overflow-hidden rounded-xl border border-border bg-gradient-to-r from-header/10 to-secondary/10 px-4 py-2', className)}>
      {text && <p className="flex-1 text-xs leading-snug text-muted-foreground sm:text-sm">{text}</p>}
      <div aria-hidden="true" className="ml-auto h-20 w-32 shrink-0 sm:h-28 sm:w-44 [&>svg]:h-full [&>svg]:w-full">{children}</div>
    </div>
  );
}

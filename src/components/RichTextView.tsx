import { useEffect, useMemo, useRef } from 'react';
import { cn } from '@/lib/utils';
import { hydrateImages, isHtml, renderLatex, sanitizeRich } from '@/lib/richText';

/** Safe display of stored question/reference rich text (also handles legacy plain text). */
export function RichTextView({ value, className }: { value: string | null | undefined; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const v = value ?? '';
  const html = useMemo(() => (isHtml(v) ? sanitizeRich(v) : null), [v]);

  useEffect(() => {
    const el = ref.current;
    if (!el || html === null) return;
    el.querySelectorAll<HTMLElement>('[data-math]').forEach((m) => renderLatex(m.dataset.math ?? '', m));
    void hydrateImages(el);
  }, [html]);

  if (html === null) return <div className={cn('whitespace-pre-wrap', className)}>{v}</div>;
  return <div ref={ref} className={cn('rich-content', className)} dangerouslySetInnerHTML={{ __html: html }} />;
}

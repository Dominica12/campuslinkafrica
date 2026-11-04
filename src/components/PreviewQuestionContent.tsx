import { useEffect, useMemo, useRef } from 'react';
import { RichTextView } from '@/components/RichTextView';
import { OPTION_KEYS } from '@/lib/questionCollections';
import type { PreviewData, PreviewQuestion } from '@/lib/jambPreview';

export function PreviewRich({ value, images }: { value: string | null | undefined; images: Record<string, string> }) {
  const ref = useRef<HTMLDivElement>(null);
  const resolved = useMemo(() => (value ?? '').replace(/<img\b[^>]*>/gi, tag => {
    const path = tag.match(/data-path=["']([^"']+)["']/)?.[1];
    if (!path || !images[path]) return tag;
    const safeUrl = images[path].replaceAll('&', '&amp;').replaceAll('"', '&quot;');
    return tag.replace(/\s(?:data-path|src)=["'][^"']*["']/gi, '') .replace(/\s*\/?>(?:$)/, ` src="${safeUrl}">`);
  }), [value, images]);
  useEffect(() => { ref.current?.querySelectorAll('img').forEach(img => img.setAttribute('loading', 'eager')); }, [resolved]);
  return <div ref={ref}><RichTextView value={resolved} /></div>;
}
export function PreviewReference({ question, data }: { question: PreviewQuestion; data: PreviewData }) {
  const reference = data.references.find(r => r.id === question.reference_id && r.collection_id === question.collection_id);
  if (!reference) return null;
  const src = reference.image_path ? data.images[reference.image_path] : undefined;
  return <div className="preview-reference mb-4 border-l-2 border-primary pl-3">
    <h3 className="mb-2 font-semibold">{reference.title}</h3>
    <PreviewRich value={reference.content} images={data.images} />
    {src && <img src={src} alt={reference.title} className="mt-2 max-h-80 max-w-full object-contain" />}
    {reference.image_path && !src && <p className="text-destructive">Reference image unavailable</p>}
  </div>;
}
export function PreviewOptions({ question, images }: { question: PreviewQuestion; images: Record<string, string> }) {
  return <div className="mt-3 space-y-2">{OPTION_KEYS.map(key => {
    const value = question[`option_${key.toLowerCase()}` as 'option_a'];
    return value ? <div key={key} className="flex items-start gap-3"><span className="w-5 shrink-0 font-semibold">{key}.</span><div className="min-w-0 flex-1"><PreviewRich value={value} images={images} /></div></div> : null;
  })}</div>;
}
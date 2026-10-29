import DOMPurify from 'dompurify';
import katex from 'katex';
import { supabase } from '@/integrations/supabase/client';

export const RICH_IMAGE_BUCKET = 'question-images';

/** Legacy plain-text values (no tags) are shown/edited as escaped paragraphs. */
export const isHtml = (v: string) => /<[a-z][\s\S]*>/i.test(v);

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const toEditorHtml = (v: string | null | undefined) => {
  const s = v ?? '';
  if (!s) return '';
  if (isHtml(s)) return s;
  return s.split(/\n/).map((l) => `<p>${escape(l)}</p>`).join('');
};

/** Strip scripts, event handlers, iframes etc.; keep formatting, tables, math and image paths. */
export const sanitizeRich = (html: string) =>
  DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'sub', 'sup', 'span', 'h1', 'h2', 'h3', 'ul', 'ol', 'li',
      'blockquote', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'colgroup', 'col', 'img', 'code', 'pre', 'hr', 'a'],
    ALLOWED_ATTR: ['style', 'data-math', 'data-path', 'src', 'alt', 'colspan', 'rowspan', 'colwidth', 'href', 'target', 'rel', 'class'],
    ALLOWED_URI_REGEXP: /^(?:https?:|mailto:)/i,
  });

/** True when the rich value has no visible text, math or image. */
export const isRichEmpty = (v: string | null | undefined) => {
  const s = v ?? '';
  if (/<img|data-math/i.test(s)) return false;
  return s.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim().length === 0;
};

/** Value to store: sanitized HTML, or '' when empty. */
export const normalizeRich = (v: string) => (isRichEmpty(v) ? '' : sanitizeRich(v));

export const renderLatex = (latex: string, el: HTMLElement) => {
  try { katex.render(latex, el, { throwOnError: false, displayMode: false }); }
  catch { el.textContent = latex; }
};

/** Resolve private image paths to short-lived signed URLs inside a container. */
export const hydrateImages = async (root: HTMLElement) => {
  const imgs = Array.from(root.querySelectorAll<HTMLImageElement>('img[data-path]'));
  const paths = [...new Set(imgs.map((i) => i.dataset.path!).filter(Boolean))];
  if (!paths.length) return;
  const { data } = await supabase.storage.from(RICH_IMAGE_BUCKET).createSignedUrls(paths, 3600);
  const map = Object.fromEntries((data ?? []).filter((d) => d.signedUrl).map((d) => [d.path, d.signedUrl]));
  imgs.forEach((i) => { const u = map[i.dataset.path!]; if (u) i.src = u; });
};

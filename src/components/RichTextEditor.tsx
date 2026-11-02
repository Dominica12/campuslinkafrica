import { useEffect, useRef, useState } from 'react';
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import { Node, mergeAttributes } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import TextAlign from '@tiptap/extension-text-align';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import { TableKit } from '@tiptap/extension-table';
import Image from '@tiptap/extension-image';
import { TextStyle, FontSize } from '@tiptap/extension-text-style';
import {
  AlignCenter, AlignJustify, AlignLeft, AlignRight, Bold, ImagePlus, Italic, List, ListOrdered, Omega, Redo2,
  RemoveFormatting, Sigma, Strikethrough, Subscript as SubIcon, Superscript as SupIcon, Table2, Underline, Undo2,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { hydrateImages, RICH_IMAGE_BUCKET, renderLatex, toEditorHtml } from '@/lib/richText';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';

/** Inline equation stored as <span data-math="LaTeX"> and rendered with KaTeX. */
const MathInline = Node.create({
  name: 'mathInline', group: 'inline', inline: true, atom: true, selectable: true,
  addAttributes() { return { latex: { default: '', parseHTML: (el) => el.getAttribute('data-math') ?? '', renderHTML: (a) => ({ 'data-math': a.latex }) } }; },
  parseHTML() { return [{ tag: 'span[data-math]' }]; },
  renderHTML({ HTMLAttributes, node }) { return ['span', mergeAttributes(HTMLAttributes), node.attrs.latex]; },
  addNodeView() {
    return ({ node, getPos, editor }) => {
      const dom = document.createElement('span');
      dom.className = 'math-node'; dom.title = 'Double-click to edit equation';
      renderLatex(node.attrs.latex, dom);
      dom.addEventListener('dblclick', () => {
        const pos = typeof getPos === 'function' ? getPos() : undefined;
        if (pos !== undefined) editor.commands.setNodeSelection(pos);
        dom.dispatchEvent(new CustomEvent('math-edit', { bubbles: true, detail: node.attrs.latex }));
      });
      return { dom };
    };
  },
});

const PrivateImage = Image.extend({
  addAttributes() {
    return { ...this.parent?.(), 'data-path': { default: null, parseHTML: (el) => el.getAttribute('data-path'), renderHTML: (a) => (a['data-path'] ? { 'data-path': a['data-path'] } : {}) } };
  },
});

const SYMBOLS = ['×', '÷', '±', '∓', '=', '≠', '≈', '≡', '<', '>', '≤', '≥', '∞', '√', '∛', '∑', '∏', '∫', '∂', '∆', '∇', '°', '′', '∠', '⊥', '∥', '∈', '∉', '⊂', '⊆', '∪', '∩', '∅', '→', '⇒', '⇔', '∴', '∵', '·',
  'α', 'β', 'γ', 'δ', 'ε', 'θ', 'λ', 'μ', 'π', 'ρ', 'σ', 'τ', 'φ', 'ω', 'Γ', 'Δ', 'Θ', 'Λ', 'Π', 'Σ', 'Φ', 'Ω', '½', '¼', '¾', '²', '³', '€', '£', '₦', '©', '§', '¶'];

const TEMPLATES: [string, string][] = [
  ['Fraction', '\\frac{a}{b}'], ['Square root', '\\sqrt{x}'], ['nth root', '\\sqrt[n]{x}'], ['Power', 'x^{2}'], ['Subscript', 'x_{1}'],
  ['Sum', '\\sum_{i=1}^{n} x_i'], ['Integral', '\\int_{a}^{b} f(x)\\,dx'], ['Absolute', '\\left| x \\right|'], ['Brackets', '\\left( x \\right)'],
  ['Limit', '\\lim_{x \\to 0}'], ['Plus/minus', '\\pm'], ['Times', '\\times'], ['Divide', '\\div'], ['≤', '\\leq'], ['≥', '\\geq'], ['≠', '\\neq'],
  ['π', '\\pi'], ['θ', '\\theta'], ['α', '\\alpha'], ['β', '\\beta'], ['Quadratic', 'x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}'], ['Matrix', '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}'],
];

function Tb({ title, active, onClick, children, disabled }: { title: string; active?: boolean; onClick: () => void; children: React.ReactNode; disabled?: boolean }) {
  return (
    <Button type="button" size="icon" variant={active ? 'secondary' : 'ghost'} className="h-8 w-8" title={title} aria-label={title}
      aria-pressed={active} disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={onClick}>{children}</Button>
  );
}
const Sep = () => <span className="mx-1 h-6 w-px shrink-0 bg-border" aria-hidden />;

function EquationDialog({ open, initial, onClose, onInsert }: { open: boolean; initial: string; onClose: () => void; onInsert: (l: string) => void }) {
  const [latex, setLatex] = useState(initial);
  const prev = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open) setLatex(initial); }, [open, initial]);
  useEffect(() => { if (prev.current) renderLatex(latex || '\\text{Preview}', prev.current); }, [latex, open]);
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Equation</DialogTitle></DialogHeader>
        <div className="flex flex-wrap gap-1">
          {TEMPLATES.map(([n, t]) => <Button key={n} type="button" size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => setLatex((c) => (c ? `${c} ${t}` : t))}>{n}</Button>)}
        </div>
        <Textarea aria-label="Equation (LaTeX)" rows={3} className="font-mono text-sm" value={latex} onChange={(e) => setLatex(e.target.value)} placeholder="e.g. \frac{1}{2}mv^2" />
        <div className="min-h-12 overflow-x-auto rounded-md border border-border bg-background p-3 text-lg text-foreground" ref={prev} />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="button" disabled={!latex.trim()} onClick={() => onInsert(latex.trim())}>Insert equation</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Toolbar({ editor, imageFolder }: { editor: Editor; imageFolder?: string }) {
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [eqOpen, setEqOpen] = useState(false);
  const [eqInit, setEqInit] = useState('');
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive('bold'), italic: e.isActive('italic'), underline: e.isActive('underline'), strike: e.isActive('strike'),
      sub: e.isActive('subscript'), sup: e.isActive('superscript'), bullet: e.isActive('bulletList'), ordered: e.isActive('orderedList'),
      left: e.isActive({ textAlign: 'left' }), center: e.isActive({ textAlign: 'center' }), right: e.isActive({ textAlign: 'right' }), justify: e.isActive({ textAlign: 'justify' }),
      block: e.isActive('heading', { level: 2 }) ? 'h2' : e.isActive('heading', { level: 3 }) ? 'h3' : 'p',
      size: (e.getAttributes('textStyle').fontSize as string) || '', table: e.isActive('table'),
      canUndo: e.can().undo(), canRedo: e.can().redo(),
    }),
  });

  useEffect(() => {
    const root = editor.view.dom;
    const h = (e: Event) => { setEqInit(String((e as CustomEvent).detail ?? '')); setEqOpen(true); };
    root.addEventListener('math-edit', h);
    return () => root.removeEventListener('math-edit', h);
  }, [editor]);

  const c = () => editor.chain().focus();
  const upload = async (f?: File) => {
    if (!f) return;
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(f.type)) return toast({ title: 'Use a PNG, JPG, WEBP or GIF image', variant: 'destructive' });
    if (f.size > 5 * 1024 * 1024) return toast({ title: 'Image must be 5MB or smaller', variant: 'destructive' });
    const path = `${imageFolder ?? 'inline'}/inline/${crypto.randomUUID()}.${f.name.split('.').pop()?.toLowerCase() || 'png'}`;
    const up = await supabase.storage.from(RICH_IMAGE_BUCKET).upload(path, f, { contentType: f.type });
    if (up.error) return toast({ title: 'Image upload failed', variant: 'destructive' });
    const { data } = await supabase.storage.from(RICH_IMAGE_BUCKET).createSignedUrl(path, 3600);
    c().setImage({ src: data?.signedUrl ?? '', alt: f.name, 'data-path': path } as never).run();
  };
  const insertMath = (latex: string) => {
    const sel = editor.state.selection as { node?: { type: { name: string } } };
    if (sel.node?.type.name === 'mathInline') c().updateAttributes('mathInline', { latex }).run();
    else c().insertContent({ type: 'mathInline', attrs: { latex } }).insertContent(' ').run();
    setEqOpen(false);
  };
  const selCls = 'h-8 rounded-md border border-input bg-background px-1 text-xs text-foreground';

  return (
    <div className="flex flex-wrap items-center gap-0.5 border-b border-border bg-muted/40 p-1" role="toolbar" aria-label="Formatting">
      <Tb title="Undo (Ctrl+Z)" disabled={!s.canUndo} onClick={() => c().undo().run()}><Undo2 className="h-4 w-4" /></Tb>
      <Tb title="Redo (Ctrl+Y)" disabled={!s.canRedo} onClick={() => c().redo().run()}><Redo2 className="h-4 w-4" /></Tb>
      <Sep />
      <select aria-label="Style" title="Paragraph style" className={selCls} value={s.block} onChange={(e) => {
        const v = e.target.value; if (v === 'p') c().setParagraph().run(); else c().setHeading({ level: v === 'h2' ? 2 : 3 }).run();
      }}><option value="p">Normal</option><option value="h2">Heading 1</option><option value="h3">Heading 2</option></select>
      <select aria-label="Font size" title="Font size" className={selCls} value={s.size} onChange={(e) => {
        const v = e.target.value; if (v) c().setFontSize(v).run(); else c().unsetFontSize().run();
      }}><option value="">Size</option>{['12px', '14px', '16px', '18px', '20px', '24px', '28px'].map((z) => <option key={z} value={z}>{parseInt(z)}</option>)}</select>
      <Sep />
      <Tb title="Bold (Ctrl+B)" active={s.bold} onClick={() => c().toggleBold().run()}><Bold className="h-4 w-4" /></Tb>
      <Tb title="Italic (Ctrl+I)" active={s.italic} onClick={() => c().toggleItalic().run()}><Italic className="h-4 w-4" /></Tb>
      <Tb title="Underline (Ctrl+U)" active={s.underline} onClick={() => c().toggleUnderline().run()}><Underline className="h-4 w-4" /></Tb>
      <Tb title="Strikethrough" active={s.strike} onClick={() => c().toggleStrike().run()}><Strikethrough className="h-4 w-4" /></Tb>
      <Tb title="Subscript (Ctrl+,)" active={s.sub} onClick={() => c().toggleSubscript().run()}><SubIcon className="h-4 w-4" /></Tb>
      <Tb title="Superscript (Ctrl+.)" active={s.sup} onClick={() => c().toggleSuperscript().run()}><SupIcon className="h-4 w-4" /></Tb>
      <Tb title="Clear formatting" onClick={() => c().unsetAllMarks().clearNodes().run()}><RemoveFormatting className="h-4 w-4" /></Tb>
      <Sep />
      <Tb title="Align left" active={s.left} onClick={() => c().setTextAlign('left').run()}><AlignLeft className="h-4 w-4" /></Tb>
      <Tb title="Center" active={s.center} onClick={() => c().setTextAlign('center').run()}><AlignCenter className="h-4 w-4" /></Tb>
      <Tb title="Align right" active={s.right} onClick={() => c().setTextAlign('right').run()}><AlignRight className="h-4 w-4" /></Tb>
      <Tb title="Justify" active={s.justify} onClick={() => c().setTextAlign('justify').run()}><AlignJustify className="h-4 w-4" /></Tb>
      <Tb title="Bulleted list" active={s.bullet} onClick={() => c().toggleBulletList().run()}><List className="h-4 w-4" /></Tb>
      <Tb title="Numbered list" active={s.ordered} onClick={() => c().toggleOrderedList().run()}><ListOrdered className="h-4 w-4" /></Tb>
      <Sep />
      <Popover>
        <PopoverTrigger asChild><Button type="button" size="icon" variant="ghost" className="h-8 w-8" title="Symbols & special characters" aria-label="Symbols"><Omega className="h-4 w-4" /></Button></PopoverTrigger>
        <PopoverContent className="w-72 p-2">
          <div className="grid grid-cols-8 gap-1">
            {SYMBOLS.map((ch) => <button key={ch} type="button" className="h-8 rounded text-base text-foreground hover:bg-muted" title={ch} onMouseDown={(e) => e.preventDefault()} onClick={() => c().insertContent(ch).run()}>{ch}</button>)}
          </div>
        </PopoverContent>
      </Popover>
      <Tb title="Insert equation" onClick={() => { setEqInit(''); setEqOpen(true); }}><Sigma className="h-4 w-4" /></Tb>
      <Popover>
        <PopoverTrigger asChild><Button type="button" size="icon" variant={s.table ? 'secondary' : 'ghost'} className="h-8 w-8" title="Table" aria-label="Table"><Table2 className="h-4 w-4" /></Button></PopoverTrigger>
        <PopoverContent className="w-48 p-1 text-sm">
          {([['Insert 3×3 table', () => c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()], ['Add row', () => c().addRowAfter().run()], ['Add column', () => c().addColumnAfter().run()],
            ['Delete row', () => c().deleteRow().run()], ['Delete column', () => c().deleteColumn().run()], ['Delete table', () => c().deleteTable().run()]] as [string, () => void][])
            .map(([l, f], i) => <button key={l} type="button" disabled={i > 0 && !s.table} className="block w-full rounded px-2 py-1.5 text-left text-foreground hover:bg-muted disabled:opacity-40" onClick={f}>{l}</button>)}
        </PopoverContent>
      </Popover>
      <Tb title="Insert image or diagram" onClick={() => fileRef.current?.click()}><ImagePlus className="h-4 w-4" /></Tb>
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ''; }} />
      <EquationDialog open={eqOpen} initial={eqInit} onClose={() => setEqOpen(false)} onInsert={insertMath} />
    </div>
  );
}

/** Word-style rich text editor; value is HTML (legacy plain text is converted on load). */
export function RichTextEditor({ id, value, onChange, minHeight = 120, imageFolder, ariaLabel, showToolbar = true, compactOption = false, onFocus }: {
  id?: string; value: string; onChange: (html: string) => void; minHeight?: number; imageFolder?: string; ariaLabel?: string;
  showToolbar?: boolean; compactOption?: boolean; onFocus?: () => void;
}) {
  const last = useRef<string>('');
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, link: false }),
      TextStyle, FontSize, Subscript, Superscript,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TableKit.configure({ table: { resizable: false } }), PrivateImage, MathInline,
    ],
    content: toEditorHtml(value),
    editorProps: {
      attributes: { ...(id ? { id } : {}), role: 'textbox', 'aria-multiline': 'true', 'aria-label': ariaLabel ?? 'Rich text', class: cn('rich-content px-3 py-2 outline-none text-sm font-normal text-foreground', compactOption && 'h-12 overflow-auto break-words'), style: `min-height:${minHeight}px` },
      handlePaste: compactOption ? (view, event) => {
        const text = event.clipboardData?.getData('text/plain');
        if (!text) return false;
        event.preventDefault();
        view.dispatch(view.state.tr.setStoredMarks([]).insertText(text).scrollIntoView());
        return true;
      } : undefined,
    },
    onFocus: ({ editor: e }) => {
      if (compactOption) e.view.dispatch(e.state.tr.setStoredMarks([]));
      onFocus?.();
    },
    onUpdate: ({ editor: e }) => { const h = e.isEmpty ? '' : e.getHTML(); last.current = h; onChange(h); },
    onCreate: ({ editor: e }) => { last.current = value; void hydrateImages(e.view.dom); },
  });

  // Sync when the parent loads a different record (e.g. Edit / reset)
  useEffect(() => {
    if (!editor || value === last.current) return;
    last.current = value;
    editor.commands.setContent(toEditorHtml(value), { emitUpdate: false });
    if (compactOption) editor.view.dispatch(editor.state.tr.setStoredMarks([]));
    void hydrateImages(editor.view.dom);
  }, [value, editor]);

  if (!editor) return null;
  return (
    <div className={cn('overflow-hidden rounded-md border border-input bg-background focus-within:ring-2 focus-within:ring-ring')}>
      {showToolbar && <Toolbar editor={editor} imageFolder={imageFolder} />}
      <EditorContent editor={editor} />
    </div>
  );
}

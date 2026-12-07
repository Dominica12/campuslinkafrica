import SectionIllustration from '@/components/illustrations/SectionIllustration';
import { MaterialsArt } from '@/components/illustrations/Art';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, X, Loader2, BookOpen, Flag } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import {
  mapMaterial, nigerianSchools, formatNaira, MATERIAL_CATEGORIES,
  MAX_PDF_SIZE, MAX_PDF_SIZE_LABEL, type Material,
} from '@/lib/data';
import FilterBar from '@/components/FilterBar';
import { toUserMessage } from '@/lib/errors';
import Seo from '@/components/Seo';
import { useRequireAuth } from '@/hooks/useRequireAuth';

const PAGE_SIZE = 20;

export default function Materials() {
  const { user } = useAuth();
  const requireAuth = useRequireAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [items, setItems] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSchool, setSelectedSchool] = useState('');
  const [selectedCat, setSelectedCat] = useState('');
  const [priceMax, setPriceMax] = useState('');
  const [sort, setSort] = useState<'new' | 'old' | 'cheap' | 'expensive'>('new');
  const [showUpload, setShowUpload] = useState(false);

  // upload form
  const [school, setSchool] = useState('');
  const [category, setCategory] = useState('course_notes');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [priceError, setPriceError] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState('');
  const [agree, setAgree] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    let q = supabase.from('public_materials').select('*').eq('status', 'approved').limit(PAGE_SIZE);
    if (selectedSchool) q = q.eq('school', selectedSchool);
    if (selectedCat) q = q.eq('category', selectedCat);
    if (priceMax) q = q.lte('price', Number(priceMax));
    if (sort === 'new') q = q.order('created_at', { ascending: false });
    if (sort === 'old') q = q.order('created_at', { ascending: true });
    if (sort === 'cheap') q = q.order('price', { ascending: true });
    if (sort === 'expensive') q = q.order('price', { ascending: false });
    const { data } = await q;
    setItems((data ?? []).map(mapMaterial));
    setLoading(false);
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [selectedSchool, selectedCat, priceMax, sort]);

  const handleFile = (f: File | null) => {
    setFileError('');
    if (!f) { setFile(null); return; }
    if (f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) {
      setFileError('Only PDF files are allowed'); setFile(null); return;
    }
    if (f.size > MAX_PDF_SIZE) { setFileError(`File too large. Max ${MAX_PDF_SIZE_LABEL}`); setFile(null); return; }
    setFile(f);
  };

  const handlePrice = (v: string) => {
    setPrice(v);
    const n = Number(v);
    if (v && (isNaN(n) || n < 1000)) setPriceError('Minimum price is ₦1,000');
    else if (n > 20000) setPriceError('Maximum price is ₦20,000');
    else setPriceError('');
  };

  const reset = () => {
    setShowUpload(false); setSchool(''); setCategory('course_notes'); setTitle(''); setDescription('');
    setPrice(''); setPriceError(''); setFile(null); setFileError(''); setAgree(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !file || !agree) return;
    const n = Number(price);
    if (n < 1000 || n > 20000) { setPriceError('Price must be ₦1,000 – ₦20,000'); return; }
    setSubmitting(true);
    try {
      const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.pdf`;
      const { error: upErr } = await supabase.storage.from('materials').upload(path, file, { contentType: 'application/pdf' });
      if (upErr) throw upErr;
      const { error } = await supabase.from('materials').insert({
        user_id: user.id, school, category, title: title.trim(), description: description.trim(),
        price: n, file_path: path, uploader_name: user.name,
      });
      if (error) throw error;
      toast({ title: 'Material submitted for review' });
      reset();
    } catch (err) {
      toast({ title: 'Upload failed', description: toUserMessage(err as { message?: string }), variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = 'w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ring';
  const priceNum = Number(price);
  const validPrice = !!price && priceNum >= 1000 && priceNum <= 20000;

  return (
    <div className="min-h-screen pb-20">
      <Seo title="Student Learning Materials in Nigeria" description="Explore approved course notes, textbooks, literature, projects and study materials by institution, category and price on CampusLink." path="/materials" />
      <SectionIllustration text="Notes and study materials shared by fellow students."><MaterialsArt /></SectionIllustration>
      <div className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-md px-4 pt-4 pb-3 space-y-2">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold text-foreground">Materials</h1>
          <button onClick={() => requireAuth(() => setShowUpload(true), '/materials', 'Log in or create a free account to upload learning materials for admin review.')} className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-medium text-primary-foreground">
            <Upload className="h-3.5 w-3.5" /> Upload
          </button>
        </div>
        <FilterBar selectedSchool={selectedSchool} onSchoolChange={setSelectedSchool} showGender={false} />
        <div className="flex gap-2 overflow-x-auto pb-1">
          <select value={selectedCat} onChange={(e) => setSelectedCat(e.target.value)} className="shrink-0 rounded-full border border-border bg-card px-3 py-1.5 text-xs">
            <option value="">All categories</option>
            {MATERIAL_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
          <input placeholder="Max ₦" value={priceMax} onChange={(e) => setPriceMax(e.target.value.replace(/\D/g, ''))} className="w-24 shrink-0 rounded-full border border-border bg-card px-3 py-1.5 text-xs" />
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="shrink-0 rounded-full border border-border bg-card px-3 py-1.5 text-xs">
            <option value="new">Newest</option>
            <option value="old">Oldest</option>
            <option value="cheap">Price: low → high</option>
            <option value="expensive">Price: high → low</option>
          </select>
        </div>
      </div>

      {showUpload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 px-4">
          <div className="w-full max-w-sm rounded-2xl bg-card p-5 shadow-xl border border-border max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold">Upload Material</h2>
              <button onClick={reset}><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={submit} className="space-y-3">
              <select className={inputClass} value={school} onChange={(e) => setSchool(e.target.value)} required>
                <option value="">Select institution</option>
                {nigerianSchools.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select className={inputClass} value={category} onChange={(e) => setCategory(e.target.value)}>
                {MATERIAL_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
              <input className={inputClass} placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
              <textarea className={inputClass} rows={3} placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
              <div>
                <input type="number" className={inputClass} placeholder="Price (₦1,000 – ₦20,000)" value={price} onChange={(e) => handlePrice(e.target.value)} required />
                {priceError && <p className="mt-1 text-xs text-destructive">{priceError}</p>}
                <p className="mt-1 text-[11px] text-muted-foreground">Max price: {formatNaira(20000)}</p>
              </div>
              {validPrice && (
                <div className="rounded-lg border border-border bg-muted/40 p-3 space-y-1">
                  <div className="flex justify-between text-xs"><span className="text-muted-foreground">You earn (65%)</span><span className="font-semibold text-success">{formatNaira(Math.round(priceNum * 0.65))}</span></div>
                  <div className="flex justify-between text-xs"><span className="text-muted-foreground">Platform (35%)</span><span className="font-semibold">{formatNaira(Math.round(priceNum * 0.35))}</span></div>
                </div>
              )}
              <div>
                <label className="text-xs text-muted-foreground block mb-1">PDF only, max {MAX_PDF_SIZE_LABEL}</label>
                <input type="file" accept="application/pdf,.pdf" onChange={(e) => handleFile(e.target.files?.[0] ?? null)} className="text-sm" required />
                {fileError && <p className="mt-1 text-xs text-destructive">{fileError}</p>}
                {file && !fileError && <p className="mt-1 text-[11px] text-success">✓ {file.name} ({(file.size/1024/1024).toFixed(2)} MB)</p>}
              </div>
              <label className="flex items-start gap-2 cursor-pointer">
                <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-4 w-4 accent-primary" required />
                <span className="text-[11px]">I agree that CampusLink retains 35% commission on each sale.</span>
              </label>
              <button type="submit" disabled={submitting || !file || !agree || !!priceError} className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50 flex items-center justify-center gap-2">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {submitting ? 'Uploading…' : 'Submit for Review'}
              </button>
            </form>
          </div>
        </div>
      )}

      <div className="px-4 pt-4 space-y-3">
        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <BookOpen className="h-10 w-10 text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">No materials found</p>
          </div>
        ) : items.map((m) => (
          <div key={m.id} className="rounded-lg border border-border bg-card p-4 shadow-sm">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                {MATERIAL_CATEGORIES.find((c) => c.value === m.category)?.label}
              </span>
              <span className="text-base font-bold text-primary">{formatNaira(m.price)}</span>
            </div>
            <h3 className="text-sm font-semibold text-card-foreground leading-tight">{m.title}</h3>
            <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{m.description}</p>
            <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
              <span>{m.school} · {m.uploaderName}</span>
              <span>{m.downloads} downloads</span>
            </div>
            <button onClick={() => navigate(`/materials/${m.id}`)} className="mt-3 w-full rounded-lg bg-primary py-2 text-xs font-medium text-primary-foreground">
              View Details
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

import SectionIllustration from '@/components/illustrations/SectionIllustration';
import { BookletArt } from '@/components/illustrations/Art';
import { useEffect, useState } from 'react';
import { toUserMessage } from '@/lib/errors';
import { Upload, X, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import {
  mapPQ, nigerianSchools, formatNaira, MAX_PDF_SIZE, MAX_PDF_SIZE_LABEL,
  type PastQuestion,
} from '@/lib/data';
import PQCard from '@/components/PQCard';
import FilterBar from '@/components/FilterBar';
import Seo from '@/components/Seo';
import { useRequireAuth } from '@/hooks/useRequireAuth';

const PAGE_SIZE = 20;

const PastQuestions = () => {
  const { user } = useAuth();
  const requireAuth = useRequireAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<PastQuestion[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [selectedSchool, setSelectedSchool] = useState('');
  const [showUpload, setShowUpload] = useState(false);
  const [school, setSchool] = useState('');
  const [course, setCourse] = useState('');
  const [year, setYear] = useState('');
  const [price, setPrice] = useState('');
  const [priceError, setPriceError] = useState('');
  const [agreeCommission, setAgreeCommission] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = async (reset = false) => {
    setLoading(true);
    const p = reset ? 0 : page;
    let q = supabase
      .from('public_past_questions')
      .select('*')
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .range(p * PAGE_SIZE, p * PAGE_SIZE + PAGE_SIZE - 1);
    if (selectedSchool) q = q.eq('school', selectedSchool);
    const { data } = await q;
    const rows = (data ?? []).map(mapPQ);
    setItems(reset ? rows : [...items, ...rows]);
    setHasMore(rows.length === PAGE_SIZE);
    if (reset) setPage(0);
    setLoading(false);
  };

  useEffect(() => {
    setItems([]); setPage(0); load(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSchool]);

  const handlePriceChange = (val: string) => {
    setPrice(val);
    const num = Number(val);
    if (val && (isNaN(num) || num < 100)) setPriceError('Minimum price is ₦100');
    else if (num > 3000) setPriceError('Price must not exceed ₦3,000');
    else setPriceError('');
  };

  const handleFileChange = (f: File | null) => {
    setFileError('');
    if (!f) { setFile(null); return; }
    if (f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) {
      setFileError('Only PDF files are allowed');
      setFile(null);
      return;
    }
    if (f.size > MAX_PDF_SIZE) {
      setFileError(`File too large. Max ${MAX_PDF_SIZE_LABEL}`);
      setFile(null);
      return;
    }
    setFile(f);
  };

  const reset = () => {
    setShowUpload(false); setSchool(''); setCourse(''); setYear('');
    setPrice(''); setPriceError(''); setAgreeCommission(false); setFile(null); setFileError('');
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const num = Number(price);
    if (!price || isNaN(num) || num < 100 || num > 3000) { setPriceError('Price must be between ₦100 and ₦3,000'); return; }
    if (!agreeCommission || !file) return;
    if (file.type !== 'application/pdf') { setFileError('Only PDF files are allowed'); return; }
    setSubmitting(true);
    try {
      const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.pdf`;
      const { error: upErr } = await supabase.storage.from('past-questions').upload(path, file, { contentType: 'application/pdf' });
      if (upErr) throw upErr;
      const { error } = await supabase.from('past_questions').insert({
        user_id: user.id, school, course, year, price: num, file_path: path, uploader_name: user.name,
      });
      if (error) throw error;
      toast({ title: 'Submitted for review', description: 'Your past question will appear once approved.' });
      reset();
    } catch (err) {
      const e = err as { message?: string };
      toast({ title: 'Upload failed', description: toUserMessage(e, 'Try again'), variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const priceNum = Number(price);
  const validPrice = !!price && !isNaN(priceNum) && priceNum >= 100 && priceNum <= 3000;
  const sellerShare = validPrice ? Math.round(priceNum * 0.8) : 0;
  const platformShare = validPrice ? Math.round(priceNum * 0.2) : 0;

  const inputClass = 'w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-ring';

  return (
    <div className="min-h-screen pb-20">
      <Seo title="University Past Questions in Nigeria" description="Browse approved past-question products by Nigerian institution, course, year and price. Log in to upload or purchase protected PDFs." path="/past-questions" />
      <SectionIllustration text="Practise with real past questions from Nigerian institutions."><BookletArt /></SectionIllustration>
      <div className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-md px-4 pt-4 pb-3">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-lg font-bold text-foreground">Past Questions</h1>
          <button onClick={() => requireAuth(() => setShowUpload(true), '/past-questions', 'Log in or create a free account to upload a past question for admin review.')} className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-medium text-primary-foreground transition-transform active:scale-95">
            <Upload className="h-3.5 w-3.5" /> Upload
          </button>
        </div>
        <FilterBar selectedSchool={selectedSchool} onSchoolChange={setSelectedSchool} showGender={false} />
      </div>

      {showUpload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 px-4">
          <div className="w-full max-w-sm rounded-2xl bg-card p-5 shadow-xl border border-border max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-card-foreground">Upload Past Question</h2>
              <button onClick={reset} className="text-muted-foreground"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <select className={inputClass} value={school} onChange={(e) => setSchool(e.target.value)} required>
                <option value="">Select institution</option>
                {nigerianSchools.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <input type="text" placeholder="Course name & code (e.g. CSC 101)" value={course} onChange={(e) => setCourse(e.target.value)} className={inputClass} required />
              <input type="text" placeholder="Academic year (e.g. 2024/2025)" value={year} onChange={(e) => setYear(e.target.value)} className={inputClass} required />
              <div>
                <input type="number" placeholder="Price (₦100 – ₦3,000)" value={price} onChange={(e) => handlePriceChange(e.target.value)} className={inputClass} required />
                {priceError && <p className="mt-1 text-xs text-destructive">{priceError}</p>}
                <p className="mt-1 text-[11px] text-muted-foreground">Maximum price: {formatNaira(3000)}</p>
              </div>

              {validPrice && (
                <div className="rounded-lg border border-border bg-muted/40 p-3 space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">You earn (80%)</span>
                    <span className="font-semibold text-success">{formatNaira(sellerShare)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Platform commission (20%)</span>
                    <span className="font-semibold text-foreground">{formatNaira(platformShare)}</span>
                  </div>
                </div>
              )}

              <div>
                <label className="text-xs text-muted-foreground mb-1 block">
                  Upload file (PDF only, max {MAX_PDF_SIZE_LABEL})
                </label>
                <input type="file" accept="application/pdf,.pdf" onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)} className="text-sm text-muted-foreground" required />
                {fileError && <p className="mt-1 text-xs text-destructive">{fileError}</p>}
                {file && !fileError && (
                  <p className="mt-1 text-[11px] text-success">✓ {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)</p>
                )}
              </div>

              <label className="flex items-start gap-2 cursor-pointer">
                <input type="checkbox" checked={agreeCommission} onChange={(e) => setAgreeCommission(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-input accent-primary" required />
                <span className="text-[11px] leading-relaxed text-card-foreground">
                  By uploading, I agree that <span className="font-semibold">CampusLink will retain 20% commission</span> from each sale.
                </span>
              </label>

              <button type="submit" disabled={!!priceError || !!fileError || !agreeCommission || submitting || !file} className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50 transition-transform active:scale-[0.98] flex items-center justify-center gap-2">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {submitting ? 'Uploading…' : 'Submit for Review'}
              </button>
            </form>
          </div>
        </div>
      )}

      <div className="px-4 pt-4 space-y-3">
        {loading && items.length === 0 ? (
          <div className="flex justify-center py-12"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : items.length > 0 ? (
          <>
            {items.map((pq) => <PQCard key={pq.id} pq={pq} />)}
            {hasMore && (
              <button
                onClick={() => { setPage((p) => p + 1); load(false); }}
                disabled={loading}
                className="mx-auto block rounded-lg border border-border bg-card px-4 py-2 text-xs font-medium text-foreground disabled:opacity-50"
              >
                {loading ? 'Loading…' : 'Load more'}
              </button>
            )}
          </>
        ) : (
          <p className="py-12 text-center text-sm text-muted-foreground">No past questions found</p>
        )}
      </div>
    </div>
  );
};

export default PastQuestions;

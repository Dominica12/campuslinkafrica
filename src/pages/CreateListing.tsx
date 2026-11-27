import { useState } from 'react';
import { toUserMessage } from '@/lib/errors';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ImagePlus, X, Loader2, CheckCircle2, Copy, Upload } from 'lucide-react';
import { nigerianSchools, PLATFORM_BANK, LISTING_FEES, formatNaira } from '@/lib/data';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { notify } from '@/lib/notifications';
import PaymentNotice from '@/components/PaymentNotice';

type Step = 'details' | 'review' | 'payment';

const CreateListing = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [step, setStep] = useState<Step>('details');
  const [type, setType] = useState<'accommodation' | 'roommate'>('accommodation');
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [imageError, setImageError] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [receipt, setReceipt] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    title: '',
    school: '',
    location: '',
    price: '',
    duration: '',
    genderPref: '',
    description: '',
    whatsapp: '',
    altPhone: '',
  });

  const setField = (k: keyof typeof form, v: string) => setForm({ ...form, [k]: v });
  const listingFee = LISTING_FEES[type];

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = e.target.files;
    if (!list) return;
    setImageError('');
    const next: File[] = [];
    const nextUrls: string[] = [];
    Array.from(list).forEach((file) => {
      if (files.length + next.length >= 5) return;
      if (!file.type.startsWith('image/')) return;
      next.push(file);
      nextUrls.push(URL.createObjectURL(file));
    });
    setFiles([...files, ...next]);
    setPreviews([...previews, ...nextUrls]);
  };

  const removeImage = (idx: number) => {
    setFiles(files.filter((_, i) => i !== idx));
    setPreviews(previews.filter((_, i) => i !== idx));
  };

  const validateDetails = () => {
    if (type === 'accommodation' && files.length === 0) {
      setImageError('At least one image is required');
      return false;
    }
    if (!form.school || !form.price || !form.genderPref || !form.whatsapp) return false;
    if (type === 'accommodation' && (!form.title || !form.location || !form.duration)) return false;
    if (type === 'roommate' && !form.description) return false;
    return true;
  };

  const handleDetailsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateDetails()) return;
    setStep('review');
  };

  const copy = (v: string) => {
    navigator.clipboard.writeText(v);
    toast({ title: 'Copied', description: v });
  };

  const handleFinalSubmit = async () => {
    if (!user || !receipt) return;
    setSubmitting(true);
    try {
      // Upload listing images
      const imageUrls: string[] = [];
      for (const file of files) {
        const ext = file.name.split('.').pop() || 'jpg';
        const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: upErr } = await supabase.storage.from('listing-images').upload(path, file);
        if (upErr) throw upErr;
        const { data } = supabase.storage.from('listing-images').getPublicUrl(path);
        imageUrls.push(data.publicUrl);
      }

      // Upload payment receipt
      const rExt = receipt.name.split('.').pop() || 'jpg';
      const receiptPath = `${user.id}/listing-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${rExt}`;
      const { error: rErr } = await supabase.storage.from('payment-proofs').upload(receiptPath, receipt);
      if (rErr) throw rErr;

      const payload = {
        user_id: user.id,
        type,
        title: type === 'accommodation' ? form.title : `Roommate request • ${form.school}`,
        school: form.school,
        location: type === 'accommodation' ? form.location : null,
        price: Number(form.price),
        duration: type === 'accommodation' ? form.duration : null,
        gender_pref: form.genderPref,
        images: imageUrls,
        whatsapp: form.whatsapp,
        alt_phone: form.altPhone || null,
        description: form.description,
        status: 'pending',
        available: true,
        listing_fee: listingFee,
        payment_status: 'pending_review',
        payment_proof_path: receiptPath,
        payment_submitted_at: new Date().toISOString(),
      };
      const { error } = await supabase.from('listings').insert(payload);
      if (error) throw error;
      await notify({
        userId: user.id,
        type: 'payment_confirmed',
        title: 'Listing payment received',
        body: `We received your ${formatNaira(listingFee)} payment for your ${type} listing. It will go live once approved.`,
        link: '/my-listings',
      });
      toast({ title: 'Payment submitted', description: 'Your listing will go live after approval.' });
      navigate('/my-listings');
    } catch (err) {
      toast({ title: 'Could not submit', description: toUserMessage(err as { message?: string }, 'Try again'), variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = 'w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-ring';

  return (
    <div className="min-h-screen pb-8">
      <div className="sticky top-0 z-40 flex items-center gap-3 border-b border-border bg-card/95 px-4 py-3 backdrop-blur-md pt-12">
        <button onClick={() => (step === 'details' ? navigate(-1) : setStep(step === 'payment' ? 'review' : 'details'))} className="rounded-full p-1.5 hover:bg-muted">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-sm font-semibold text-foreground">
          {step === 'details' && 'Create Listing'}
          {step === 'review' && 'Review & Agreement'}
          {step === 'payment' && 'Listing Payment'}
        </h1>
      </div>

      {/* Progress */}
      <div className="px-4 pt-3">
        <div className="flex items-center gap-2 text-[10px] font-medium text-muted-foreground">
          {(['details', 'review', 'payment'] as const).map((s, i) => (
            <div key={s} className="flex items-center gap-2 flex-1">
              <div className={`h-1.5 flex-1 rounded-full ${['details', 'review', 'payment'].indexOf(step) >= i ? 'bg-primary' : 'bg-muted'}`} />
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-[10px] text-muted-foreground uppercase tracking-wider">
          <span>Details</span><span>Review</span><span>Payment</span>
        </div>
      </div>

      {step === 'details' && (
        <div className="px-4 pt-4">
          <div className="mb-4 flex gap-1 rounded-lg bg-muted p-1">
            {(['accommodation', 'roommate'] as const).map((tab) => (
              <button key={tab} type="button" onClick={() => setType(tab)}
                className={`flex-1 rounded-md py-2 text-xs font-medium transition-colors ${type === tab ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'}`}>
                {tab === 'accommodation' ? `Accommodation · ${formatNaira(LISTING_FEES.accommodation)}` : `Roommate · ${formatNaira(LISTING_FEES.roommate)}`}
              </button>
            ))}
          </div>

          <form onSubmit={handleDetailsSubmit} className="space-y-4">
            {type === 'accommodation' && (
              <input type="text" placeholder="Listing title" value={form.title} onChange={(e) => setField('title', e.target.value)} className={inputClass} required />
            )}

                <div>
                  <label className="text-xs text-muted-foreground mb-2 block">
                    {type === 'accommodation' ? 'Upload Images (required, max 5)' : 'Upload Photos (optional, max 5)'} · {previews.length}/5
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {previews.map((src, idx) => (
                      <div key={idx} className="relative h-20 w-20 rounded-lg overflow-hidden border border-border">
                        <img src={src} alt="" className="h-full w-full object-cover" />
                        <button type="button" onClick={() => removeImage(idx)} className="absolute top-0.5 right-0.5 rounded-full bg-foreground/70 p-0.5 text-background">
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                    {previews.length < 5 && (
                      <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-border text-muted-foreground hover:border-primary">
                        <ImagePlus className="h-5 w-5" />
                        <span className="text-[10px] mt-0.5">Add</span>
                        <input type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
                      </label>
                    )}
                  </div>
                  {imageError && <p className="mt-1 text-xs text-destructive">{imageError}</p>}
                </div>

            <select className={inputClass} value={form.school} onChange={(e) => setField('school', e.target.value)} required>
              <option value="">Select school</option>
              {nigerianSchools.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>

            {type === 'accommodation' && (
              <input type="text" placeholder="Location (e.g. Akoka, Yaba)" value={form.location} onChange={(e) => setField('location', e.target.value)} className={inputClass} required />
            )}

            <input type="number" placeholder={type === 'accommodation' ? 'Price (₦)' : 'Budget (₦)'} value={form.price} onChange={(e) => setField('price', e.target.value)} className={inputClass} required />

            {type === 'accommodation' && (
              <select className={inputClass} value={form.duration} onChange={(e) => setField('duration', e.target.value)} required>
                <option value="">Duration</option>
                <option value="per year">Per Year</option>
                <option value="per semester">Per Semester</option>
                <option value="per month">Per Month</option>
                <option value="short stay">Short Stay</option>
              </select>
            )}

            <select className={inputClass} value={form.genderPref} onChange={(e) => setField('genderPref', e.target.value)} required>
              <option value="">Gender preference</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="any">Any</option>
            </select>

            <textarea
              placeholder={type === 'accommodation' ? 'Description' : 'Preferences & description'}
              rows={3}
              value={form.description}
              onChange={(e) => setField('description', e.target.value)}
              className={inputClass}
              required={type === 'roommate'}
            />

            <input type="tel" placeholder="WhatsApp number (e.g. +2348012345678)" value={form.whatsapp} onChange={(e) => setField('whatsapp', e.target.value)} className={inputClass} required />
            <input type="tel" placeholder="Alternative phone number (optional)" value={form.altPhone} onChange={(e) => setField('altPhone', e.target.value)} className={inputClass} />

            <button type="submit" className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground transition-transform active:scale-[0.98]">
              Continue to Review
            </button>
          </form>
        </div>
      )}

      {step === 'review' && (
        <div className="px-4 pt-4 space-y-4">
          <div className="rounded-xl border border-border bg-card p-4 space-y-2 text-sm">
            <p className="text-xs uppercase text-muted-foreground tracking-wider mb-1">Listing summary</p>
            <div className="flex justify-between"><span className="text-muted-foreground">Type</span><span className="font-medium capitalize">{type}</span></div>
            {type === 'accommodation' && <div className="flex justify-between"><span className="text-muted-foreground">Title</span><span className="font-medium text-right max-w-[60%] truncate">{form.title}</span></div>}
            <div className="flex justify-between"><span className="text-muted-foreground">School</span><span className="font-medium text-right max-w-[60%] truncate">{form.school}</span></div>
            {form.location && <div className="flex justify-between"><span className="text-muted-foreground">Location</span><span className="font-medium">{form.location}</span></div>}
            <div className="flex justify-between"><span className="text-muted-foreground">{type === 'accommodation' ? 'Price' : 'Budget'}</span><span className="font-medium">{formatNaira(Number(form.price))} {form.duration && `/ ${form.duration}`}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Gender</span><span className="font-medium capitalize">{form.genderPref}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">WhatsApp</span><span className="font-medium">{form.whatsapp}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Images</span><span className="font-medium">{files.length}</span></div>
          </div>

          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs uppercase text-muted-foreground tracking-wider mb-2">CampusLink Listing Policy</p>
            <ul className="space-y-1.5 text-xs text-muted-foreground list-disc pl-4">
              <li>Listing fee: <span className="font-semibold text-foreground">{formatNaira(listingFee)}</span> per {type} listing.</li>
              <li>Once approved, your listing stays active for <span className="font-semibold text-foreground">30 days</span>.</li>
              <li>You can edit your listing during the active period.</li>
              <li>After 30 days the listing expires and can be renewed for the same fee.</li>
              <li>You are responsible for the accuracy of your listing and for all communication with interested users.</li>
              <li>CampusLink only connects users. We are not responsible for agreements, payments, disputes or transactions that occur outside the platform.</li>
              <li>Misleading, fraudulent or duplicate listings will be removed without refund.</li>
            </ul>
          </div>

          <label className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 cursor-pointer">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 h-4 w-4" />
            <span className="text-xs text-foreground leading-relaxed">
              I have read and agree to the CampusLink Listing Policy. I understand that I am responsible for the accuracy of my listing and all communications with interested users. I also understand that CampusLink only connects users and is not responsible for agreements, payments, disputes, or transactions that occur outside the platform.
            </span>
          </label>

          <button
            type="button"
            disabled={!agreed}
            onClick={() => setStep('payment')}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground transition-transform active:scale-[0.98] disabled:opacity-50"
          >
            Continue to Payment
          </button>
        </div>
      )}

      {step === 'payment' && (
        <div className="px-4 pt-4 space-y-4">
          <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
            <p className="text-xs uppercase text-muted-foreground tracking-wider">Amount to pay</p>
            <p className="mt-1 text-2xl font-bold text-primary">{formatNaira(listingFee)}</p>
            <p className="text-[11px] text-muted-foreground mt-1">{type === 'accommodation' ? 'Accommodation' : 'Roommate'} listing fee — one-time, 30 days validity.</p>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <p className="text-xs uppercase text-muted-foreground tracking-wider">Transfer to</p>
            {[
              { label: 'Bank', value: PLATFORM_BANK.bankName },
              { label: 'Account Name', value: PLATFORM_BANK.accountName },
              { label: 'Account Number', value: PLATFORM_BANK.accountNumber },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] uppercase text-muted-foreground">{row.label}</p>
                  <p className="text-sm font-medium break-words">{row.value}</p>
                </div>
                <button type="button" onClick={() => copy(row.value)} className="rounded-md p-1.5 hover:bg-muted">
                  <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              </div>
            ))}
            <PaymentNotice />
            <p className="text-[11px] text-muted-foreground pt-2 border-t border-border">
              Use your <span className="font-semibold">WhatsApp number</span> as the transfer narration so we can match your payment quickly.
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs uppercase text-muted-foreground tracking-wider mb-2">Upload payment receipt</p>
            <label className="flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border py-6 cursor-pointer hover:border-primary">
              {receipt ? (
                <>
                  <CheckCircle2 className="h-6 w-6 text-success" />
                  <span className="text-xs font-medium">{receipt.name}</span>
                  <span className="text-[10px] text-muted-foreground">Tap to change</span>
                </>
              ) : (
                <>
                  <Upload className="h-6 w-6 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Tap to upload receipt (image or PDF)</span>
                </>
              )}
              <input type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => setReceipt(e.target.files?.[0] ?? null)} />
            </label>
          </div>

          <button
            type="button"
            disabled={!receipt || submitting}
            onClick={handleFinalSubmit}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground transition-transform active:scale-[0.98] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? 'Submitting…' : 'Submit Payment for Review'}
          </button>
          <p className="text-center text-[11px] text-muted-foreground">Your listing will go live once the admin approves your payment.</p>
        </div>
      )}
    </div>
  );
};

export default CreateListing;

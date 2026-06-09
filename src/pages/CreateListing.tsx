import { useState } from 'react';
import { toUserMessage } from '@/lib/errors';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ImagePlus, X, Loader2 } from 'lucide-react';
import { nigerianSchools } from '@/lib/data';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

const CreateListing = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [type, setType] = useState<'accommodation' | 'roommate'>('accommodation');
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [imageError, setImageError] = useState('');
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (type === 'accommodation' && files.length === 0) {
      setImageError('At least one image is required');
      return;
    }
    setSubmitting(true);
    try {
      // Upload images to listing-images/<userId>/
      const imageUrls: string[] = [];
      for (const file of files) {
        const ext = file.name.split('.').pop() || 'jpg';
        const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: upErr } = await supabase.storage.from('listing-images').upload(path, file);
        if (upErr) throw upErr;
        const { data } = supabase.storage.from('listing-images').getPublicUrl(path);
        imageUrls.push(data.publicUrl);
      }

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
      };
      const { error } = await supabase.from('listings').insert(payload);
      if (error) throw error;
      toast({ title: 'Submitted for review', description: 'Your listing will go live once approved.' });
      navigate('/my-listings');
    } catch (err) {
      const e = err as { message?: string };
      toast({ title: 'Could not submit', description: toUserMessage(e, 'Try again'), variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = 'w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-ring';

  return (
    <div className="min-h-screen pb-8">
      <div className="sticky top-0 z-40 flex items-center gap-3 border-b border-border bg-card/95 px-4 py-3 backdrop-blur-md pt-12">
        <button onClick={() => navigate(-1)} className="rounded-full p-1.5 hover:bg-muted">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-sm font-semibold text-foreground">Create Listing</h1>
      </div>

      <div className="px-4 pt-4">
        <div className="mb-4 flex gap-1 rounded-lg bg-muted p-1">
          {(['accommodation', 'roommate'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setType(tab)}
              className={`flex-1 rounded-md py-2 text-xs font-medium transition-colors ${
                type === tab ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
              }`}
            >
              {tab === 'accommodation' ? 'Accommodation' : 'Roommate'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {type === 'accommodation' && (
            <>
              <input type="text" placeholder="Listing title" value={form.title} onChange={(e) => setField('title', e.target.value)} className={inputClass} required />

              <div>
                <label className="text-xs text-muted-foreground mb-2 block">Upload Images (required, max 5)</label>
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
            </>
          )}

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

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground transition-transform active:scale-[0.98] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? 'Submitting…' : 'Submit for Review'}
          </button>

          <p className="text-center text-[11px] text-muted-foreground">
            Your listing will be reviewed before going live
          </p>
        </form>
      </div>
    </div>
  );
};

export default CreateListing;

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ImagePlus, X } from 'lucide-react';
import { nigerianSchools } from '@/lib/mock-data';

const CreateListing = () => {
  const navigate = useNavigate();
  const [type, setType] = useState<'accommodation' | 'roommate'>('accommodation');
  const [images, setImages] = useState<string[]>([]);
  const [imageError, setImageError] = useState('');

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    setImageError('');
    const newImages: string[] = [];
    Array.from(files).forEach((file) => {
      if (images.length + newImages.length >= 5) return;
      const url = URL.createObjectURL(file);
      newImages.push(url);
    });
    setImages([...images, ...newImages]);
  };

  const removeImage = (idx: number) => {
    setImages(images.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (type === 'accommodation' && images.length === 0) {
      setImageError('At least one image is required');
      return;
    }
    navigate('/listings');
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
              <input type="text" placeholder="Listing title" className={inputClass} required />

              {/* Image Upload */}
              <div>
                <label className="text-xs text-muted-foreground mb-2 block">Upload Images (required, max 5)</label>
                <div className="flex flex-wrap gap-2">
                  {images.map((src, idx) => (
                    <div key={idx} className="relative h-20 w-20 rounded-lg overflow-hidden border border-border">
                      <img src={src} alt="" className="h-full w-full object-cover" />
                      <button type="button" onClick={() => removeImage(idx)} className="absolute top-0.5 right-0.5 rounded-full bg-foreground/70 p-0.5 text-background">
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                  {images.length < 5 && (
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

          <select className={inputClass} required>
            <option value="">Select school</option>
            {nigerianSchools.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>

          {type === 'accommodation' && (
            <input type="text" placeholder="Location (e.g. Akoka, Yaba)" className={inputClass} required />
          )}

          <input type="number" placeholder={type === 'accommodation' ? 'Price (₦)' : 'Budget (₦)'} className={inputClass} required />

          {type === 'accommodation' && (
            <select className={inputClass} required>
              <option value="">Duration</option>
              <option value="per year">Per Year</option>
              <option value="per semester">Per Semester</option>
              <option value="per month">Per Month</option>
              <option value="short stay">Short Stay</option>
            </select>
          )}

          <select className={inputClass} required>
            <option value="">Gender preference</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="any">Any</option>
          </select>

          {type === 'roommate' && (
            <textarea placeholder="Preferences & description" rows={3} className={inputClass} required />
          )}

          {type === 'accommodation' && (
            <textarea placeholder="Description" rows={3} className={inputClass} />
          )}

          <input type="tel" placeholder="WhatsApp number (e.g. +2348012345678)" className={inputClass} required />
          <input type="tel" placeholder="Alternative phone number (optional)" className={inputClass} />

          <button
            type="submit"
            className="w-full rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground transition-transform active:scale-[0.98]"
          >
            Submit for Review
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

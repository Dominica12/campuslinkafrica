import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { nigerianSchools } from '@/lib/mock-data';

const CreateListing = () => {
  const navigate = useNavigate();
  const [type, setType] = useState<'accommodation' | 'roommate'>('accommodation');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate('/listings');
  };

  const inputClass = 'w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-ring';

  return (
    <div className="min-h-screen pb-8">
      <div className="sticky top-0 z-40 flex items-center gap-3 border-b border-border bg-card/95 px-4 py-3 backdrop-blur-md pt-12">
        <button onClick={() => navigate(-1)} className="rounded-full p-1.5 hover:bg-secondary">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-sm font-semibold text-foreground">Create Listing</h1>
      </div>

      <div className="px-4 pt-4">
        <div className="mb-4 flex gap-1 rounded-lg bg-secondary p-1">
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
            <input type="text" placeholder="Listing title" className={inputClass} required />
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

import { useState } from 'react';
import { Upload, X } from 'lucide-react';
import { mockPastQuestions, nigerianSchools, formatNaira } from '@/lib/mock-data';
import PQCard from '@/components/PQCard';
import FilterBar from '@/components/FilterBar';

const PastQuestions = () => {
  const [selectedSchool, setSelectedSchool] = useState('');
  const [showUpload, setShowUpload] = useState(false);
  const [price, setPrice] = useState('');
  const [priceError, setPriceError] = useState('');
  const [agreeCommission, setAgreeCommission] = useState(false);

  const filtered = mockPastQuestions.filter((pq) => {
    if (selectedSchool && pq.school !== selectedSchool) return false;
    return true;
  });

  const handlePriceChange = (val: string) => {
    setPrice(val);
    const num = Number(val);
    if (val && (isNaN(num) || num < 100)) {
      setPriceError('Minimum price is ₦100');
    } else if (num > 3000) {
      setPriceError('Price must not exceed ₦3,000');
    } else {
      setPriceError('');
    }
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(price);
    if (!price || isNaN(num) || num < 100 || num > 3000) {
      setPriceError('Price must be between ₦100 and ₦3,000');
      return;
    }
    if (!agreeCommission) return;
    setShowUpload(false);
    setPrice('');
    setPriceError('');
    setAgreeCommission(false);
  };

  const priceNum = Number(price);
  const validPrice = !!price && !isNaN(priceNum) && priceNum >= 100 && priceNum <= 3000;
  const sellerShare = validPrice ? Math.round(priceNum * 0.8) : 0;
  const platformShare = validPrice ? Math.round(priceNum * 0.2) : 0;

  const inputClass = 'w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-ring';

  return (
    <div className="min-h-screen pb-20">
      <div className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-md px-4 pt-12 pb-3">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-lg font-bold text-foreground">Past Questions</h1>
          <button
            onClick={() => setShowUpload(true)}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-medium text-primary-foreground transition-transform active:scale-95"
          >
            <Upload className="h-3.5 w-3.5" />
            Upload
          </button>
        </div>
        <FilterBar
          selectedSchool={selectedSchool}
          onSchoolChange={setSelectedSchool}
          showGender={false}
        />
      </div>

      {/* Upload Modal */}
      {showUpload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 px-4">
          <div className="w-full max-w-sm rounded-2xl bg-card p-5 shadow-xl border border-border">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-card-foreground">Upload Past Question</h2>
              <button onClick={() => { setShowUpload(false); setPriceError(''); setPrice(''); }} className="text-muted-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <select className={inputClass} required>
                <option value="">Select school</option>
                {nigerianSchools.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <input type="text" placeholder="Course name & code (e.g. CSC 101)" className={inputClass} required />
              <input type="text" placeholder="Academic year (e.g. 2024/2025)" className={inputClass} required />
              <div>
                <input
                  type="number"
                  placeholder="Price (₦100 – ₦3,000)"
                  value={price}
                  onChange={(e) => handlePriceChange(e.target.value)}
                  className={inputClass}
                  required
                />
                {priceError && <p className="mt-1 text-xs text-destructive">{priceError}</p>}
                <p className="mt-1 text-[11px] text-muted-foreground">Maximum price: {formatNaira(3000)}</p>
              </div>

              {/* Commission breakdown */}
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
                <label className="text-xs text-muted-foreground mb-1 block">Upload file (PDF)</label>
                <input type="file" accept=".pdf" className="text-sm text-muted-foreground" required />
              </div>

              {/* Commission agreement */}
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreeCommission}
                  onChange={(e) => setAgreeCommission(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
                  required
                />
                <span className="text-[11px] leading-relaxed text-card-foreground">
                  By uploading, I agree that <span className="font-semibold">CampusLink will retain 20% commission</span> from each sale of this past question.
                </span>
              </label>

              <button
                type="submit"
                disabled={!!priceError || !agreeCommission}
                className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50 transition-transform active:scale-[0.98]"
              >
                Submit for Review
              </button>
            </form>
          </div>
        </div>
      )}

      <div className="px-4 pt-4 space-y-3">
        {filtered.length > 0 ? (
          filtered.map((pq) => <PQCard key={pq.id} pq={pq} />)
        ) : (
          <p className="py-12 text-center text-sm text-muted-foreground">No past questions found</p>
        )}
      </div>
    </div>
  );
};

export default PastQuestions;

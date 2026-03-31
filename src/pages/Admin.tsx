import { useState } from 'react';
import { ArrowLeft, Check, X, Building2, FileText, Users, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { mockListings, mockPastQuestions, formatNaira } from '@/lib/mock-data';

type AdminTab = 'listings' | 'questions' | 'reports';

const Admin = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<AdminTab>('listings');

  const tabs = [
    { key: 'listings' as const, label: 'Listings', icon: Building2, count: 3 },
    { key: 'questions' as const, label: 'PQs', icon: FileText, count: 2 },
    { key: 'reports' as const, label: 'Reports', icon: AlertTriangle, count: 1 },
  ];

  return (
    <div className="min-h-screen pb-8">
      <div className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-md px-4 pt-12 pb-3">
        <div className="flex items-center gap-3 mb-3">
          <button onClick={() => navigate(-1)} className="rounded-full p-1.5 hover:bg-secondary">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-lg font-bold text-foreground">Admin Dashboard</h1>
        </div>

        <div className="flex gap-1">
          {tabs.map(({ key, label, icon: Icon, count }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition-colors ${
                activeTab === key ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
              <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                activeTab === key ? 'bg-primary-foreground/20' : 'bg-muted'
              }`}>
                {count}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 pt-4 space-y-3">
        {activeTab === 'listings' && mockListings.map((listing) => (
          <div key={listing.id} className="rounded-lg border border-border bg-card p-4">
            <h3 className="text-sm font-semibold text-card-foreground">{listing.title}</h3>
            <p className="mt-1 text-xs text-muted-foreground">{listing.school} • {formatNaira(listing.price)}</p>
            <div className="mt-3 flex gap-2">
              <button className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-success py-2 text-xs font-medium text-success-foreground">
                <Check className="h-3.5 w-3.5" /> Approve
              </button>
              <button className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-destructive py-2 text-xs font-medium text-destructive-foreground">
                <X className="h-3.5 w-3.5" /> Reject
              </button>
            </div>
          </div>
        ))}

        {activeTab === 'questions' && mockPastQuestions.map((pq) => (
          <div key={pq.id} className="rounded-lg border border-border bg-card p-4">
            <h3 className="text-sm font-semibold text-card-foreground">{pq.course}</h3>
            <p className="mt-1 text-xs text-muted-foreground">{pq.school} • {pq.year} • {formatNaira(pq.price)}</p>
            <p className="mt-1 text-[10px] text-muted-foreground">Uploaded by {pq.uploaderName}</p>
            <div className="mt-3 flex gap-2">
              <button className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-success py-2 text-xs font-medium text-success-foreground">
                <Check className="h-3.5 w-3.5" /> Approve
              </button>
              <button className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-destructive py-2 text-xs font-medium text-destructive-foreground">
                <X className="h-3.5 w-3.5" /> Reject
              </button>
            </div>
          </div>
        ))}

        {activeTab === 'reports' && (
          <div className="rounded-lg border border-border bg-card p-4">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="h-4 w-4 text-warning" />
              <span className="text-xs font-medium text-warning">Reported Listing</span>
            </div>
            <h3 className="text-sm font-semibold text-card-foreground">Spacious Self-Con Near UNILAG Gate</h3>
            <p className="mt-1 text-xs text-muted-foreground">Reason: Suspicious pricing, may be a scam</p>
            <div className="mt-3 flex gap-2">
              <button className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-secondary py-2 text-xs font-medium text-secondary-foreground">
                Dismiss
              </button>
              <button className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-destructive py-2 text-xs font-medium text-destructive-foreground">
                <X className="h-3.5 w-3.5" /> Remove Listing
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Admin;

import { useNavigate } from 'react-router-dom';
import { Building2, Users, FileText, ArrowRight } from 'lucide-react';
import { mockListings, mockPastQuestions } from '@/lib/mock-data';
import ListingCard from '@/components/ListingCard';
import PQCard from '@/components/PQCard';

const Index = () => {
  const navigate = useNavigate();

  const quickLinks = [
    { icon: Building2, label: 'Find Accommodation', path: '/listings', color: 'bg-primary/10 text-primary' },
    { icon: Users, label: 'Find Roommates', path: '/listings?tab=roommates', color: 'bg-accent/10 text-accent' },
    { icon: FileText, label: 'Past Questions', path: '/past-questions', color: 'bg-success/10 text-success' },
  ];

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <div className="bg-primary px-4 pb-8 pt-12">
        <h1 className="text-xl font-bold text-primary-foreground">CampusLink</h1>
        <p className="mt-1 text-sm text-primary-foreground/80">
          Find accommodation, roommates & resources
        </p>
      </div>

      {/* Quick Links */}
      <div className="px-4 -mt-4">
        <div className="grid grid-cols-3 gap-3">
          {quickLinks.map(({ icon: Icon, label, path, color }) => (
            <button
              key={path}
              onClick={() => navigate(path)}
              className="flex flex-col items-center gap-2 rounded-xl bg-card p-4 shadow-sm border border-border transition-transform active:scale-95"
            >
              <div className={`rounded-full p-2.5 ${color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <span className="text-[11px] font-medium text-card-foreground text-center leading-tight">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Recent Listings */}
      <section className="mt-6 px-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold text-foreground">Recent Listings</h2>
          <button onClick={() => navigate('/listings')} className="flex items-center gap-0.5 text-xs font-medium text-primary">
            View all <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="space-y-3">
          {mockListings.slice(0, 2).map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      </section>

      {/* Popular Past Questions */}
      <section className="mt-6 px-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold text-foreground">Popular Past Questions</h2>
          <button onClick={() => navigate('/past-questions')} className="flex items-center gap-0.5 text-xs font-medium text-primary">
            View all <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="space-y-3">
          {mockPastQuestions.slice(0, 2).map((pq) => (
            <PQCard key={pq.id} pq={pq} />
          ))}
        </div>
      </section>
    </div>
  );
};

export default Index;

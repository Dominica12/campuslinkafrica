import SectionIllustration from '@/components/illustrations/SectionIllustration';
import { HomeKeyArt } from '@/components/illustrations/Art';
import { useEffect, useState } from 'react';
import { Plus, Loader2 } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { mapListing, mapRoommate, type Listing, type RoommateRequest } from '@/lib/data';
import { supabase } from '@/integrations/supabase/client';
import ListingCard from '@/components/ListingCard';
import RoommateCard from '@/components/RoommateCard';
import FilterBar from '@/components/FilterBar';
import Seo from '@/components/Seo';
import { useRequireAuth } from '@/hooks/useRequireAuth';

const Listings = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const requireAuth = useRequireAuth();
  const [activeTab, setActiveTab] = useState<'accommodation' | 'roommates'>(
    searchParams.get('tab') === 'roommates' ? 'roommates' : 'accommodation'
  );
  const [selectedSchool, setSelectedSchool] = useState('');
  const [selectedGender, setSelectedGender] = useState('');
  const [priceRange, setPriceRange] = useState({ min: '', max: '' });
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [listings, setListings] = useState<Listing[]>([]);
  const [roommates, setRoommates] = useState<RoommateRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      const { data } = await supabase
        .from('public_listings')
        .select('*')
        .eq('status', 'approved')
        .eq('available', true)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false });
      if (!mounted) return;
      const rows = data ?? [];
      setListings(rows.filter((r) => r.type === 'accommodation').map(mapListing));
      setRoommates(rows.filter((r) => r.type === 'roommate').map(mapRoommate));
      setLoading(false);
    })();
    return () => { mounted = false; };
  }, []);

  const filteredListings = listings
    .filter((l) => {
      if (selectedSchool && l.school !== selectedSchool) return false;
      if (selectedGender && l.genderPref !== selectedGender && l.genderPref !== 'any') return false;
      if (priceRange.min && l.price < Number(priceRange.min)) return false;
      if (priceRange.max && l.price > Number(priceRange.max)) return false;
      return true;
    })
    .sort((a, b) => sortOrder === 'newest'
      ? new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      : new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

  const filteredRoommates = roommates
    .filter((r) => {
      if (selectedSchool && r.school !== selectedSchool) return false;
      if (selectedGender && r.gender !== selectedGender) return false;
      if (priceRange.min && r.budget < Number(priceRange.min)) return false;
      if (priceRange.max && r.budget > Number(priceRange.max)) return false;
      return true;
    })
    .sort((a, b) => sortOrder === 'newest'
      ? new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      : new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

  const filterInputClass = 'w-20 shrink-0 rounded-full border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-card-foreground outline-none focus:ring-2 focus:ring-ring';

  return (
    <div className="min-h-screen pb-20">
      <Seo
        title={activeTab === 'accommodation' ? 'Student Accommodation in Nigeria' : 'Find Student Roommates in Nigeria'}
        description={activeTab === 'accommodation' ? 'Browse approved, available off-campus student accommodation by institution, price and preference on CampusLink.' : 'Explore approved student roommate requests by institution, budget and preference on CampusLink.'}
        path={activeTab === 'accommodation' ? '/listings' : '/listings?tab=roommates'}
      />
      <SectionIllustration text="Find off-campus housing and roommates near your school."><HomeKeyArt /></SectionIllustration>
      <div className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-md px-4 pt-4 pb-3">
        <h1 className="text-lg font-bold text-foreground mb-3">Listings</h1>

        <div className="mb-3 flex gap-1 rounded-lg bg-muted p-1">
          {(['accommodation', 'roommates'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 rounded-md py-2 text-xs font-medium transition-colors ${
                activeTab === tab ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
              }`}
            >
              {tab === 'accommodation' ? 'Accommodation' : 'Roommates'}
            </button>
          ))}
        </div>

        <FilterBar
          selectedSchool={selectedSchool}
          onSchoolChange={setSelectedSchool}
          selectedGender={selectedGender}
          onGenderChange={setSelectedGender}
        />

        <div className="mt-2 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
          <input type="number" placeholder="Min ₦" value={priceRange.min} onChange={(e) => setPriceRange({ ...priceRange, min: e.target.value })} className={filterInputClass} />
          <input type="number" placeholder="Max ₦" value={priceRange.max} onChange={(e) => setPriceRange({ ...priceRange, max: e.target.value })} className={filterInputClass} />
          <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')} className="shrink-0 rounded-full border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-card-foreground outline-none focus:ring-2 focus:ring-ring">
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
          </select>
        </div>
      </div>

      <div className="px-4 pt-4 space-y-3">
        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : activeTab === 'accommodation' ? (
          filteredListings.length > 0 ? (
            filteredListings.map((listing) => <ListingCard key={listing.id} listing={listing} />)
          ) : (
            <p className="py-12 text-center text-sm text-muted-foreground">No listings found</p>
          )
        ) : (
          filteredRoommates.length > 0 ? (
            filteredRoommates.map((r) => <RoommateCard key={r.id} request={r} />)
          ) : (
            <p className="py-12 text-center text-sm text-muted-foreground">No roommate requests found</p>
          )
        )}
      </div>

      <button
        aria-label="Add a listing"
        onClick={() => requireAuth(() => navigate('/create-listing'), '/create-listing', 'Log in or create a free account to add an accommodation or roommate listing.')}
        className="fixed bottom-20 right-4 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform active:scale-90"
      >
        <Plus className="h-6 w-6" />
      </button>
    </div>
  );
};

export default Listings;

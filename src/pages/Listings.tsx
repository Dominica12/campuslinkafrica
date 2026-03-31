import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { mockListings, mockRoommateRequests } from '@/lib/mock-data';
import ListingCard from '@/components/ListingCard';
import RoommateCard from '@/components/RoommateCard';
import FilterBar from '@/components/FilterBar';

const Listings = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'accommodation' | 'roommates'>(
    searchParams.get('tab') === 'roommates' ? 'roommates' : 'accommodation'
  );
  const [selectedSchool, setSelectedSchool] = useState('');
  const [selectedGender, setSelectedGender] = useState('');

  const filteredListings = mockListings.filter((l) => {
    if (selectedSchool && l.school !== selectedSchool) return false;
    if (selectedGender && l.genderPref !== selectedGender && l.genderPref !== 'any') return false;
    return true;
  });

  const filteredRoommates = mockRoommateRequests.filter((r) => {
    if (selectedSchool && r.school !== selectedSchool) return false;
    if (selectedGender && r.gender !== selectedGender) return false;
    return true;
  });

  return (
    <div className="min-h-screen pb-20">
      <div className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-md px-4 pt-12 pb-3">
        <h1 className="text-lg font-bold text-foreground mb-3">Listings</h1>

        <div className="mb-3 flex gap-1 rounded-lg bg-secondary p-1">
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
      </div>

      <div className="px-4 pt-4 space-y-3">
        {activeTab === 'accommodation' ? (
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

      {/* FAB */}
      <button
        onClick={() => navigate('/create-listing')}
        className="fixed bottom-20 right-4 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform active:scale-90"
      >
        <Plus className="h-6 w-6" />
      </button>
    </div>
  );
};

export default Listings;

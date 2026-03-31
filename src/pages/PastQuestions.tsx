import { useState } from 'react';
import { Upload } from 'lucide-react';
import { mockPastQuestions } from '@/lib/mock-data';
import PQCard from '@/components/PQCard';
import FilterBar from '@/components/FilterBar';

const PastQuestions = () => {
  const [selectedSchool, setSelectedSchool] = useState('');

  const filtered = mockPastQuestions.filter((pq) => {
    if (selectedSchool && pq.school !== selectedSchool) return false;
    return true;
  });

  return (
    <div className="min-h-screen pb-20">
      <div className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-md px-4 pt-12 pb-3">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-lg font-bold text-foreground">Past Questions</h1>
          <button className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-medium text-primary-foreground transition-transform active:scale-95">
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

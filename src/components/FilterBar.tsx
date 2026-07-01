import { institutionGroups } from '@/lib/institutions';

interface FilterBarProps {
  selectedSchool: string;
  onSchoolChange: (school: string) => void;
  selectedGender?: string;
  onGenderChange?: (gender: string) => void;
  showGender?: boolean;
}

const FilterBar = ({ selectedSchool, onSchoolChange, selectedGender, onGenderChange, showGender = true }: FilterBarProps) => {
  return (
    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
      <select
        value={selectedSchool}
        onChange={(e) => onSchoolChange(e.target.value)}
        className="shrink-0 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-card-foreground outline-none focus:ring-2 focus:ring-ring max-w-[70vw]"
      >
        <option value="">All Institutions</option>
        {institutionGroups.map((group) => (
          <optgroup key={group.label} label={group.label}>
            {group.items.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </optgroup>
        ))}
      </select>

      {showGender && onGenderChange && (
        <select
          value={selectedGender || ''}
          onChange={(e) => onGenderChange(e.target.value)}
          className="shrink-0 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-card-foreground outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">Any Gender</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
        </select>
      )}
    </div>
  );
};

export default FilterBar;

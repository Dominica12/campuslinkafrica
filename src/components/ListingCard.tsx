import { MapPin, School, Users, MessageCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { type Listing, formatNaira } from '@/lib/mock-data';

interface ListingCardProps {
  listing: Listing;
}

const ListingCard = ({ listing }: ListingCardProps) => {
  const navigate = useNavigate();

  const genderColors: Record<string, string> = {
    male: 'bg-blue-100 text-blue-700',
    female: 'bg-pink-100 text-pink-700',
    any: 'bg-secondary text-secondary-foreground',
  };

  return (
    <div
      onClick={() => navigate(`/listings/${listing.id}`)}
      className="animate-fade-in cursor-pointer rounded-lg border border-border bg-card p-4 shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="mb-3 flex items-start justify-between">
        <h3 className="text-sm font-semibold leading-tight text-card-foreground line-clamp-2 flex-1 pr-2">
          {listing.title}
        </h3>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${genderColors[listing.genderPref]}`}>
          {listing.genderPref === 'any' ? 'Any' : listing.genderPref}
        </span>
      </div>

      <div className="mb-3 space-y-1.5">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <School className="h-3.5 w-3.5" />
          <span className="truncate">{listing.school}</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <MapPin className="h-3.5 w-3.5" />
          <span className="truncate">{listing.location}</span>
        </div>
        <div className="text-[10px] text-muted-foreground">
          Posted: {new Date(listing.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <span className="text-base font-bold text-primary">{formatNaira(listing.price)}</span>
          <span className="text-[10px] text-muted-foreground">/{listing.duration}</span>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            window.open(`https://wa.me/${listing.whatsapp.replace('+', '')}?text=Hi! I saw your listing "${listing.title}" on CampusLink and I'm interested.`, '_blank');
          }}
          className="flex items-center gap-1 rounded-full bg-success px-3 py-1.5 text-xs font-medium text-success-foreground transition-transform active:scale-95"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          WhatsApp
        </button>
      </div>
    </div>
  );
};

export default ListingCard;

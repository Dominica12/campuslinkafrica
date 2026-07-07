import { useState } from 'react';
import { MapPin, School, MessageCircle, Flag } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { type Listing, formatNaira } from '@/lib/data';
import ReportDialog from '@/components/ReportDialog';

interface ListingCardProps {
  listing: Listing;
}

const ListingCard = ({ listing }: ListingCardProps) => {
  const navigate = useNavigate();
  const [reportOpen, setReportOpen] = useState(false);

  const genderColors: Record<string, string> = {
    male: 'bg-blue-100 text-blue-700',
    female: 'bg-pink-100 text-pink-700',
    any: 'bg-secondary text-secondary-foreground',
  };

  return (
    <>
      <div
        onClick={() => navigate(`/listings/${listing.id}`)}
        className="group animate-fade-in cursor-pointer rounded-2xl border border-border bg-card p-5 shadow-soft card-hover"
      >
        <div className="mb-3 flex items-start justify-between">
          <h3 className="text-sm font-semibold leading-tight text-card-foreground line-clamp-2 flex-1 pr-2 group-hover:text-primary transition-colors">
            {listing.title}
          </h3>
          <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${genderColors[listing.genderPref]}`}>
            {listing.genderPref === 'any' ? 'Any' : listing.genderPref}
          </span>
        </div>

        <div className="mb-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <School className="h-3.5 w-3.5 text-primary/70" />
            <span className="truncate">{listing.school}</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 text-primary/70" />
            <span className="truncate">{listing.location}</span>
          </div>
          <div className="text-[10px] text-muted-foreground/80">
            Posted: {new Date(listing.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-border/60 pt-3">
          <div>
            <span className="text-lg font-extrabold gradient-text">{formatNaira(listing.price)}</span>
            <span className="text-[10px] text-muted-foreground">/{listing.duration}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={(e) => { e.stopPropagation(); setReportOpen(true); }}
              className="rounded-full p-2 text-muted-foreground transition-colors hover:text-destructive hover:bg-destructive/10"
              title="Report listing"
              aria-label="Report listing"
            >
              <Flag className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                window.open(`https://wa.me/${listing.whatsapp.replace('+', '')}?text=Hi! I saw your listing "${listing.title}" on CampusLink and I'm interested.`, '_blank');
              }}
              className="flex items-center gap-1 rounded-full bg-success px-3.5 py-1.5 text-xs font-semibold text-success-foreground shadow-soft transition-all hover:scale-105 hover:shadow-md active:scale-95"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp
            </button>
          </div>
        </div>
      </div>

      <ReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        target={{
          type: 'listing',
          targetId: listing.id,
          targetName: listing.title,
          reportedUser: {
            name: 'Listing owner',
            email: 'unknown@campuslink.ng',
            phone: listing.whatsapp,
            school: listing.school,
          },
          relatedContent: {
            price: formatNaira(listing.price),
            location: listing.location,
            contentDescription: listing.description,
          },
        }}
      />
    </>
  );
};

export default ListingCard;

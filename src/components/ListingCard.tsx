import { useState } from 'react';
import { MapPin, School, MessageCircle, Flag } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { type Listing, formatNaira } from '@/lib/data';
import ReportDialog from '@/components/ReportDialog';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { useListingContact } from '@/hooks/useListingContact';

interface ListingCardProps {
  listing: Listing;
}

const ListingCard = ({ listing }: ListingCardProps) => {
  const navigate = useNavigate();
  const requireAuth = useRequireAuth();
  const contactListing = useListingContact();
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
          <div className="flex items-center gap-1.5">
            <button
              onClick={(e) => { e.stopPropagation(); requireAuth(() => setReportOpen(true), `/listings/${listing.id}`, 'Log in or create an account to report this listing.'); }}
              className="rounded-full p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
              title="Report listing"
              aria-label="Report listing"
            >
              <Flag className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                requireAuth(() => void contactListing(listing.id, listing.title), `/listings/${listing.id}`, 'Log in or create a free account to view contact options and message this lister on WhatsApp.');
              }}
              className="flex items-center gap-1 rounded-full bg-success px-3 py-1.5 text-xs font-medium text-success-foreground transition-transform active:scale-95"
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

import { useState } from 'react';
import { School, Wallet, MessageCircle, Flag } from 'lucide-react';
import { type RoommateRequest, formatNaira } from '@/lib/data';
import ReportDialog from '@/components/ReportDialog';
import { useNavigate } from 'react-router-dom';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { useListingContact } from '@/hooks/useListingContact';

interface RoommateCardProps {
  request: RoommateRequest;
}

const RoommateCard = ({ request }: RoommateCardProps) => {
  const navigate = useNavigate();
  const requireAuth = useRequireAuth();
  const contactListing = useListingContact();
  const [reportOpen, setReportOpen] = useState(false);

  return (
    <>
      <div onClick={() => navigate(`/listings/${request.id}`)} className="animate-fade-in cursor-pointer rounded-lg border border-border bg-card p-4 shadow-sm">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
              request.gender === 'female' ? 'bg-pink-100 text-pink-700' : 'bg-blue-100 text-blue-700'
            }`}>
              {request.gender}
            </span>
            <span className="text-[10px] text-muted-foreground">
              {new Date(request.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}
            </span>
          </div>
          <button
            onClick={(e) => { e.stopPropagation(); requireAuth(() => setReportOpen(true), `/listings/${request.id}`, 'Log in or create an account to report this roommate request.'); }}
            className="rounded-full p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            title="Report roommate request"
            aria-label="Report"
          >
            <Flag className="h-3.5 w-3.5" />
          </button>
        </div>

        <p className="mb-3 text-sm text-card-foreground leading-relaxed">{request.preferences}</p>

        <div className="mb-3 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <School className="h-3.5 w-3.5" />
            <span>{request.school}</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Wallet className="h-3.5 w-3.5" />
            <span>Budget: {formatNaira(request.budget)}</span>
          </div>
        </div>

        <button
          onClick={(e) => { e.stopPropagation(); requireAuth(() => void contactListing(request.id, `Roommate request at ${request.school}`, true), `/listings/${request.id}`, 'Log in or create a free account to view contact options and message this student on WhatsApp.'); }}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-success py-2.5 text-sm font-medium text-success-foreground transition-transform active:scale-[0.98]"
        >
          <MessageCircle className="h-4 w-4" />
          Contact on WhatsApp
        </button>
      </div>

      <ReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        target={{
          type: 'roommate',
          targetId: request.id,
          targetName: `Roommate request • ${request.school}`,
          reportedUser: {
            name: 'Roommate seeker',
            email: 'unknown@campuslink.ng',
            phone: request.whatsapp,
            school: request.school,
          },
          relatedContent: {
            price: formatNaira(request.budget),
            location: request.school,
            contentDescription: request.preferences,
          },
        }}
      />
    </>
  );
};

export default RoommateCard;

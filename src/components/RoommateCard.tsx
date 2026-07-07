import { useState } from 'react';
import { School, Wallet, MessageCircle, Flag } from 'lucide-react';
import { type RoommateRequest, formatNaira } from '@/lib/data';
import ReportDialog from '@/components/ReportDialog';

interface RoommateCardProps {
  request: RoommateRequest;
}

const RoommateCard = ({ request }: RoommateCardProps) => {
  const [reportOpen, setReportOpen] = useState(false);

  return (
    <>
      <div className="animate-fade-in rounded-2xl border border-border bg-card p-5 shadow-soft card-hover">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
              request.gender === 'female' ? 'bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300' : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
            }`}>
              {request.gender}
            </span>
            <span className="text-[10px] text-muted-foreground">
              {new Date(request.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}
            </span>
          </div>
          <button
            onClick={() => setReportOpen(true)}
            className="rounded-full p-1.5 text-muted-foreground transition-colors hover:text-destructive hover:bg-destructive/10"
            title="Report roommate request"
            aria-label="Report"
          >
            <Flag className="h-3.5 w-3.5" />
          </button>
        </div>

        <p className="mb-4 text-sm text-card-foreground leading-relaxed">{request.preferences}</p>

        <div className="mb-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <School className="h-3.5 w-3.5 text-primary/70" />
            <span>{request.school}</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Wallet className="h-3.5 w-3.5 text-primary/70" />
            <span>Budget: {formatNaira(request.budget)}</span>
          </div>
        </div>

        <button
          onClick={() => window.open(`https://wa.me/${request.whatsapp.replace('+', '')}?text=Hi! I saw your roommate request on CampusLink and I'm interested.`, '_blank')}
          className="btn-shine flex w-full items-center justify-center gap-1.5 rounded-xl bg-success py-2.5 text-sm font-semibold text-success-foreground shadow-soft transition-transform hover:scale-[1.02] active:scale-[0.98]"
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

import { School, Wallet, MessageCircle } from 'lucide-react';
import { type RoommateRequest, formatNaira } from '@/lib/mock-data';

interface RoommateCardProps {
  request: RoommateRequest;
}

const RoommateCard = ({ request }: RoommateCardProps) => {
  return (
    <div className="animate-fade-in rounded-lg border border-border bg-card p-4 shadow-sm">
      <div className="mb-2 flex items-center gap-2">
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
          request.gender === 'female' ? 'bg-pink-100 text-pink-700' : 'bg-blue-100 text-blue-700'
        }`}>
          {request.gender}
        </span>
        <span className="text-[10px] text-muted-foreground">
          {new Date(request.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}
        </span>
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
        onClick={() => window.open(`https://wa.me/${request.whatsapp.replace('+', '')}?text=Hi! I saw your roommate request on CampusLink and I'm interested.`, '_blank')}
        className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-success py-2.5 text-sm font-medium text-success-foreground transition-transform active:scale-[0.98]"
      >
        <MessageCircle className="h-4 w-4" />
        Contact on WhatsApp
      </button>
    </div>
  );
};

export default RoommateCard;

import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, School, Users, Calendar, Flag, MessageCircle, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { mapListing, formatNaira, type Listing } from '@/lib/data';
import ReportDialog from '@/components/ReportDialog';
import ListingComments from '@/components/ListingComments';
import Seo from '@/components/Seo';
import { useAuth } from '@/contexts/AuthContext';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { breadcrumbSchema, truncateDescription } from '@/lib/seo';
import { useListingContact } from '@/hooks/useListingContact';

const ListingDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const requireAuth = useRequireAuth();
  const contactListing = useListingContact();
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [reportOpen, setReportOpen] = useState(false);
  const [imgIdx, setImgIdx] = useState(0);

  useEffect(() => {
    if (!id || authLoading) return;
    setLoading(true);
    (async () => {
      const { data } = isAuthenticated
        ? await supabase.from('listings').select('*').eq('id', id).maybeSingle()
        : await supabase.from('public_listings').select('*').eq('id', id).maybeSingle();
      setListing(data ? mapListing(data) : null);
      setLoading(false);
    })();
  }, [id, authLoading, isAuthenticated]);

  if (loading || authLoading) {
    return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;
  }
  if (!listing) {
    return <div className="flex min-h-screen items-center justify-center"><Seo title="Listing Unavailable" description="This CampusLink listing is unavailable, expired or not approved for public viewing." path={`/listings/${id ?? ''}`} robots="noindex,nofollow" /><p className="text-muted-foreground">This listing is unavailable or has expired.</p></div>;
  }

  return (
    <div className="min-h-screen pb-24">
      <Seo
        title={`${listing.title} — ${listing.school}`}
        description={truncateDescription(listing.description || `${listing.type === 'roommate' ? 'Roommate request' : 'Student accommodation'} near ${listing.school}, priced at ${formatNaira(listing.price)}.`)}
        path={`/listings/${listing.id}`}
        image={listing.images[0]}
        robots={listing.status === 'approved' && listing.available && listing.expiresAt && new Date(listing.expiresAt) > new Date() ? 'index,follow' : 'noindex,nofollow'}
        jsonLd={breadcrumbSchema([{ name: 'Listings', path: '/listings' }, { name: listing.title, path: `/listings/${listing.id}` }])}
      />
      <div className="sticky top-0 z-40 flex items-center gap-3 border-b border-border bg-card/95 px-4 py-3 backdrop-blur-md pt-12">
        <button onClick={() => navigate(-1)} className="rounded-full p-1.5 transition-colors hover:bg-secondary">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-sm font-semibold text-foreground truncate">{listing.title}</h1>
      </div>

      <div className="aspect-video w-full bg-secondary flex items-center justify-center overflow-hidden">
        {listing.images.length > 0 ? (
          <img src={listing.images[imgIdx]} alt={listing.title} className="h-full w-full object-cover" />
        ) : (
          <span className="text-sm text-muted-foreground">No images</span>
        )}
      </div>
      {listing.images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto px-4 py-2">
          {listing.images.map((src, i) => (
            <button key={i} onClick={() => setImgIdx(i)} className={`h-14 w-14 shrink-0 overflow-hidden rounded-md border-2 ${i === imgIdx ? 'border-primary' : 'border-transparent'}`}>
              <img src={src} alt={`${listing.title} — image ${i + 1}`} className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      <div className="px-4 pt-4">
        <h2 className="text-lg font-bold text-foreground">{listing.title}</h2>

        <div className="mt-2 flex items-baseline gap-1">
          <span className="text-xl font-bold text-primary">{formatNaira(listing.price)}</span>
          {listing.duration && <span className="text-sm text-muted-foreground">/{listing.duration}</span>}
        </div>

        <div className="mt-4 space-y-2.5">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <School className="h-4 w-4" /><span>{listing.school}</span>
          </div>
          {listing.location && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4" /><span>{listing.location}</span>
            </div>
          )}
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Users className="h-4 w-4" /><span>Preferred: {listing.genderPref}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span>Posted {new Date(listing.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
          </div>
        </div>

        {listing.description && (
          <div className="mt-6">
            <h3 className="text-sm font-semibold text-foreground mb-2">Description</h3>
            <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-line">{listing.description}</p>
          </div>
        )}

        <button onClick={() => requireAuth(() => setReportOpen(true), `/listings/${listing.id}`, 'Log in or create an account to report this listing.')} className="mt-4 flex items-center gap-1.5 text-xs text-destructive font-medium hover:underline">
          <Flag className="h-3.5 w-3.5" /> Report this listing
        </button>

        {isAuthenticated ? <ListingComments listingId={listing.id} listingTitle={listing.title} school={listing.school} /> : <p className="mt-6 rounded-lg border border-border bg-card p-4 text-xs text-muted-foreground">Log in to ask questions, read comments or report this listing. Contact details stay private until you sign in.</p>}
      </div>

      <ReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        target={{
          type: listing.type === 'roommate' ? 'roommate' : 'listing',
          targetId: listing.id,
          targetName: listing.title,
          reportedUser: { name: 'Listing owner', email: 'unknown@campuslink.ng', phone: listing.whatsapp, school: listing.school },
          relatedContent: {
            images: listing.images,
            price: formatNaira(listing.price),
            location: listing.location,
            contentDescription: listing.description,
          },
        }}
      />

      <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-card p-4 safe-area-bottom">
        <button
          onClick={() => requireAuth(() => void contactListing(listing.id, listing.title, listing.type === 'roommate'), `/listings/${listing.id}`, 'Log in or create a free account to view contact options and message this lister on WhatsApp.')}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-success py-3.5 text-sm font-semibold text-success-foreground transition-transform active:scale-[0.98]"
        >
          <MessageCircle className="h-5 w-5" /> Contact on WhatsApp
        </button>
      </div>
    </div>
  );
};

export default ListingDetail;

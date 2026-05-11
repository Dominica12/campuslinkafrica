// Shared constants & helpers for the live app.
// Replaces the old mock-data.ts (which seeded fake demo content).

export const nigerianSchools = [
  'University of Lagos',
  'University of Ibadan',
  'Obafemi Awolowo University',
  'University of Benin',
  'University of Nigeria, Nsukka',
  'Ahmadu Bello University',
  'University of Ilorin',
  'Federal University of Technology, Akure',
  'Lagos State University',
  'Covenant University',
];

export const formatNaira = (amount: number) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
  }).format(amount || 0);

// ---------- Domain types (mirror Supabase rows, camelCase for UI) ----------
export interface Listing {
  id: string;
  userId: string;
  type: 'accommodation' | 'roommate';
  title: string;
  school: string;
  location: string;
  price: number;
  duration: string;
  genderPref: 'male' | 'female' | 'any';
  images: string[];
  whatsapp: string;
  altPhone?: string | null;
  description: string;
  status: 'pending' | 'approved' | 'rejected';
  available: boolean;
  createdAt: string;
}

export interface RoommateRequest {
  id: string;
  userId: string;
  school: string;
  budget: number;
  gender: 'male' | 'female';
  preferences: string;
  whatsapp: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface PastQuestion {
  id: string;
  userId: string;
  school: string;
  course: string;
  year: string;
  price: number;
  filePath: string;
  uploaderName: string;
  downloads: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface Purchase {
  id: string;
  userId: string;
  pqId: string;
  pqCourse: string;
  pqSchool: string;
  pqYear: string;
  price: number;
  uploaderName: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  proofPath: string;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  rejectedReason?: string | null;
  downloadToken?: string | null;
  approvedAt?: string | null;
  createdAt: string;
}

export interface Report {
  id: string;
  reporterId: string;
  type: 'listing' | 'roommate' | 'past-question' | 'user';
  targetId: string;
  targetName: string;
  reason: string;
  description: string;
  status: 'pending' | 'resolved';
  adminNotes: string[];
  reportedUser: { name: string; email: string; phone: string; school: string } | null;
  relatedContent: {
    images?: string[];
    price?: string;
    location?: string;
    contentDescription?: string;
    fileName?: string;
    course?: string;
  } | null;
  reporterName: string;
  reporterEmail: string;
  reporterPhone: string;
  createdAt: string;
}

// Commission helpers (20% platform / 80% seller)
export const COMMISSION_RATE = 0.2;
export const sellerEarnings = (price: number, downloads: number) =>
  Math.round(price * downloads * (1 - COMMISSION_RATE));
export const platformEarnings = (price: number, downloads: number) =>
  Math.round(price * downloads * COMMISSION_RATE);

// Bank details for payment instructions (placeholder until admin settings UI)
export const PLATFORM_BANK = {
  accountName: 'CampusLink Africa Ltd',
  accountNumber: '0123456789',
  bankName: 'Guaranty Trust Bank (GTBank)',
};

// ---------- Row → object mappers ----------
type AnyRow = Record<string, unknown>;

export const mapListing = (r: AnyRow): Listing => ({
  id: r.id as string,
  userId: r.user_id as string,
  type: r.type as Listing['type'],
  title: r.title as string,
  school: r.school as string,
  location: (r.location as string) ?? '',
  price: Number(r.price ?? 0),
  duration: (r.duration as string) ?? '',
  genderPref: r.gender_pref as Listing['genderPref'],
  images: (r.images as string[]) ?? [],
  whatsapp: r.whatsapp as string,
  altPhone: (r.alt_phone as string) ?? null,
  description: (r.description as string) ?? '',
  status: r.status as Listing['status'],
  available: Boolean(r.available),
  createdAt: r.created_at as string,
});

// Roommate listings are stored in the same `listings` table (type='roommate').
// We project them to the RoommateRequest shape used by existing UI.
export const mapRoommate = (r: AnyRow): RoommateRequest => ({
  id: r.id as string,
  userId: r.user_id as string,
  school: r.school as string,
  budget: Number(r.price ?? 0),
  gender: (r.gender_pref === 'female' ? 'female' : 'male') as RoommateRequest['gender'],
  preferences: (r.description as string) ?? '',
  whatsapp: r.whatsapp as string,
  status: r.status as RoommateRequest['status'],
  createdAt: r.created_at as string,
});

export const mapPQ = (r: AnyRow): PastQuestion => ({
  id: r.id as string,
  userId: r.user_id as string,
  school: r.school as string,
  course: r.course as string,
  year: r.year as string,
  price: Number(r.price ?? 0),
  filePath: r.file_path as string,
  uploaderName: r.uploader_name as string,
  downloads: Number(r.downloads ?? 0),
  status: r.status as PastQuestion['status'],
  createdAt: r.created_at as string,
});

export const mapPurchase = (r: AnyRow): Purchase => ({
  id: r.id as string,
  userId: r.user_id as string,
  pqId: r.pq_id as string,
  pqCourse: r.pq_course as string,
  pqSchool: r.pq_school as string,
  pqYear: r.pq_year as string,
  price: Number(r.price ?? 0),
  uploaderName: r.uploader_name as string,
  buyerName: r.buyer_name as string,
  buyerEmail: r.buyer_email as string,
  buyerPhone: r.buyer_phone as string,
  proofPath: r.proof_path as string,
  status: r.status as Purchase['status'],
  rejectedReason: (r.rejected_reason as string) ?? null,
  downloadToken: (r.download_token as string) ?? null,
  approvedAt: (r.approved_at as string) ?? null,
  createdAt: r.created_at as string,
});

export const mapReport = (r: AnyRow): Report => ({
  id: r.id as string,
  reporterId: r.reporter_id as string,
  type: r.type as Report['type'],
  targetId: r.target_id as string,
  targetName: r.target_name as string,
  reason: r.reason as string,
  description: r.description as string,
  status: r.status as Report['status'],
  adminNotes: (r.admin_notes as string[]) ?? [],
  reportedUser: (r.reported_user as Report['reportedUser']) ?? null,
  relatedContent: (r.related_content as Report['relatedContent']) ?? null,
  reporterName: r.reporter_name as string,
  reporterEmail: r.reporter_email as string,
  reporterPhone: r.reporter_phone as string,
  createdAt: r.created_at as string,
});

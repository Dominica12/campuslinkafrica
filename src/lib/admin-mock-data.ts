export interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  school: string;
  joinedAt: string;
  status: 'active' | 'suspended';
  listingsCount: number;
  uploadsCount: number;
}

export interface AdminReport {
  id: string;
  type: 'listing' | 'roommate' | 'user' | 'past-question';
  targetId: string;
  targetName: string;
  reason: string;
  description: string;
  reportedBy: string;
  reporterEmail: string;
  reporterPhone: string;
  date: string;
  status: 'pending' | 'resolved';
  adminNotes: string[];
  // reported user details
  reportedUser: {
    name: string;
    email: string;
    phone: string;
    school: string;
  };
  // related content
  relatedContent?: {
    images?: string[];
    price?: string;
    location?: string;
    contentDescription?: string;
    fileName?: string;
    course?: string;
  };
}

export const mockAdminUsers: AdminUser[] = [
  { id: '1', name: 'Adaeze Okafor', email: 'adaeze@gmail.com', phone: '+2348012345678', school: 'University of Lagos', joinedAt: '2026-01-15', status: 'active', listingsCount: 3, uploadsCount: 2 },
  { id: '2', name: 'Chidi Eze', email: 'chidi@gmail.com', phone: '+2348055555555', school: 'University of Lagos', joinedAt: '2026-02-10', status: 'active', listingsCount: 1, uploadsCount: 5 },
  { id: '3', name: 'Fatima Bello', email: 'fatima@gmail.com', phone: '+2348099999999', school: 'Obafemi Awolowo University', joinedAt: '2026-02-20', status: 'active', listingsCount: 0, uploadsCount: 3 },
  { id: '4', name: 'Tunde Ajayi', email: 'tunde@gmail.com', phone: '+2348077777777', school: 'University of Ibadan', joinedAt: '2026-03-01', status: 'suspended', listingsCount: 2, uploadsCount: 1 },
  { id: '5', name: 'Ngozi Nwankwo', email: 'ngozi@gmail.com', phone: '+2348033333333', school: 'University of Benin', joinedAt: '2026-03-10', status: 'active', listingsCount: 4, uploadsCount: 0 },
];

export const mockAdminReports: AdminReport[] = [
  {
    id: '1',
    type: 'listing',
    targetId: '1',
    targetName: 'Spacious Self-Con Near UNILAG Gate',
    reason: 'Suspicious pricing',
    description: 'The price listed is far too low for the area. I believe the images are stolen from another website and the listing is a scam designed to collect deposits from desperate students.',
    reportedBy: 'Adaeze Okafor',
    reporterEmail: 'adaeze@gmail.com',
    reporterPhone: '+2348012345678',
    date: '2026-03-28T14:32:00',
    status: 'pending',
    adminNotes: [],
    reportedUser: { name: 'Tunde Ajayi', email: 'tunde@gmail.com', phone: '+2348077777777', school: 'University of Ibadan' },
    relatedContent: {
      images: ['/placeholder.svg', '/placeholder.svg'],
      price: '₦35,000/yr',
      location: 'Akoka, Lagos',
      contentDescription: 'Spacious self-contained apartment near UNILAG main gate. Tiled floors, good water supply, and 24hr security.',
    },
  },
  {
    id: '2',
    type: 'user',
    targetId: '4',
    targetName: 'Tunde Ajayi',
    reason: 'Fake listings',
    description: 'This user has been posting multiple fake listings with stolen images. Several students have reported being asked for advance payments before any viewing. Please investigate and take action.',
    reportedBy: 'Chidi Eze',
    reporterEmail: 'chidi@gmail.com',
    reporterPhone: '+2348055555555',
    date: '2026-03-25T09:15:00',
    status: 'pending',
    adminNotes: [],
    reportedUser: { name: 'Tunde Ajayi', email: 'tunde@gmail.com', phone: '+2348077777777', school: 'University of Ibadan' },
  },
  {
    id: '3',
    type: 'listing',
    targetId: '2',
    targetName: '2-Bedroom Flat Near OAU Campus',
    reason: 'Misleading images',
    description: 'The photos shown in the listing do not match the actual property. I visited the location and the room is in a terrible condition. The images appear to be from a different property entirely.',
    reportedBy: 'Fatima Bello',
    reporterEmail: 'fatima@gmail.com',
    reporterPhone: '+2348099999999',
    date: '2026-03-22T16:45:00',
    status: 'resolved',
    adminNotes: ['Reviewed images — confirmed mismatch. Listing removed and user warned.'],
    reportedUser: { name: 'Ngozi Nwankwo', email: 'ngozi@gmail.com', phone: '+2348033333333', school: 'University of Benin' },
    relatedContent: {
      images: ['/placeholder.svg'],
      price: '₦120,000/yr',
      location: 'Ife, Osun State',
      contentDescription: '2-bedroom flat with en-suite bathrooms, close to OAU campus gate.',
    },
  },
  {
    id: '4',
    type: 'past-question',
    targetId: '10',
    targetName: 'CHM 101 Past Questions',
    reason: 'Wrong content',
    description: 'The uploaded PDF is not for CHM 101. It appears to be random pages scanned together with no relevance to the course. The uploader is likely trying to make money from fake uploads.',
    reportedBy: 'Fatima Bello',
    reporterEmail: 'fatima@gmail.com',
    reporterPhone: '+2348099999999',
    date: '2026-03-30T11:20:00',
    status: 'pending',
    adminNotes: [],
    reportedUser: { name: 'Chidi Eze', email: 'chidi@gmail.com', phone: '+2348055555555', school: 'University of Lagos' },
    relatedContent: {
      fileName: 'CHM101_PQ_2025.pdf',
      course: 'CHM 101 — Introductory Chemistry',
      price: '₦500',
    },
  },
  {
    id: '5',
    type: 'roommate',
    targetId: '7',
    targetName: 'Looking for Female Roommate near UNIBEN',
    reason: 'Inappropriate content',
    description: 'The listing description contains inappropriate language and requirements that violate community guidelines. It also discriminates based on religion.',
    reportedBy: 'Ngozi Nwankwo',
    reporterEmail: 'ngozi@gmail.com',
    reporterPhone: '+2348033333333',
    date: '2026-03-31T08:05:00',
    status: 'pending',
    adminNotes: [],
    reportedUser: { name: 'Adaeze Okafor', email: 'adaeze@gmail.com', phone: '+2348012345678', school: 'University of Lagos' },
    relatedContent: {
      price: '₦45,000/yr (shared)',
      location: 'Ugbowo, Benin City',
      contentDescription: 'Looking for a quiet female roommate to share a 2-bedroom flat near UNIBEN main campus.',
    },
  },
];

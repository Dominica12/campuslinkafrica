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
  description: string;
  createdAt: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface RoommateRequest {
  id: string;
  userId: string;
  school: string;
  budget: number;
  gender: 'male' | 'female';
  preferences: string;
  whatsapp: string;
  createdAt: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface PastQuestion {
  id: string;
  userId: string;
  school: string;
  course: string;
  year: string;
  price: number;
  fileUrl: string;
  status: 'pending' | 'approved' | 'rejected';
  downloads: number;
  createdAt: string;
  uploaderName: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  school: string;
  gender: 'male' | 'female';
  walletBalance: number;
  totalEarnings: number;
  totalDownloads: number;
}

export const mockUser: UserProfile = {
  id: '1',
  name: 'Adaeze Okafor',
  email: 'adaeze@gmail.com',
  phone: '+2348012345678',
  school: 'University of Lagos',
  gender: 'female',
  walletBalance: 4500,
  totalEarnings: 12000,
  totalDownloads: 8,
};

export const mockListings: Listing[] = [
  {
    id: '1',
    userId: '2',
    type: 'accommodation',
    title: 'Spacious Self-Con Near UNILAG Gate',
    school: 'University of Lagos',
    location: 'Akoka, Yaba',
    price: 250000,
    duration: 'per year',
    genderPref: 'female',
    images: [],
    whatsapp: '+2348012345678',
    description: 'Clean, spacious self-contained apartment. 5 minutes walk to UNILAG main gate. Constant water supply, prepaid meter. Suitable for serious female students.',
    createdAt: '2026-03-28',
    status: 'approved',
  },
  {
    id: '2',
    userId: '3',
    type: 'accommodation',
    title: '2-Bedroom Flat Near OAU Campus',
    school: 'Obafemi Awolowo University',
    location: 'Ife, Osun State',
    price: 180000,
    duration: 'per year',
    genderPref: 'any',
    images: [],
    whatsapp: '+2348098765432',
    description: 'Well-furnished 2-bedroom flat. Close to OAU campus. Good road network, 24/7 security. Perfect for students who want privacy.',
    createdAt: '2026-03-25',
    status: 'approved',
  },
  {
    id: '3',
    userId: '4',
    type: 'accommodation',
    title: 'Room & Parlour at UI Area',
    school: 'University of Ibadan',
    location: 'Agbowo, Ibadan',
    price: 150000,
    duration: 'per year',
    genderPref: 'male',
    images: [],
    whatsapp: '+2348055555555',
    description: 'Affordable room and parlour self-contain at Agbowo. Walking distance to UI. Suitable for male students.',
    createdAt: '2026-03-20',
    status: 'approved',
  },
];

export const mockRoommateRequests: RoommateRequest[] = [
  {
    id: '1',
    userId: '5',
    school: 'University of Lagos',
    budget: 100000,
    gender: 'female',
    preferences: 'Looking for a quiet, clean female roommate. No late-night visitors. Must be a student.',
    whatsapp: '+2348011111111',
    createdAt: '2026-03-27',
    status: 'approved',
  },
  {
    id: '2',
    userId: '6',
    school: 'University of Benin',
    budget: 80000,
    gender: 'male',
    preferences: 'Need a roommate for a 2-bed flat near campus. Preferably a 300-level student or above.',
    whatsapp: '+2348022222222',
    createdAt: '2026-03-26',
    status: 'approved',
  },
];

export const mockPastQuestions: PastQuestion[] = [
  {
    id: '1',
    userId: '7',
    school: 'University of Lagos',
    course: 'Introduction to Computer Science (CSC 101)',
    year: '2024/2025',
    price: 1500,
    fileUrl: '#',
    status: 'approved',
    downloads: 45,
    createdAt: '2026-03-15',
    uploaderName: 'Chidi Eze',
  },
  {
    id: '2',
    userId: '8',
    school: 'University of Lagos',
    course: 'Engineering Mathematics I (MTH 101)',
    year: '2023/2024',
    price: 1000,
    fileUrl: '#',
    status: 'approved',
    downloads: 120,
    createdAt: '2026-03-10',
    uploaderName: 'Fatima Bello',
  },
  {
    id: '3',
    userId: '9',
    school: 'Obafemi Awolowo University',
    course: 'Anatomy (ANA 201)',
    year: '2024/2025',
    price: 2000,
    fileUrl: '#',
    status: 'approved',
    downloads: 30,
    createdAt: '2026-03-05',
    uploaderName: 'Tunde Ajayi',
  },
];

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

export const formatNaira = (amount: number) => {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
  }).format(amount);
};

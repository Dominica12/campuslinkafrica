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
  type: 'listing' | 'user';
  targetId: string;
  targetName: string;
  reason: string;
  reportedBy: string;
  date: string;
  status: 'pending' | 'resolved';
}

export const mockAdminUsers: AdminUser[] = [
  { id: '1', name: 'Adaeze Okafor', email: 'adaeze@gmail.com', phone: '+2348012345678', school: 'University of Lagos', joinedAt: '2026-01-15', status: 'active', listingsCount: 3, uploadsCount: 2 },
  { id: '2', name: 'Chidi Eze', email: 'chidi@gmail.com', phone: '+2348055555555', school: 'University of Lagos', joinedAt: '2026-02-10', status: 'active', listingsCount: 1, uploadsCount: 5 },
  { id: '3', name: 'Fatima Bello', email: 'fatima@gmail.com', phone: '+2348099999999', school: 'Obafemi Awolowo University', joinedAt: '2026-02-20', status: 'active', listingsCount: 0, uploadsCount: 3 },
  { id: '4', name: 'Tunde Ajayi', email: 'tunde@gmail.com', phone: '+2348077777777', school: 'University of Ibadan', joinedAt: '2026-03-01', status: 'suspended', listingsCount: 2, uploadsCount: 1 },
  { id: '5', name: 'Ngozi Nwankwo', email: 'ngozi@gmail.com', phone: '+2348033333333', school: 'University of Benin', joinedAt: '2026-03-10', status: 'active', listingsCount: 4, uploadsCount: 0 },
];

export const mockAdminReports: AdminReport[] = [
  { id: '1', type: 'listing', targetId: '1', targetName: 'Spacious Self-Con Near UNILAG Gate', reason: 'Suspicious pricing, may be a scam', reportedBy: 'Adaeze Okafor', date: '2026-03-28', status: 'pending' },
  { id: '2', type: 'user', targetId: '4', targetName: 'Tunde Ajayi', reason: 'Posting fake listings repeatedly', reportedBy: 'Chidi Eze', date: '2026-03-25', status: 'pending' },
  { id: '3', type: 'listing', targetId: '2', targetName: '2-Bedroom Flat Near OAU Campus', reason: 'Misleading images — photos not of actual property', reportedBy: 'Fatima Bello', date: '2026-03-22', status: 'resolved' },
];

import { LayoutDashboard, Building2, FileText, Users, Flag, LogOut, CreditCard, Wallet, BarChart3, BookOpen, LifeBuoy, Star, Inbox, Receipt, Ban, Undo2, GraduationCap, ClipboardList, UserCog, History, NotebookPen } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAdmin } from '@/contexts/AdminContext';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  useSidebar,
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { canOpenAdminPath } from '@/lib/adminAccess';
import campuslinkLogo from '@/assets/campuslink-logo.png';

const navItems = [
  { title: 'Dashboard', url: '/admin', icon: LayoutDashboard },
  { title: 'Analytics', url: '/admin/analytics', icon: BarChart3 },
  { title: 'Listings', url: '/admin/listings', icon: Building2 },
  { title: 'Pending Uploads', url: '/admin/pending-uploads', icon: Inbox },
  { title: 'Rejected Uploads', url: '/admin/rejected', icon: Ban },
  { title: 'Past Questions', url: '/admin/questions', icon: FileText },
  { title: 'Materials', url: '/admin/materials', icon: BookOpen },
  { title: 'Pending Payments', url: '/admin/payments', icon: CreditCard },
  { title: 'Listing Payments', url: '/admin/listing-payments', icon: Receipt },
  { title: 'Exam Prep Orders', url: '/admin/exam-orders', icon: ClipboardList },
  { title: 'Question Collections', url: '/admin/question-collections', icon: GraduationCap },
  { title: 'JAMB Novel Manager', url: '/admin/jamb-novel', icon: NotebookPen },
  { title: 'Refunds', url: '/admin/refunds', icon: Undo2 },
  { title: 'Payout Requests', url: '/admin/withdrawals', icon: Wallet },
  { title: 'Users', url: '/admin/users', icon: Users },
  { title: 'Reports', url: '/admin/reports', icon: Flag },
  { title: 'Reviews', url: '/admin/reviews', icon: Star },
  { title: 'Support', url: '/admin/support', icon: LifeBuoy },
  { title: 'Admin Accounts', url: '/admin/admin-accounts', icon: UserCog },
  { title: 'Activity Log', url: '/admin/activity-log', icon: History },
];

export default function AdminSidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { adminLogout, isSuperAdmin } = useAdmin();
  const { state } = useSidebar();
  const collapsed = state === 'collapsed';

  const isActive = (url: string) => location.pathname === url;

  const handleLogout = () => {
    adminLogout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="flex items-center gap-2 py-3">
            <img src={campuslinkLogo} alt="CampusLink" className="h-6 w-auto shrink-0" />
            {!collapsed && <span className="text-xs uppercase tracking-wider font-semibold">CampusLink Admin</span>}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.filter((i) => canOpenAdminPath(i.url, isSuperAdmin)).map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton asChild isActive={isActive(item.url)} tooltip={item.title}>
                    <button onClick={() => navigate(item.url)} className="flex items-center gap-2 w-full">
                      <item.icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span>{item.title}</span>}
                    </button>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <Button variant="ghost" size="sm" onClick={handleLogout} className="w-full justify-start gap-2 text-destructive hover:text-destructive">
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Logout</span>}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}

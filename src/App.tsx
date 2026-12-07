import { Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AdminProvider } from "@/contexts/AdminContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import AdminRoute from "@/components/AdminRoute";
import ProtectedRoute from "@/components/ProtectedRoute";
import LegacyNovelRedirect from "@/components/LegacyNovelRedirect";
import AdminLayout from "@/components/AdminLayout";
import PublicLayout from "@/components/PublicLayout";
import Faq from "./pages/Faq";
import BottomNav from "@/components/BottomNav";
import Index from "./pages/Index";
import Listings from "./pages/Listings";
import ListingDetail from "./pages/ListingDetail";
import PastQuestions from "./pages/PastQuestions";
import Profile from "./pages/Profile";
import Auth from "./pages/Auth";
import CreateListing from "./pages/CreateListing";
import AdminAccounts from './pages/AdminAccounts';
import AdminActivityLog from './pages/AdminActivityLog';
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import AdminListings from "./pages/AdminListings";
import AdminQuestions from "./pages/AdminQuestions";
import AdminUsers from "./pages/AdminUsers";
import AdminReports from "./pages/AdminReports";
import MyListings from "./pages/MyListings";
import MyUploads from "./pages/MyUploads";
import MyPurchases from "./pages/MyPurchases";
import BuyPastQuestion from "./pages/BuyPastQuestion";
import AdminPayments from "./pages/AdminPayments";
import AdminListingPayments from "./pages/AdminListingPayments";
import Transactions from "./pages/Transactions";
import Withdrawal from "./pages/Withdrawal";
import Notifications from "./pages/Notifications";
import AdminWithdrawals from "./pages/AdminWithdrawals";
import AdminAnalytics from "./pages/AdminAnalytics";
import About from "./pages/About";
import Materials from "./pages/Materials";
import MaterialDetail from "./pages/MaterialDetail";
import Support from "./pages/Support";
import AdminMaterials from "./pages/AdminMaterials";
import AdminPendingUploads from "./pages/AdminPendingUploads";
import AdminSupport from "./pages/AdminSupport";
import AdminReviews from "./pages/AdminReviews";
import AdminRejected from "./pages/AdminRejected";
import AdminRefunds from "./pages/AdminRefunds";
import NotFound from "./pages/NotFound";
import ExamPrep from "./pages/ExamPrep";
import ExamOrders from "./pages/ExamOrders";
import AdminExamOrders from "./pages/AdminExamOrders";
import AdminQuestionCollections from "./pages/AdminQuestionCollections";
import AdminCollectionQuestions from "./pages/AdminCollectionQuestions";
import AdminCollectionReferences from "./pages/AdminCollectionReferences";
import JambPractice from "./pages/JambPractice";
import JambPdfPreview from "./pages/JambPdfPreview";
import JambProgress from "./pages/JambProgress";
import JambNovel from "./pages/JambNovel";
import Novels from "./pages/Novels";
import PastQuestionDetail from "./pages/PastQuestionDetail";
import StoreProductDetail from "./pages/StoreProductDetail";
import AdminJambNovel from "./pages/AdminJambNovel";
import AdminNovelChapters from "./pages/AdminNovelChapters";
import AdminNovelQuestions from "./pages/AdminNovelQuestions";
import { usePageTracking } from "./hooks/usePageTracking";

const queryClient = new QueryClient();

const RouteTracker = () => {
  usePageTracking();
  return null;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
      <ThemeProvider>
      <AdminProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <RouteTracker />
          <Routes>
            {/* Public discovery routes: account actions still require login. */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Index />} />
              <Route path="/listings" element={<Listings />} />
              <Route path="/listings/:id" element={<ListingDetail />} />
              <Route path="/past-questions" element={<PastQuestions />} />
              <Route path="/past-questions/:id" element={<PastQuestionDetail />} />
              <Route path="/about" element={<About />} />
              <Route path="/materials" element={<Materials />} />
              <Route path="/materials/:id" element={<MaterialDetail />} />
              <Route path="/exam-prep" element={<ExamPrep />} />
              <Route path="/exam-prep/jamb" element={<ExamPrep exam="JAMB" />} />
              <Route path="/exam-prep/waec" element={<ExamPrep exam="WAEC" />} />
              <Route path="/store/:id" element={<StoreProductDetail />} />
              <Route path="/faq" element={<Faq />} />
            </Route>
            {/* Personal, payment and learning records always require login. */}
            <Route element={<ProtectedRoute><PublicLayout /></ProtectedRoute>}>
              <Route path="/profile" element={<Profile />} />
              <Route path="/create-listing" element={<CreateListing />} />
              <Route path="/my-listings" element={<MyListings />} />
              <Route path="/my-uploads" element={<MyUploads />} />
              <Route path="/my-purchases" element={<MyPurchases />} />
              <Route path="/buy/:id" element={<BuyPastQuestion />} />
              <Route path="/materials/:id/buy" element={<MaterialDetail checkout />} />
              <Route path="/transactions" element={<Transactions />} />
              <Route path="/withdrawal" element={<Withdrawal />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/support" element={<Support />} />
              <Route path="/jamb-practice" element={<JambPractice />} />
              <Route path="/jamb/progress" element={<JambProgress />} />
              <Route path="/waec/progress" element={<JambProgress exam="WAEC" />} />
              <Route path="/novels" element={<Novels />} />
              <Route path="/novels/:id" element={<JambNovel />} />
              <Route path="/jamb/novel" element={<LegacyNovelRedirect />} />
              <Route path="/jamb-preview/pdf" element={<JambPdfPreview />} />
              <Route path="/exam-orders" element={<ExamOrders />} />
              <Route path="/exam-orders/:id" element={<ExamOrders />} />
            </Route>

            {/* Auth (custom header) */}
            <Route path="/auth" element={<Auth />} />

            {/* Admin routes */}
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
              <Route index element={<AdminDashboard />} />
              <Route path="analytics" element={<AdminAnalytics />} />
              <Route path="listings" element={<AdminListings />} />
              <Route path="questions" element={<AdminQuestions />} />
              <Route path="pending-uploads" element={<AdminPendingUploads />} />
              <Route path="payments" element={<AdminPayments />} />
              <Route path="listing-payments" element={<AdminListingPayments />} />
              <Route path="withdrawals" element={<AdminWithdrawals />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="reports" element={<AdminReports />} />
              <Route path="materials" element={<AdminMaterials />} />
              <Route path="support" element={<AdminSupport />} />
              <Route path="reviews" element={<AdminReviews />} />
              <Route path="rejected" element={<AdminRejected />} />
              <Route path="refunds" element={<AdminRefunds />} />
              <Route path="exam-orders" element={<AdminExamOrders />} />
              <Route path="exam-products" element={<Navigate to="/admin/question-collections" replace />} />
              <Route path="question-collections" element={<AdminQuestionCollections />} />
              <Route path="question-collections/:id/questions" element={<AdminCollectionQuestions />} />
              <Route path="question-collections/:id/references" element={<AdminCollectionReferences />} />
              <Route path="jamb-novel" element={<AdminJambNovel />} />
              <Route path="jamb-novel/:id/chapters" element={<AdminNovelChapters />} />
              <Route path="jamb-novel/:id/questions" element={<AdminNovelQuestions />} />
              <Route path="admin-accounts" element={<AdminAccounts />} />
              <Route path="activity-log" element={<AdminActivityLog />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
          <BottomNav />
        </BrowserRouter>
      </AdminProvider>
      </ThemeProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

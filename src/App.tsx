import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import BottomNav from "@/components/BottomNav";
import Index from "./pages/Index";
import Listings from "./pages/Listings";
import ListingDetail from "./pages/ListingDetail";
import PastQuestions from "./pages/PastQuestions";
import Profile from "./pages/Profile";
import Auth from "./pages/Auth";
import CreateListing from "./pages/CreateListing";
import Admin from "./pages/Admin";
import MyListings from "./pages/MyListings";
import MyUploads from "./pages/MyUploads";
import Transactions from "./pages/Transactions";
import Withdrawal from "./pages/Withdrawal";
import About from "./pages/About";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/listings" element={<Listings />} />
          <Route path="/listings/:id" element={<ListingDetail />} />
          <Route path="/past-questions" element={<PastQuestions />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/create-listing" element={<CreateListing />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/my-listings" element={<MyListings />} />
          <Route path="/my-uploads" element={<MyUploads />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/withdrawal" element={<Withdrawal />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        <BottomNav />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/lib/auth";
import { ImpersonationBanner } from "@/components/layout/ImpersonationBanner";
import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard";
import { KYCApprovalCelebration } from "@/components/kyc/KYCApprovalCelebration";
import { PromoPopup } from "@/components/popups/PromoPopup";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import ResellersList from "./pages/users/ResellersList";
import CoursesList from "./pages/courses/CoursesList";
import CategoriesPage from "./pages/courses/CategoriesPage";
import ProductsPage from "./pages/products/ProductsPage";
import OrdersList from "./pages/orders/OrdersList";
import MySalesPage from "./pages/orders/MySalesPage";
import CommissionsList from "./pages/commissions/CommissionsList";
import PayoutsList from "./pages/payouts/PayoutsList";
import TransactionsList from "./pages/payouts/TransactionsList";
import ReportsPage from "./pages/reports/ReportsPage";
import TagsManagementPage from "./pages/settings/TagsManagementPage";
import SalesGeographyPage from "./pages/analytics/SalesGeographyPage";
import ReferralTrackingPage from "./pages/analytics/ReferralTrackingPage";
import LandingPage from "./pages/website/LandingPage";

import NotificationsPage from "./pages/notifications/NotificationsPage";
import SettingsPage from "./pages/settings/SettingsPage";
import AuditLogsPage from "./pages/settings/AuditLogsPage";
import BankAccountsPage from "./pages/kyc/BankAccountsPage";
import KYCVerificationPage from "./pages/kyc/KYCVerificationPage";
import ProfilePage from "./pages/profile/ProfilePage";
import SupportPage from "./pages/support/SupportPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={user ? <Navigate to="/dashboard" replace /> : <LandingPage />} />
      <Route path="/website" element={<Navigate to="/" replace />} />
      <Route path="/join" element={<Navigate to="/auth" replace />} />
      
      {/* Auth Route */}
      <Route path="/auth" element={user ? <Navigate to="/dashboard" replace /> : <Auth />} />
      
      {/* Protected Routes */}
      <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/users/resellers" element={<ProtectedRoute><ResellersList /></ProtectedRoute>} />
      <Route path="/courses" element={<ProtectedRoute><CoursesList /></ProtectedRoute>} />
      <Route path="/categories" element={<ProtectedRoute><CategoriesPage /></ProtectedRoute>} />
      <Route path="/tags" element={<ProtectedRoute><TagsManagementPage /></ProtectedRoute>} />
      <Route path="/products" element={<ProtectedRoute><ProductsPage /></ProtectedRoute>} />
      <Route path="/orders" element={<ProtectedRoute><OrdersList /></ProtectedRoute>} />
      <Route path="/my-sales" element={<ProtectedRoute><MySalesPage /></ProtectedRoute>} />
      <Route path="/commissions" element={<ProtectedRoute><CommissionsList /></ProtectedRoute>} />
      <Route path="/payouts" element={<ProtectedRoute><PayoutsList /></ProtectedRoute>} />
      <Route path="/transactions" element={<ProtectedRoute><TransactionsList /></ProtectedRoute>} />
      <Route path="/reports" element={<ProtectedRoute><ReportsPage /></ProtectedRoute>} />
      <Route path="/analytics/geography" element={<ProtectedRoute><SalesGeographyPage /></ProtectedRoute>} />
      <Route path="/analytics/referrals" element={<ProtectedRoute><ReferralTrackingPage /></ProtectedRoute>} />
      <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
      <Route path="/audit-logs" element={<ProtectedRoute><AuditLogsPage /></ProtectedRoute>} />
      <Route path="/bank-accounts" element={<ProtectedRoute><BankAccountsPage /></ProtectedRoute>} />
      <Route path="/kyc-verification" element={<ProtectedRoute><KYCVerificationPage /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
      <Route path="/support" element={<ProtectedRoute><SupportPage /></ProtectedRoute>} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <ImpersonationBanner />
          <OnboardingWizard />
          <KYCApprovalCelebration />
          <PromoPopup />
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

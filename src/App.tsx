import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { PublicLayout } from "@/components/public/PublicLayout";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AuthProvider } from "@/contexts/AuthContext";
import { useAuth } from "@/hooks/useAuth";
import HomePage from "./pages/public/HomePage";
import DashboardPage from "./pages/DashboardPage";
import EmployeeDashboardPage from "./pages/employee/EmployeeDashboardPage";
import MyProfilePage from "./pages/employee/MyProfilePage";
import MyAttendancePage from "./pages/employee/MyAttendancePage";
import DirectoryPage from "./pages/DirectoryPage";
import ProjectsPage from "./pages/ProjectsPage";
import MyTasksPage from "./pages/MyTasksPage";
import EmployeesPage from "./pages/EmployeesPage";
import DepartmentsPage from "./pages/DepartmentsPage";
import LeaveRequestsPage from "./pages/LeaveRequestsPage";
import AttendancePage from "./pages/AttendancePage";
import HolidaysSchedulesPage from "./pages/HolidaysSchedulesPage";
import EventsPage from "./pages/EventsPage";
import SettingsPage from "./pages/SettingsPage";
import { getSafeRedirectPath } from "@/lib/routing";
import LoginPage from "./pages/LoginPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import NotFound from "./pages/NotFound";
import { Loader2 } from "lucide-react";

// Lazy-load inner public pages
const AboutPage = lazy(() => import("./pages/public/AboutPage"));
const FeaturesPage = lazy(() => import("./pages/public/FeaturesPage"));
const ContactPage = lazy(() => import("./pages/public/ContactPage"));
const FAQPage = lazy(() => import("./pages/public/FAQPage"));
const PrivacyPage = lazy(() => import("./pages/public/PrivacyPage"));
const TermsPage = lazy(() => import("./pages/public/TermsPage"));

// Lazy-load heavy routes (recharts, jspdf, html2canvas, full project/task views)
const ProjectDetailPage = lazy(() => import("./pages/ProjectDetailPage"));
const TasksPage = lazy(() => import("./pages/TasksPage"));
const PayrollPage = lazy(() => import("./pages/PayrollPage"));
const ReportsPage = lazy(() => import("./pages/ReportsPage"));
const OfferLettersPage = lazy(() => import("./pages/OfferLettersPage"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function PageLoader() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <Loader2 className="h-7 w-7 animate-spin text-primary" />
    </div>
  );
}

function FullScreenLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  );
}

function PublicHomeRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <FullScreenLoader />;
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <HomePage />;
}

function LoginRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <FullScreenLoader />;
  }

  if (user) {
    return <Navigate to={getSafeRedirectPath(location.state)} replace />;
  }

  return <LoginPage />;
}

function DashboardHomeRoute() {
  const { isAdmin } = useAuth();
  return isAdmin ? <DashboardPage /> : <EmployeeDashboardPage />;
}

function AuthenticatedShell() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </DashboardLayout>
    </ProtectedRoute>
  );
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public marketing website */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<PublicHomeRoute />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/features" element={<FeaturesPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/faq" element={<FAQPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
      </Route>

      {/* Public auth routes */}
      <Route path="/login" element={<LoginRoute />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Authenticated dashboard & app routes */}
      <Route element={<AuthenticatedShell />}>
        <Route path="/dashboard" element={<DashboardHomeRoute />} />
        <Route path="/my-profile" element={<MyProfilePage />} />
        <Route path="/my-attendance" element={<MyAttendancePage />} />
        <Route path="/directory" element={<DirectoryPage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/projects/:id" element={<ProjectDetailPage />} />
        <Route
          path="/tasks"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <TasksPage />
            </ProtectedRoute>
          }
        />
        <Route path="/my-tasks" element={<MyTasksPage />} />
        <Route
          path="/employees"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <EmployeesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/departments"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <DepartmentsPage />
            </ProtectedRoute>
          }
        />
        <Route path="/leave" element={<LeaveRequestsPage />} />
        <Route path="/holidays" element={<HolidaysSchedulesPage />} />
        <Route path="/payroll" element={<PayrollPage />} />
        <Route
          path="/reports"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <ReportsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/attendance"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AttendancePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/offer-letters"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <OfferLettersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/events"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <EventsPage />
            </ProtectedRoute>
          }
        />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;

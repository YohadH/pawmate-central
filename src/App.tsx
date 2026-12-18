import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CartProvider } from "@/contexts/CartContext";
import { CMSProvider } from "@/contexts/CMSContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { WishlistProvider } from "@/contexts/WishlistContext";
import CartDrawer from "@/components/CartDrawer";
import AppLoader from "@/components/AppLoader";
import GDPRBanner from "@/components/GDPRBanner";
import EditorToolbar from "@/components/EditorToolbar";
import { applyColorOverrides } from "./lib/componentStyles";
import { useAuth } from "@/contexts/AuthContext";
import { useCMS } from "@/contexts/CMSContext";
import { trackSiteSession } from "@/lib/siteSessionAnalytics";

const Index = lazy(() => import("./pages/Index.tsx"));
const ShopPage = lazy(() => import("./pages/ShopPage.tsx"));
const BlogPage = lazy(() => import("./pages/BlogPage.tsx"));
const ServicesPage = lazy(() => import("./pages/ServicesPage.tsx"));
const AboutPage = lazy(() => import("./pages/AboutPage.tsx"));
const ContactPage = lazy(() => import("./pages/ContactPage.tsx"));
const NotFound = lazy(() => import("./pages/NotFound.tsx"));
const BlogArticlePage = lazy(() => import("./pages/BlogArticlePage.tsx"));
const ProductDetailPage = lazy(() => import("./pages/ProductDetailPage.tsx"));
const CheckoutPage = lazy(() => import("./pages/CheckoutPage.tsx"));
const PaymentPage = lazy(() => import("./pages/PaymentPage.tsx"));
const OrderSuccessPage = lazy(() => import("./pages/OrderSuccessPage.tsx"));
const AdminPage = lazy(() => import("./pages/AdminPage.tsx"));
const AdminLogin = lazy(() => import("./pages/AdminLogin.tsx"));
const ProviderPage = lazy(() => import("./pages/ProviderPage.tsx"));
const FindIndexPage = lazy(() => import("./pages/FindIndexPage.tsx"));
const FindLandingPage = lazy(() => import("./pages/FindLandingPage.tsx"));
const DogProfilePage = lazy(() => import("./pages/DogProfilePage.tsx"));
const MatchResultsPage = lazy(() => import("./pages/MatchResultsPage.tsx"));
const UserProfilePage = lazy(() => import("./pages/UserProfilePage.tsx"));
const LoginPage = lazy(() => import("./pages/LoginPage.tsx"));
const AuthCallbackPage = lazy(() => import("./pages/AuthCallbackPage.tsx"));
const PrivacyPolicyPage = lazy(() => import("./pages/PrivacyPolicyPage.tsx"));
const CustomPage = lazy(() => import("./pages/CustomPage.tsx"));
const JoinAsProviderPage = lazy(() => import("./pages/JoinAsProviderPage.tsx"));
const EmergencyPage = lazy(() => import("./pages/EmergencyPage.tsx"));
const ProviderLeadsPage = lazy(() => import("./pages/ProviderLeadsPage.tsx"));

// Apply saved color overrides immediately
void applyColorOverrides();

const queryClient = new QueryClient();

const RouteTransitionLoader = () => {
  const location = useLocation();
  const previousPathRef = useRef(location.pathname);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (location.pathname === previousPathRef.current) {
      return;
    }

    previousPathRef.current = location.pathname;
    setVisible(true);

    const timeoutId = window.setTimeout(() => {
      setVisible(false);
    }, 420);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [location.pathname]);

  return visible ? <AppLoader /> : null;
};

const SiteSessionTracker = () => {
  const location = useLocation();

  useEffect(() => {
    if (location.pathname.startsWith("/admin")) return;
    void trackSiteSession();
  }, [location.pathname]);

  return null;
};

const AppShell = () => {
  const auth = useAuth();
  const cms = useCMS();

  if (auth.loading || cms.loading) {
    return <AppLoader />;
  }

  return (
    <BrowserRouter>
      <RouteTransitionLoader />
      <SiteSessionTracker />
      <CartDrawer />
      <GDPRBanner />
      <EditorToolbar />
      <Suspense fallback={<AppLoader />}>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/shop/:slug" element={<ProductDetailPage />} />
          <Route path="/blog" element={<BlogPage />} />
          <Route path="/blog/summer-origin-story" element={<Navigate to="/blog/summer-notknow" replace />} />
          {/* PAW-SEO-SLUGS: 301-style redirects from old keyword-stuffed comma/space Hebrew slugs to clean single-topic slugs. Must precede the /blog/:slug catch-all. */}
          <Route path="/blog/פנסיון, פנסיון אילוף, פנסיון ביתי" element={<Navigate to="/blog/dog-boarding" replace />} />
          <Route path="/blog/אילוף כלבים, מאלף כלבים, מאלפת כלבים" element={<Navigate to="/blog/choosing-dog-trainer" replace />} />
          <Route path="/blog/אילוף חיובי, אילוף שלילי אילוף משולב , השיטה המשולבת" element={<Navigate to="/blog/training-methods" replace />} />
          <Route path="/blog/אילוף גורים, חינוך גורים, גור כלבים" element={<Navigate to="/blog/puppy-training" replace />} />
          <Route path="/blog/חנות חיות" element={<Navigate to="/blog/choosing-pet-store" replace />} />
          <Route path="/blog/:slug" element={<BlogArticlePage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/services/:slug" element={<ProviderPage />} />
          {/* PAW-SEO-1: SEO / AI-search landing pages (category × city). */}
          <Route path="/find" element={<FindIndexPage />} />
          <Route path="/find/:category/:city" element={<FindLandingPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/dog-profile" element={<DogProfilePage />} />
          <Route path="/match-results" element={<MatchResultsPage />} />
          <Route path="/profile" element={<UserProfilePage />} />
          <Route path="/favorites" element={<UserProfilePage initialTab="wishlist" />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/checkout/payment" element={<PaymentPage />} />
          <Route path="/checkout/success" element={<OrderSuccessPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin/cms" element={<Navigate to="/admin" replace />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/join-as-provider" element={<JoinAsProviderPage />} />
          <Route path="/emergency" element={<EmergencyPage />} />
          <Route path="/provider/leads" element={<ProviderLeadsPage />} />
          <Route path="/pages/:slug" element={<CustomPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
};

const App = () => (
  <HelmetProvider>
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <CMSProvider>
          <WishlistProvider>
            <CartProvider>
              <Toaster />
              <Sonner />
              <AppShell />
            </CartProvider>
          </WishlistProvider>
        </CMSProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
  </HelmetProvider>
);

export default App;

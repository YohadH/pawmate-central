import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CartProvider } from "@/contexts/CartContext";
import { CMSProvider } from "@/contexts/CMSContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { WishlistProvider } from "@/contexts/WishlistContext";
import CartDrawer from "@/components/CartDrawer";
import GDPRBanner from "@/components/GDPRBanner";
import EditorToolbar from "@/components/EditorToolbar";
import Index from "./pages/Index.tsx";
import ShopPage from "./pages/ShopPage.tsx";
import BlogPage from "./pages/BlogPage.tsx";
import ServicesPage from "./pages/ServicesPage.tsx";
import AboutPage from "./pages/AboutPage.tsx";
import ContactPage from "./pages/ContactPage.tsx";
import NotFound from "./pages/NotFound.tsx";
import BlogArticlePage from "./pages/BlogArticlePage.tsx";
import ProductDetailPage from "./pages/ProductDetailPage.tsx";
import CheckoutPage from "./pages/CheckoutPage.tsx";
import PaymentPage from "./pages/PaymentPage.tsx";
import OrderSuccessPage from "./pages/OrderSuccessPage.tsx";
import AdminDashboard from "./pages/AdminDashboard.tsx";
import AdminLogin from "./pages/AdminLogin.tsx";
import CMSPage from "./pages/CMSPage.tsx";
import ProviderPage from "./pages/ProviderPage.tsx";
import DogProfilePage from "./pages/DogProfilePage.tsx";
import UserProfilePage from "./pages/UserProfilePage.tsx";
import LoginPage from "./pages/LoginPage.tsx";
import PrivacyPolicyPage from "./pages/PrivacyPolicyPage.tsx";
import { applyColorOverrides } from "./lib/componentStyles";

// Apply saved color overrides immediately
applyColorOverrides();

const queryClient = new QueryClient();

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
              <BrowserRouter>
                <CartDrawer />
                <GDPRBanner />
                <EditorToolbar />
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/shop" element={<ShopPage />} />
                  <Route path="/shop/:slug" element={<ProductDetailPage />} />
                  <Route path="/blog" element={<BlogPage />} />
                  <Route path="/blog/:slug" element={<BlogArticlePage />} />
                  <Route path="/services" element={<ServicesPage />} />
                  <Route path="/services/:slug" element={<ProviderPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/dog-profile" element={<DogProfilePage />} />
                  <Route path="/profile" element={<UserProfilePage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/checkout" element={<CheckoutPage />} />
                  <Route path="/checkout/payment" element={<PaymentPage />} />
                  <Route path="/checkout/success" element={<OrderSuccessPage />} />
                  <Route path="/admin" element={<AdminDashboard />} />
                  <Route path="/admin/login" element={<AdminLogin />} />
                  <Route path="/admin/cms" element={<CMSPage />} />
                  <Route path="/privacy" element={<PrivacyPolicyPage />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </BrowserRouter>
            </CartProvider>
          </WishlistProvider>
        </CMSProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
  </HelmetProvider>
);

export default App;

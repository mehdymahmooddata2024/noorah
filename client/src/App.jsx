import { useLayoutEffect } from 'react';
import { Routes, Route, useLocation, useNavigationType } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import MobileBar from './components/MobileBar';
import Added from './components/Added';
import ProtectedRoute from './components/ProtectedRoute';

import Home from './pages/Home';
import Shop from './pages/Shop';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import OrderConfirmation from './pages/OrderConfirmation';
import About from './pages/About';
import Contact from './pages/Contact';
import Faq from './pages/Faq';
import NotFound from './pages/NotFound';

import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminOrders from './pages/admin/AdminOrders';
import AdminProducts from './pages/admin/AdminProducts';
import Music from './components/Music';
import Effects from './components/Effects';
import Reels from './pages/Reels';
import Articles from './pages/Articles';
import Article from './pages/Article';
import AdminReels from './pages/admin/AdminReels';
import AdminVisitors from './pages/admin/AdminVisitors';
import VisitCounter from './components/VisitCounter';
import AdminInventory from './pages/admin/AdminInventory';
import AdminStockReport from './pages/admin/AdminStockReport';
import AdminCustomers from './pages/admin/AdminCustomers';
import AdminMessages from './pages/admin/AdminMessages';
import AdminSettings from './pages/admin/AdminSettings';
import { useSettings } from './context/SettingsContext';

// A new page opens at its top. Going back keeps the browser's own place in the list.
function PageTop() {
  const { pathname } = useLocation();
  const how = useNavigationType();
  useLayoutEffect(() => {
    if (how !== 'POP') window.scrollTo(0, 0);
  }, [pathname, how]);
  return null;
}

function StoreLayout({ children }) {
  const { settings } = useSettings();
  return (
    <>
      {settings.notice && <div className="notice-bar">{settings.notice}</div>}
      <Navbar />
      {children}
      <Footer />
      <MobileBar />
      <Added />
    </>
  );
}

export default function App() {
  return (
    <>
    <PageTop />
    <VisitCounter />
    <Music />
    <Effects />
    <Routes>
      <Route path="/" element={<StoreLayout><Home /></StoreLayout>} />
      <Route path="/shop" element={<StoreLayout><Shop /></StoreLayout>} />
      <Route path="/shop/:slug" element={<StoreLayout><ProductDetail /></StoreLayout>} />
      <Route path="/cart" element={<StoreLayout><Cart /></StoreLayout>} />
      <Route path="/checkout" element={<StoreLayout><Checkout /></StoreLayout>} />
      <Route path="/order/:orderNumber" element={<StoreLayout><OrderConfirmation /></StoreLayout>} />
      <Route path="/reels" element={<StoreLayout><Reels /></StoreLayout>} />
      <Route path="/articles" element={<StoreLayout><Articles /></StoreLayout>} />
      <Route path="/articles/:slug" element={<StoreLayout><Article /></StoreLayout>} />
      <Route path="/about" element={<StoreLayout><About /></StoreLayout>} />
      <Route path="/faq" element={<StoreLayout><Faq /></StoreLayout>} />
      <Route path="/contact" element={<StoreLayout><Contact /></StoreLayout>} />

      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
      <Route path="/admin/orders" element={<ProtectedRoute><AdminOrders /></ProtectedRoute>} />
      <Route path="/admin/products" element={<ProtectedRoute><AdminProducts /></ProtectedRoute>} />
      <Route path="/admin/inventory" element={<ProtectedRoute><AdminInventory /></ProtectedRoute>} />
      <Route path="/admin/inventory/report" element={<ProtectedRoute><AdminStockReport /></ProtectedRoute>} />
      <Route path="/admin/reels" element={<ProtectedRoute><AdminReels /></ProtectedRoute>} />
      <Route path="/admin/visitors" element={<ProtectedRoute><AdminVisitors /></ProtectedRoute>} />
      <Route path="/admin/customers" element={<ProtectedRoute><AdminCustomers /></ProtectedRoute>} />
      <Route path="/admin/messages" element={<ProtectedRoute><AdminMessages /></ProtectedRoute>} />
      <Route path="/admin/settings" element={<ProtectedRoute><AdminSettings /></ProtectedRoute>} />

      <Route path="*" element={<StoreLayout><NotFound /></StoreLayout>} />
    </Routes>
    </>
  );
}

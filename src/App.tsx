
import { Routes, Route, Navigate } from "react-router-dom";

import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";

import HomePage from "./pages/HomePage";
import ProductDetail from "./component/Pages/ProductDetail";
import CartPage from "./component/Pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";
import OrderSuccessPage from "./pages/OrderSuccessPage";
import OrderHistoryPage from "./pages/OrderHistoryPage";
import ProductsPage from "./component/Pages/ProductsPage";
import AboutPage from "./pages/AboutPage";
import ProfilePage from "./pages/ProfilePage";
import SavedAddressesPage from "./pages/SavedAddressesPage";
import AddAddressPage from "./pages/AddAddressPage";
import EditProfilePage from "./pages/EditProfilePage";

import Chatbot from "./component/Chatbot";
import AdminRoute from "./admin/AdminRoute";
import AdminSupportDashboard from "./admin/AdminSupportDashboard";
import MySupportRequestsPage from "./pages/MySupportRequestsPage";
import MyCallbackAppointmentsPage from "./pages/MyCallbackAppointmentsPage";
import AdminOrdersDashboard from "./admin/AdminOrdersDashboard";
import MyReportedIssuesPage from "./pages/MyReportedIssuesPage";
import AdminOffersDashboard from "./admin/AdminOffersDashboard";
function App() {
  return (
    <>
      <Routes>
        {/* Authentication */}
        <Route path="/" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/forgot-password"
          element={<ForgotPasswordPage />}
        />
        <Route
          path="/reset-password"
          element={<ResetPasswordPage />}
        />

        {/* Main Pages */}
        <Route path="/home" element={<HomePage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/about" element={<AboutPage />} />

        {/* Profile */}
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/edit-profile" element={<EditProfilePage />} />
        <Route
          path="/saved-addresses"
          element={<SavedAddressesPage />}
        />
        <Route
          path="/add-address"
          element={<AddAddressPage />}
        />

        {/* Products and Orders */}
        <Route path="/product/:id" element={<ProductDetail />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route
          path="/order-success"
          element={<OrderSuccessPage />}
        />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/orders" element={<OrderHistoryPage />} />

        {/* Customer Support */}
        <Route
          path="/my-support-requests"
          element={<MySupportRequestsPage />}
        />
        <Route
          path="/my-callback-appointments"
          element={<MyCallbackAppointmentsPage />}
        />
        <Route
  path="/my-reported-issues"
  element={<MyReportedIssuesPage />}
/>

       {/* Admin */}
<Route element={<AdminRoute />}>
  <Route
    path="/admin/support"
    element={<AdminSupportDashboard />}
  />

  <Route
    path="/admin/orders"
    element={<AdminOrdersDashboard />}
  />

  <Route
    path="/admin/offers"
    element={<AdminOffersDashboard />}
  />
</Route>


        {/* Unknown routes */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <Chatbot />
    </>
  );
}

export default App;

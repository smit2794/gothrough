import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// Pages
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import TrackParcel from './pages/TrackParcel';
import MyBookings from './pages/customer/MyBookings';
import Profile from './pages/customer/Profile';
import RegisterBus from './pages/operator/RegisterBus';
import MyBuses from './pages/operator/MyBuses';
import CustomerDashboard from './pages/customer/Dashboard';
import BusDetail from './pages/customer/BusDetail';

// Role dashboards (placeholders for now)
import DriverDashboard from './pages/driver/Dashboard';
import AssignedBus from './pages/driver/AssignedBus';
import AssignedBusBookings from './pages/driver/AssignedBusBookings';
import DriverHistory from './pages/driver/History';
import DriverProfile from './pages/driver/Profile';
import ReportIssue from './pages/driver/ReportIssue';
import DriverJoinOperator from './pages/driver/JoinOperator';
import OperatorDashboard from './pages/operator/Dashboard';
import BusBookings from './pages/operator/BusBookings';
import BusNumberBookings from './pages/operator/BusNumberBookings';
import BusHistory from './pages/operator/BusHistory';
import OperatorProfile from './pages/operator/Profile';
import OperatorIssues from './pages/operator/Issues';
import OperatorDrivers from './pages/operator/Drivers';
import OperatorJoinRequests from './pages/operator/JoinRequests';
import ManageBranches from './pages/operator/ManageBranches';
import OperatorWallet from './pages/operator/Wallet';

import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/admin/Dashboard';
import VerifyUsers from './pages/admin/VerifyUsers';
import ManageUsers from './pages/admin/ManageUsers';
import AdminBookings from './pages/admin/Bookings';
import AdminBuses from './pages/admin/Buses';
import AdminIssues from './pages/admin/Issues';
import CustomerComplaints from './pages/customer/Complaints';
import AdminComplaints from './pages/admin/Complaints';
import AdminSettings from './pages/admin/Settings';
import AdminReports from './pages/admin/Reports';
import AdminWallets from './pages/admin/Wallets';

// Redirect authenticated users away from auth pages
function GuestRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) {
    const paths = {
      customer: '/customer/dashboard',
      driver: '/driver/dashboard',
      operator: '/operator/dashboard',
      admin: '/admin',
    };
    return <Navigate to={paths[user.role] || '/'} replace />;
  }
  return children;
}

// Protect routes that require authentication
function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/" element={<Home />} />
        <Route path="/track/:bookingId" element={<TrackParcel />} />

        {/* Auth — guest only */}
        <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
        <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
        <Route path="/forgot-password" element={<GuestRoute><ForgotPassword /></GuestRoute>} />
        <Route path="/reset-password" element={<GuestRoute><ResetPassword /></GuestRoute>} />

        {/* Customer */}
        <Route path="/customer/dashboard" element={<ProtectedRoute allowedRoles={['customer']}><CustomerDashboard /></ProtectedRoute>} />
        <Route path="/customer/bus/:busId" element={<ProtectedRoute allowedRoles={['customer']}><BusDetail /></ProtectedRoute>} />
        <Route path="/customer/my-bookings" element={<ProtectedRoute allowedRoles={['customer']}><MyBookings /></ProtectedRoute>} />
        <Route path="/customer/complaints" element={<ProtectedRoute allowedRoles={['customer']}><CustomerComplaints /></ProtectedRoute>} />
        <Route path="/customer/profile" element={<ProtectedRoute allowedRoles={['customer']}><Profile /></ProtectedRoute>} />

        {/* Driver */}
        <Route path="/driver/dashboard" element={<ProtectedRoute allowedRoles={['driver']}><DriverDashboard /></ProtectedRoute>} />
        <Route path="/driver/assigned-bus" element={<ProtectedRoute allowedRoles={['driver']}><AssignedBus /></ProtectedRoute>} />
        <Route path="/driver/assigned-bus/:busId" element={<ProtectedRoute allowedRoles={['driver']}><AssignedBusBookings /></ProtectedRoute>} />
        <Route path="/driver/history" element={<ProtectedRoute allowedRoles={['driver']}><DriverHistory /></ProtectedRoute>} />
        <Route path="/driver/report-issue" element={<ProtectedRoute allowedRoles={['driver']}><ReportIssue /></ProtectedRoute>} />
        <Route path="/driver/profile" element={<ProtectedRoute allowedRoles={['driver']}><DriverProfile /></ProtectedRoute>} />
        <Route path="/driver/join-operator" element={<ProtectedRoute allowedRoles={['driver']}><DriverJoinOperator /></ProtectedRoute>} />

        {/* Operator */}
        <Route path="/operator/dashboard" element={<ProtectedRoute allowedRoles={['operator']}><OperatorDashboard /></ProtectedRoute>} />
        <Route path="/operator/register-bus" element={<ProtectedRoute allowedRoles={['operator']}><RegisterBus /></ProtectedRoute>} />
        <Route path="/operator/my-buses" element={<ProtectedRoute allowedRoles={['operator']}><MyBuses /></ProtectedRoute>} />
        <Route path="/operator/bus-bookings/:busId" element={<ProtectedRoute allowedRoles={['operator']}><BusBookings /></ProtectedRoute>} />
        <Route path="/operator/bus/:busId/bookings" element={<ProtectedRoute allowedRoles={['operator']}><BusBookings /></ProtectedRoute>} />
        <Route path="/operator/bus-number/:busNumber/bookings" element={<ProtectedRoute allowedRoles={['operator']}><BusNumberBookings /></ProtectedRoute>} />
        <Route path="/operator/bus-number/:busNumber" element={<ProtectedRoute allowedRoles={['operator']}><BusNumberBookings /></ProtectedRoute>} />
        <Route path="/operator/bus-history" element={<ProtectedRoute allowedRoles={['operator']}><BusHistory /></ProtectedRoute>} />
        <Route path="/operator/history" element={<ProtectedRoute allowedRoles={['operator']}><BusHistory /></ProtectedRoute>} />
        <Route path="/operator/issues" element={<ProtectedRoute allowedRoles={['operator']}><OperatorIssues /></ProtectedRoute>} />
        <Route path="/operator/drivers" element={<ProtectedRoute allowedRoles={['operator']}><OperatorDrivers /></ProtectedRoute>} />
        <Route path="/operator/join-requests" element={<ProtectedRoute allowedRoles={['operator']}><OperatorJoinRequests /></ProtectedRoute>} />
        <Route path="/operator/manage-branches" element={<ProtectedRoute allowedRoles={['operator']}><ManageBranches /></ProtectedRoute>} />
        <Route path="/operator/wallet" element={<ProtectedRoute allowedRoles={['operator']}><OperatorWallet /></ProtectedRoute>} />
        <Route path="/operator/profile" element={<ProtectedRoute allowedRoles={['operator']}><OperatorProfile /></ProtectedRoute>} />

        {/* Admin */}
        <Route path="/adminlogin" element={<AdminLogin />} />
        <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/verify-users" element={<ProtectedRoute allowedRoles={['admin']}><VerifyUsers /></ProtectedRoute>} />
        <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['admin']}><ManageUsers /></ProtectedRoute>} />
        <Route path="/admin/bookings" element={<ProtectedRoute allowedRoles={['admin']}><AdminBookings /></ProtectedRoute>} />
        <Route path="/admin/buses" element={<ProtectedRoute allowedRoles={['admin']}><AdminBuses /></ProtectedRoute>} />
        <Route path="/admin/issues" element={<ProtectedRoute allowedRoles={['admin']}><AdminIssues /></ProtectedRoute>} />
        <Route path="/admin/complaints" element={<ProtectedRoute allowedRoles={['admin']}><AdminComplaints /></ProtectedRoute>} />
        <Route path="/admin/settings" element={<ProtectedRoute allowedRoles={['admin']}><AdminSettings /></ProtectedRoute>} />
        <Route path="/admin/reports" element={<ProtectedRoute allowedRoles={['admin']}><AdminReports /></ProtectedRoute>} />
        <Route path="/admin/wallets" element={<ProtectedRoute allowedRoles={['admin']}><AdminWallets /></ProtectedRoute>} />

        {/* Catch all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
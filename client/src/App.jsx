import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import LoginPage from './pages/auth/LoginPage';
import SignupPage from './pages/auth/SignupPage';
import DashboardPage from './pages/dashboard/DashboardPage';
import CreateEventPage from './pages/dashboard/CreateEventPage';
import EventWorkspaceLayout from './pages/dashboard/EventWorkspaceLayout';
import EventEditPage from './pages/dashboard/EventEditPage';
import LandingBuilderPage from './pages/dashboard/LandingBuilderPage';
import FormBuilderPage from './pages/dashboard/FormBuilderPage';
import EventManagePage from './pages/dashboard/EventManagePage';
import PublicEventPage from './pages/public/PublicEventPage';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/event/:slug" element={<PublicEventPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/dashboard/events/new" element={<CreateEventPage />} />
            <Route path="/dashboard/events/:id" element={<EventWorkspaceLayout />}>
              <Route path="edit" element={<EventEditPage />} />
              <Route path="landing-builder" element={<LandingBuilderPage />} />
              <Route path="form-builder" element={<FormBuilderPage />} />
              <Route path="manage" element={<EventManagePage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

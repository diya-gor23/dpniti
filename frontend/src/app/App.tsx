import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation, useSearchParams } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../features/auth/AuthProvider';
import { AboutPage, ContactPage } from '../features/information/InformationPages';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { LoginPage } from '../features/auth/LoginPage';
import { ProfilePage } from '../features/profile/ProfilePage';
import ChatWidget from '../features/chatbot';

const FacultyPage = lazy(() => import('../features/directory/DirectoryPages').then((module) => ({ default: module.FacultyPage })));
const FacultyDetailPage = lazy(() => import('../features/directory/DirectoryPages').then((module) => ({ default: module.FacultyDetailPage })));
const StudentsPage = lazy(() => import('../features/directory/DirectoryPages').then((module) => ({ default: module.StudentsPage })));
const TimetablePage = lazy(() => import('../features/tools/ToolPages').then((module) => ({ default: module.TimetablePage })));
const PdfExtractorPage = lazy(() => import('../features/tools/ToolPages').then((module) => ({ default: module.PdfExtractorPage })));

function FacultyDetailAlias() {
  const [params] = useSearchParams();
  return <Navigate to={`/faculty/${params.get('id') || '1'}`} replace />;
}

function TimetableAlias() {
  const [params] = useSearchParams();
  return <Navigate to={`/timetable?div=${params.get('div') || '1'}`} replace />;
}

function ProtectedRoute({ children, staffOnly = false }: { children: ReactNode; staffOnly?: boolean }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <div className="route-loading" role="status">Loading your session…</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (staffOnly && user.role === 'student') return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

export default function App() {
  const location = useLocation();
  const isLogin = location.pathname === '/login';

  useEffect(() => {
    const titles: Record<string, string> = {
      '/': 'DPniti Academic Portal',
      '/dashboard': 'Dashboard - 2027 Batch',
      '/faculty': 'Faculty - 2027 Batch',
      '/students': 'Students List - 2027 Batch',
      '/profile': 'Profile - 2027 Batch',
      '/about': 'About Us - PDEU DPNITI',
      '/contact': 'Contact Us - 2027 Batch',
    };
    document.title = titles[location.pathname] || 'DPniti Academic Portal';
  }, [location.pathname]);

  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/login/index.html" element={<Navigate to="/login" replace />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/about-us.html" element={<Navigate to="/about" replace />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/contact-us.html" element={<Navigate to="/contact" replace />} />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/dashboard.html" element={<Navigate to="/dashboard" replace />} />
        <Route path="/faculty" element={<ProtectedRoute><Suspense fallback={<div className="route-loading">Loading…</div>}><FacultyPage /></Suspense></ProtectedRoute>} />
        <Route path="/faculty.html" element={<Navigate to="/faculty" replace />} />
        <Route path="/faculty/:id" element={<ProtectedRoute><Suspense fallback={<div className="route-loading">Loading…</div>}><FacultyDetailPage /></Suspense></ProtectedRoute>} />
        <Route path="/faculty-detail.html" element={<FacultyDetailAlias />} />
        <Route path="/students" element={<ProtectedRoute staffOnly><Suspense fallback={<div className="route-loading">Loading…</div>}><StudentsPage /></Suspense></ProtectedRoute>} />
        <Route path="/students.html" element={<Navigate to="/students" replace />} />
        <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
        <Route path="/profile.html" element={<Navigate to="/profile" replace />} />
        <Route path="/timetable" element={<ProtectedRoute><Suspense fallback={<div className="route-loading">Loading…</div>}><TimetablePage /></Suspense></ProtectedRoute>} />
        <Route path="/timetable-viewer.html" element={<TimetableAlias />} />
        <Route path="/extract-pdf" element={<ProtectedRoute><Suspense fallback={<div className="route-loading">Loading…</div>}><PdfExtractorPage /></Suspense></ProtectedRoute>} />
        <Route path="/extract-pdf-page.html" element={<Navigate to="/extract-pdf" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
      {!isLogin && <ChatWidget />}
    </>
  );
}

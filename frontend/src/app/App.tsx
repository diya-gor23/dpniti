import { lazy, Suspense, type ReactElement } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthProvider';
import { ChatWidget } from '../features/chat/ChatWidget';
import { Dashboard } from '../features/dashboard/Dashboard';

const LoginPage = lazy(() => import('../features/auth/LoginPage').then((module) => ({ default: module.LoginPage })));
const AboutPage = lazy(() => import('../features/information/InformationPages').then((module) => ({ default: module.AboutPage })));
const ContactPage = lazy(() => import('../features/information/InformationPages').then((module) => ({ default: module.ContactPage })));
const FacultyPage = lazy(() => import('../features/faculty/FacultyPages').then((module) => ({ default: module.FacultyPage })));
const FacultyDetailPage = lazy(() => import('../features/faculty/FacultyPages').then((module) => ({ default: module.FacultyDetailPage })));
const ProfilePage = lazy(() => import('../features/profile/ProfilePage').then((module) => ({ default: module.ProfilePage })));
const StudentsPage = lazy(() => import('../features/students/StudentsPage').then((module) => ({ default: module.StudentsPage })));
const TimetablePage = lazy(() => import('../features/timetable/TimetablePage').then((module) => ({ default: module.TimetablePage })));
const ExtractPdfPage = lazy(() => import('../features/pdf/ExtractPdfPage').then((module) => ({ default: module.ExtractPdfPage })));

function Protected({ children, staffOnly = false }: { children: ReactElement; staffOnly?: boolean }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <main className="app-loading">Loading your session…</main>;
  if (!user) return <Navigate replace state={{ from: location }} to="/login/index.html" />;
  if (staffOnly && user.role === 'student') return <Navigate replace to="/dashboard.html" />;
  return children;
}

function ChatOnAuthenticatedPages() {
  const location = useLocation();
  return location.pathname.startsWith('/login') ? null : <ChatWidget />;
}

export function App() {
  return (
    <>
      <Suspense fallback={<main className="app-loading">Loading DPniti…</main>}>
        <Routes>
          <Route path="/" element={<Navigate replace to="/dashboard.html" />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/login/index.html" element={<LoginPage />} />
          <Route path="/about-us.html" element={<AboutPage />} />
          <Route path="/contact-us.html" element={<ContactPage />} />
          <Route path="/faculty.html" element={<FacultyPage />} />
          <Route path="/faculty-detail.html" element={<FacultyDetailPage />} />
          <Route path="/dashboard.html" element={<Protected><Dashboard /></Protected>} />
          <Route path="/profile.html" element={<Protected><ProfilePage /></Protected>} />
          <Route path="/students.html" element={<Protected staffOnly><StudentsPage /></Protected>} />
          <Route path="/timetable-viewer.html" element={<Protected><TimetablePage /></Protected>} />
          <Route path="/extract-pdf-page.html" element={<Protected><ExtractPdfPage /></Protected>} />
          <Route path="*" element={<Navigate replace to="/dashboard.html" />} />
        </Routes>
      </Suspense>
      <ChatOnAuthenticatedPages />
    </>
  );
}

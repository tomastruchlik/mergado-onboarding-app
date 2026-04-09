import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import { ToastProvider } from './components/Toast';

import { LoginPage } from './pages/LoginPage';
import { SetupPage } from './pages/SetupPage';
import { AdminHome } from './pages/AdminHome';
import { AdminEmployee } from './pages/AdminEmployee';
import { AdminChecklists } from './pages/AdminChecklists';
import { EmployeePublic } from './pages/EmployeePublic';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isLoggedIn } = useAuth();
  if (!isLoggedIn) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

function RootRoute() {
  const { isLoggedIn } = useAuth();
  if (isLoggedIn) {
    return <AdminHome />;
  }
  return <LoginPage />;
}

export function App() {
  return (
    <ToastProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<RootRoute />} />
          <Route path="/setup" element={<SetupPage />} />
          <Route
            path="/admin/employees/:id"
            element={
              <ProtectedRoute>
                <AdminEmployee />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/checklists"
            element={
              <ProtectedRoute>
                <AdminChecklists />
              </ProtectedRoute>
            }
          />
          <Route path="/employee/:publicToken" element={<EmployeePublic />} />
        </Routes>
      </HashRouter>
    </ToastProvider>
  );
}

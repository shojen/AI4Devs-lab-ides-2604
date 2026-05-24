import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastProvider } from './components/ui/ToastProvider';
import { ConfirmDialogProvider } from './components/ui/ConfirmDialog';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { DashboardPage } from './pages/DashboardPage';
import { CandidatesPage } from './pages/CandidatesPage';
import { NewCandidatePage } from './pages/NewCandidatePage';
import { NotFoundPage } from './pages/NotFoundPage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <ConfirmDialogProvider>
          <Routes>
            <Route element={<DashboardLayout />}>
              <Route index                  element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard"      element={<DashboardPage />} />
              <Route path="/candidates"     element={<CandidatesPage />} />
              <Route path="/candidates/new" element={<NewCandidatePage />} />
              <Route path="*"               element={<NotFoundPage />} />
            </Route>
          </Routes>
        </ConfirmDialogProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

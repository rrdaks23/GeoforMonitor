import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAppStore } from './store/useAppStore';
import AccessGate from './components/layout/AccessGate';
import AppShell from './components/layout/AppShell';
import DashboardPage from './pages/DashboardPage';
import ExploreMapPage from './pages/ExploreMapPage';
import AnalysisLabPage from './pages/AnalysisLabPage';
import ReportsPage from './pages/ReportsPage';
import CatalogPage from './pages/CatalogPage';
import AdminPage from './pages/AdminPage';

export default function App() {
  const token = useAppStore((s) => s.token);
  const theme = useAppStore((s) => s.theme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  if (!token) return <AccessGate />;

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/peta" element={<ExploreMapPage />} />
          <Route path="/lab" element={<AnalysisLabPage />} />
          <Route path="/laporan" element={<ReportsPage />} />
          <Route path="/katalog" element={<CatalogPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
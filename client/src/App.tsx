import { Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { ScrollToTop } from './components/layout/ScrollToTop';
import { HomePage } from './components/landing/HomePage';
import { NotFoundPage } from './components/landing/NotFoundPage';
import { DashboardPage } from './components/dashboard/DashboardPage';
import { DeveloperPage } from './components/developer/DeveloperPage';
import { ComparePage } from './components/compare/ComparePage';

export default function App() {
  return (
    <AppShell>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/repo/:owner/:repo" element={<DashboardPage />} />
        <Route path="/developer/:username" element={<DeveloperPage />} />
        <Route path="/compare/:ownerA/:repoA/:ownerB/:repoB" element={<ComparePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AppShell>
  );
}

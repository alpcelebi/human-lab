import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Footer } from './components/ui/Footer';
import { Header } from './components/ui/Header';
import { I18nProvider } from './context/I18nContext';
import { LabProvider } from './context/LabContext';
import { ThemeProvider } from './context/ThemeContext';
import { HomePage } from './pages/HomePage';

const ChallengePage = lazy(() => import('./pages/ChallengePage'));
const StatsPage = lazy(() => import('./pages/StatsPage'));

function PageFallback() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <div className="lab-panel h-64 animate-pulse bg-[var(--bg-elevated)]" />
    </div>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <I18nProvider>
          <LabProvider>
            <HashRouter>
              <div className="flex min-h-dvh flex-col">
                <Header />
                <main id="main-content" className="flex-1">
                  <Suspense fallback={<PageFallback />}>
                    <Routes>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/challenge/:id" element={<ChallengePage />} />
                      <Route path="/stats" element={<StatsPage />} />
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                  </Suspense>
                </main>
                <Footer />
              </div>
            </HashRouter>
          </LabProvider>
        </I18nProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}

export default App;

import { useCallback, useState } from 'react';
import { BatShieldLoader } from './components/BatShieldLoader';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { LogoPortalStage } from './components/LogoPortalStage';
import { LanguageProvider } from './context/LanguageContext';

const AUTOSTART_ENABLED =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('autostart') === '1';

export default function App() {
  const [heroProgress, setHeroProgress] = useState(AUTOSTART_ENABLED ? 1 : 0);
  const [heroReady, setHeroReady] = useState(AUTOSTART_ENABLED);

  const handleHeroProgress = useCallback((fraction: number) => {
    setHeroProgress((prev) => (fraction > prev ? fraction : prev));
  }, []);

  const handleHeroReady = useCallback(() => {
    setHeroProgress(1);
    setHeroReady(true);
  }, []);

  return (
    <LanguageProvider>
      <ErrorBoundary>
        <main className="min-h-screen w-full overflow-x-clip bg-[#04070e] text-[#F1F5F9]">
          <BatShieldLoader ready={heroReady} progress={heroProgress} />
          <LanguageSwitcher />
          <LogoPortalStage
            onHeroLoadProgress={handleHeroProgress}
            onHeroReady={handleHeroReady}
          />
        </main>
      </ErrorBoundary>
    </LanguageProvider>
  );
}

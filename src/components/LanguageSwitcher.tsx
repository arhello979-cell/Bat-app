import { Globe } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { LANGUAGE_OPTIONS } from '../i18n/translations';

export function LanguageSwitcher() {
  const { lang, setLang, copy } = useLanguage();

  return (
    <div
      role="group"
      aria-label={copy.langSwitcherAria}
      data-testid="language-switcher"
      style={{ touchAction: 'pan-y' }}
      className="fixed top-[max(12px,env(safe-area-inset-top))] left-[max(10px,env(safe-area-inset-left))] sm:top-[max(16px,env(safe-area-inset-top))] sm:left-[max(16px,env(safe-area-inset-left))] z-40 inline-flex items-center gap-0.5 rounded-full border border-[#C89E4C]/38 bg-[#060b14]/78 px-1 py-0.5 backdrop-blur-md shadow-[0_8px_24px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(245,223,160,0.14)] pointer-events-auto select-none"
    >
      <Globe
        className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#E5C16C]/85 ml-1.5 mr-0.5 shrink-0 hidden sm:block"
        aria-hidden="true"
      />
      {LANGUAGE_OPTIONS.map((option) => {
        const isActive = lang === option.code;
        return (
          <button
            key={option.code}
            type="button"
            lang={option.code}
            data-testid={`lang-btn-${option.code}`}
            aria-pressed={isActive}
            onClick={() => setLang(option.code)}
            className={`min-h-[28px] sm:min-h-[30px] px-2 sm:px-2.5 rounded-full text-[11px] sm:text-xs font-medium leading-none transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#22f3ff] focus-visible:outline-offset-1 ${
              isActive
                ? 'bg-gradient-to-r from-[#22f3ff]/22 to-[#E5C16C]/24 text-[#F5DFA0] border border-[#22f3ff]/48 shadow-[0_0_12px_rgba(34,243,255,0.22)]'
                : 'text-slate-300/90 border border-transparent hover:text-white hover:bg-white/8'
            }`}
          >
            {option.nativeLabel}
          </button>
        );
      })}
    </div>
  );
}

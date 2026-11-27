import { Link, NavLink } from 'react-router-dom';
import { BarChart3, FlaskConical, Globe, Moon, Sun } from 'lucide-react';
import { BrandMark } from '../icons/BrandMark';
import { useI18n } from '../../context/I18nContext';
import { useTheme } from '../../context/ThemeContext';

export function Header() {
  const { locale, t, toggleLocale } = useI18n();
  const { resolvedTheme, toggleTheme } = useTheme();

  const themeLabel =
    resolvedTheme === 'dark' ? t.nav.switchToLight : t.nav.switchToDark;

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-md">
      <a href="#main-content" className="skip-link">
        {t.nav.skipToContent}
      </a>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-1.5 px-2.5 sm:gap-2 sm:px-6">
        <Link
          to="/"
          className="lab-transition inline-flex min-h-[44px] min-w-0 shrink-0 items-center whitespace-nowrap rounded-lg text-[var(--text-primary)] no-underline hover:opacity-90"
          aria-label={`${t.nav.brandTitle} — ${t.nav.home}`}
        >
          <BrandMark showWordmark subtitle={t.nav.brandSeries.toUpperCase()} />
        </Link>

        <nav aria-label={t.nav.primaryNavLabel} className="flex shrink-0 items-center gap-1 sm:gap-2">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `lab-transition inline-flex min-h-[40px] min-w-[36px] items-center justify-center gap-1.5 rounded-lg px-1.5 py-1.5 text-sm font-medium no-underline sm:min-w-[40px] sm:px-3 ${
                isActive
                  ? 'bg-[var(--bg-elevated)] text-[var(--accent-primary)] border border-[var(--border-accent)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] border border-transparent'
              }`
            }
          >
            <FlaskConical className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">{t.nav.home}</span>
          </NavLink>

          <NavLink
            to="/stats"
            className={({ isActive }) =>
              `lab-transition inline-flex min-h-[40px] min-w-[36px] items-center justify-center gap-1.5 rounded-lg px-1.5 py-1.5 text-sm font-medium no-underline sm:min-w-[40px] sm:px-3 ${
                isActive
                  ? 'bg-[var(--bg-elevated)] text-[var(--accent-primary)] border border-[var(--border-accent)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] border border-transparent'
              }`
            }
          >
            <BarChart3 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">{t.nav.stats}</span>
          </NavLink>

          <div
            className="mx-0.5 hidden h-5 w-px bg-[var(--border-subtle)] sm:mx-1 sm:block"
            aria-hidden="true"
          />

          <button
            type="button"
            onClick={toggleLocale}
            aria-label={`${t.nav.languageLabel}: ${locale.toUpperCase()}`}
            className="lab-transition inline-flex min-h-[40px] min-w-[36px] cursor-pointer items-center justify-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs font-mono font-semibold uppercase text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] sm:min-w-[44px] sm:px-2.5"
          >
            <Globe className="hidden h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)] min-[360px]:inline-block" aria-hidden="true" />
            <span>{locale.toUpperCase()}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={themeLabel}
            className="lab-transition inline-flex min-h-[40px] min-w-[36px] cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] sm:min-w-[40px]"
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="h-4 w-4 text-[var(--status-warning)]" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
            )}
            <span className="visually-hidden">{themeLabel}</span>
          </button>
        </nav>
      </div>
    </header>
  );
}

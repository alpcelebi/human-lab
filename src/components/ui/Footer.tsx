import { ShieldAlert } from 'lucide-react';
import { useI18n } from '../../context/I18nContext';

export function Footer() {
  const { t } = useI18n();

  return (
    <footer className="mt-auto border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
              {t.footer.brandLine}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              {t.footer.attribution}
            </p>
            <p className="font-mono text-[11px] text-[var(--text-muted)]">
              {t.footer.localOnlyNote}
            </p>
          </div>

          <div className="flex max-w-md items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
            <ShieldAlert
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-warning)]"
              aria-hidden="true"
            />
            <p>{t.footer.disclaimer}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

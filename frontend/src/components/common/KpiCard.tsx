import type { ReactNode } from 'react';

export type KpiAccent = 'forest' | 'water' | 'geothermal';

const ACCENT_CLASSES: Record<KpiAccent, string> = {
  forest: 'border-t-forest-900',
  water: 'border-t-water-700',
  geothermal: 'border-t-geothermal-700',
};

interface KpiCardProps {
  title: string;
  accent: KpiAccent;
  value?: string;
  unit?: string;
  mono?: boolean;
  hint?: ReactNode;
  badges?: ReactNode;
  children?: ReactNode;
}

export default function KpiCard({ title, accent, value, unit, mono, hint, badges, children }: KpiCardProps) {
  return (
    <section
      className={`rounded-md border border-line border-t-2 bg-surface p-4 ${ACCENT_CLASSES[accent]}`}
    >
      <header className="flex items-start justify-between gap-2">
        <h3 className="text-[13px] font-semibold text-ink-muted">{title}</h3>
        {badges ? <div className="flex flex-wrap gap-1">{badges}</div> : null}
      </header>
      {value !== undefined ? (
        <p className={`mt-2 text-2xl font-bold text-ink ${mono ? 'font-mono' : 'font-display'}`}>
          {value}
          {unit ? <span className="ml-1 text-sm font-medium text-ink-muted">{unit}</span> : null}
        </p>
      ) : null}
      {hint ? <div className="mt-1 text-xs text-ink-muted">{hint}</div> : null}
      {children ? <div className="mt-3">{children}</div> : null}
    </section>
  );
}
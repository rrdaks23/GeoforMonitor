import { Link } from 'react-router-dom';

interface PhaseEmptyStateProps {
  capability: string;
  phase: 'Phase 3' | 'Phase 4';
  description?: string;
  linkTo?: string;
  linkLabel?: string;
}

export default function PhaseEmptyState({ capability, phase, description, linkTo, linkLabel }: PhaseEmptyStateProps) {
  return (
    <section className="rounded-md border border-dashed border-line bg-surface p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-display text-sm font-semibold text-ink">{capability}</h3>
        <span className="rounded-sm border border-line bg-muted px-1.5 py-0.5 text-[11px] font-semibold text-ink-muted">
          {phase}
        </span>
      </div>
      <p className="mt-2 text-sm text-ink-muted">
        {description ??
          'Kemampuan ini belum tersedia pada fase implementasi saat ini. Tidak ada data yang ditampilkan agar tidak menyesatkan.'}
      </p>
      {linkTo ? (
        <Link to={linkTo} className="mt-3 inline-block text-sm font-medium text-water-700 hover:underline">
          {linkLabel ?? 'Buka hub terkait'}
        </Link>
      ) : null}
    </section>
  );
}
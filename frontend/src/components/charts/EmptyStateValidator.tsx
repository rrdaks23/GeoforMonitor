import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface EmptyStateValidatorProps {
  capability: string;
  sampleCount: number;
  minimum: number;
  unit?: string;
  children: ReactNode;
}

export default function EmptyStateValidator({ capability, sampleCount, minimum, unit, children }: EmptyStateValidatorProps) {
  if (sampleCount >= minimum) return <>{children}</>;
  return (
    <div className="rounded-md border border-dashed border-line bg-surface p-5">
      <h4 className="font-display text-sm font-semibold text-ink">{capability}</h4>
      <p className="mt-2 text-sm text-ink-muted">
        Sampel tersedia: <span className="font-mono font-semibold text-ink">{sampleCount}</span> dari
        minimum statistik <span className="font-mono font-semibold text-ink">{minimum}</span>{' '}
        {unit ?? 'sampel'}. Grafik tidak dirender sampai ambang minimum terpenuhi — tidak ada angka
        placeholder yang dibuat-buat.
      </p>
      <Link to="/katalog" className="mt-3 inline-block text-sm font-medium text-water-700 hover:underline">
        Lengkapi data di Katalog Data
      </Link>
    </div>
  );
}
export type BadgeKind =
  | 'verified'
  | 'remote'
  | 'draft'
  | 'no-test'
  | 'draft-ai'
  | 'fuzzing'
  | 'sample';

const LABELS: Record<BadgeKind, string> = {
  verified: 'Terverifikasi Lapangan',
  remote: 'Remote-Only',
  draft: 'Indikatif / Draft',
  'no-test': 'Belum Ada Uji',
  'draft-ai': 'Draft AI',
  fuzzing: 'Spatial Fuzzing Aktif',
  sample: 'DATA_CONTOH',
};

const CLASSES: Record<BadgeKind, string> = {
  verified: 'border-forest-700 bg-forest-50 text-forest-700',
  remote: 'border-water-700 bg-water-50 text-water-700',
  draft: 'border-line bg-muted text-ink-muted',
  'no-test': 'border-geothermal-700 bg-geothermal-50 text-geothermal-700',
  'draft-ai': 'border-line bg-muted text-ink-muted',
  fuzzing: 'border-water-700 bg-water-50 text-water-700',
  sample: 'border-geothermal-700 bg-geothermal-50 text-geothermal-700',
};

interface StatusBadgeProps {
  kind: BadgeKind;
  label?: string;
}

export default function StatusBadge({ kind, label }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-sm border px-1.5 py-0.5 text-[11px] font-semibold leading-4 ${CLASSES[kind]}`}
    >
      {label ?? LABELS[kind]}
    </span>
  );
}
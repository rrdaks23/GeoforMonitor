interface ResolutionWarningProps {
  ruleThreshold?: string;
  sourceResolution?: string;
}

export default function ResolutionWarning({ ruleThreshold, sourceResolution }: ResolutionWarningProps) {
  return (
    <section className="rounded-md border border-line border-t-2 border-t-geothermal-700 bg-surface p-4">
      <h3 className="text-[13px] font-semibold text-geothermal-700">
        Peringatan Ketidakpastian / Resolusi
      </h3>
      <p className="mt-2 text-sm text-ink">
        {ruleThreshold && sourceResolution
          ? `Ambang aturan (${ruleThreshold}) lebih halus daripada resolusi DEM/citra aktif (${sourceResolution}). Hasil di bawah ambang ini tidak dapat diandalkan.`
          : 'Bila ambang aturan (mis. setback 3–10 m) lebih halus daripada resolusi DEM/citra aktif (10–30 m), setiap hasil skrining pada skala tersebut wajib disertai peringatan ketidakpastian resolusi.'}
      </p>
      <p className="mt-2 text-xs text-ink-muted">
        Indikator spasial dan proximity adalah skrining awal, bukan bukti kausalitas, dan bukan
        pengganti uji laboratorium maupun penilaian ahli.
      </p>
    </section>
  );
}
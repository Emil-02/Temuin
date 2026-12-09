import { cn } from "@/lib/utils";

/** Baris batang horizontal sederhana (tanpa library grafik). */
export function BarRow({
  label,
  count,
  max,
  color,
}: {
  label: string;
  count: number;
  max: number;
  color: string;
}) {
  const width = max > 0 ? Math.max(4, (count / max) * 100) : 0;
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <p className="truncate text-sm font-medium text-slate-700">{label}</p>
        <p className="shrink-0 text-xs font-bold text-slate-500">{count}</p>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}

/** Grafik batang vertikal per hari untuk dua seri (hilang vs temuan). */
export function DailyBars({
  days,
}: {
  days: Array<{ date: string; label: string; lost: number; found: number }>;
}) {
  const max = Math.max(1, ...days.map((d) => Math.max(d.lost, d.found)));
  return (
    <div>
      <div className="flex h-36 items-end gap-1 sm:gap-1.5">
        {days.map((d, i) => (
          <div
            key={d.date}
            className="group relative flex h-full flex-1 items-end justify-center gap-px"
            title={`${d.label}: ${d.lost} hilang, ${d.found} temuan`}
          >
            {(
              [
                [d.lost, "bg-brand-500"],
                [d.found, "bg-amber-400"],
              ] as const
            ).map(([value, color], j) => (
              <span
                key={j}
                className={cn(
                  "w-1/2 max-w-3 rounded-t-sm",
                  value > 0 ? color : "bg-slate-100",
                )}
                style={{ height: value > 0 ? `${(value / max) * 100}%` : 3 }}
              />
            ))}
            {i === days.length - 1 && (
              <span className="absolute -top-1 right-0 size-1.5 rounded-full bg-slate-300" />
            )}
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[10px] font-medium text-slate-400">
        <span>{days[0]?.label}</span>
        <span>{days[Math.floor(days.length / 2)]?.label}</span>
        <span>Hari ini</span>
      </div>
    </div>
  );
}

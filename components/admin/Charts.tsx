"use client";

import { type ReactNode } from "react";

export const PALETTE = [
  "#E85D1A",
  "#F97316",
  "#C24E12",
  "#22A35A",
  "#FF9A68",
  "#7A5C48",
  "#FFC4A3",
  "#1C1410",
];

export type Slice = { label: string; value: number; color: string };

function ChartCard({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="bg-white border-2 border-cocoa-900 rounded-[1.75rem] shadow-hard-sm p-5">
      <div className="flex items-baseline gap-2">
        <h3 className="font-display font-extrabold text-lg">{title}</h3>
        {hint && <p className="text-xs font-bold text-cocoa-500">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

export function DonutCard({
  title,
  hint,
  slices,
  emptyText,
  centerTop,
  centerBottom,
}: {
  title: string;
  hint?: string;
  slices: Slice[];
  emptyText: string;
  centerTop: string;
  centerBottom: string;
}) {
  const total = slices.reduce((s, x) => s + x.value, 0);

  if (total <= 0) {
    return (
      <ChartCard title={title} hint={hint}>
        <div className="h-52 flex items-center justify-center text-center text-sm font-semibold text-cocoa-500 px-6">
          {emptyText}
        </div>
      </ChartCard>
    );
  }

  const R = 70;
  const C = 2 * Math.PI * R;
  let offset = 0;

  return (
    <ChartCard title={title} hint={hint}>
      <div className="flex flex-col sm:flex-row items-center gap-5 mt-3">
        <div className="relative shrink-0">
          <svg viewBox="0 0 200 200" className="w-44 h-44 drop-shadow-sm">
            <circle cx="100" cy="100" r={R} fill="none" stroke="#FFF4E2" strokeWidth="44" />
            {slices.map((s) => {
              const frac = s.value / total;
              const len = Math.max(frac * C - (frac * C > 6 ? 3 : 0), 0.5);
              const dash = `${len} ${C - len}`;
              const el = (
                <circle
                  key={s.label}
                  cx="100"
                  cy="100"
                  r={R}
                  fill="none"
                  stroke={s.color}
                  strokeWidth="44"
                  strokeDasharray={dash}
                  strokeDashoffset={-offset}
                  transform="rotate(-90 100 100)"
                  className="transition-all duration-300 hover:opacity-80"
                >
                  <title>{`${s.label} — Rs ${s.value} (${Math.round(frac * 100)}%)`}</title>
                </circle>
              );
              offset += frac * C;
              return el;
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <p className="text-[10px] font-black uppercase tracking-widest text-cocoa-500">{centerTop}</p>
            <p className="font-display font-black text-2xl leading-tight">{centerBottom}</p>
          </div>
        </div>

        <ul className="flex-1 w-full space-y-1.5 min-w-0">
          {slices.map((s) => (
            <li key={s.label} className="flex items-center gap-2 text-sm">
              <span className="w-3 h-3 rounded-sm border border-cocoa-900 shrink-0" style={{ background: s.color }} />
              <span className="font-bold truncate">{s.label}</span>
              <span className="ml-auto font-display font-extrabold whitespace-nowrap">Rs {s.value}</span>
              <span className="text-xs font-bold text-cocoa-500 w-9 text-right whitespace-nowrap">
                {Math.round((s.value / total) * 100)}%
              </span>
            </li>
          ))}
        </ul>
      </div>
    </ChartCard>
  );
}

export type BarPoint = { key: string; label: string; value: number; sub?: string; highlight?: boolean };

export function BarsCard({
  title,
  hint,
  points,
  emptyText,
}: {
  title: string;
  hint?: string;
  points: BarPoint[];
  emptyText: string;
}) {
  const max = Math.max(1, ...points.map((p) => p.value));
  const total = points.reduce((s, p) => s + p.value, 0);
  const anySale = points.some((p) => p.value > 0);
  const labelEvery = points.length > 20 ? 3 : points.length > 12 ? 2 : 1;

  return (
    <ChartCard title={title} hint={hint}>
      <div className="flex items-baseline gap-2 mt-1">
        <p className="text-xs font-black uppercase tracking-widest text-cocoa-500">Total</p>
        <p className="font-display font-black text-xl text-tang-600">Rs {total}</p>
      </div>

      {!anySale ? (
        <div className="h-48 flex items-center justify-center text-center text-sm font-semibold text-cocoa-500 px-6">
          {emptyText}
        </div>
      ) : (
        <div className="mt-4">
          <div className="relative h-48 border-b-2 border-cocoa-900">
            {[75, 50, 25].map((pct) => (
              <div
                key={pct}
                className="absolute left-0 right-0 border-t border-dashed border-cocoa-900/15"
                style={{ bottom: `${pct}%` }}
              />
            ))}
            <div className="absolute inset-0 flex items-end gap-[3px]">
              {points.map((p) => {
                const h = p.value > 0 ? Math.max((p.value / max) * 100, 6) : 2;
                return (
                  <div key={p.key} className="group relative flex-1 h-full flex flex-col justify-end min-w-[6px]">
                    <div className="relative w-full" style={{ height: `${h}%` }}>
                      <div
                        className={`absolute inset-0 rounded-t-lg border-2 border-cocoa-900 transition-transform duration-150 group-hover:-translate-y-1 ${
                          p.highlight
                            ? "bg-gradient-to-b from-leaf-400 to-leaf-600"
                            : p.value > 0
                              ? "bg-gradient-to-b from-tang-300 to-tang-600"
                              : "bg-cream-200"
                        }`}
                        style={{ boxShadow: p.value > 0 ? "0 4px 0 rgba(28,20,16,.25)" : "none" }}
                      />
                      <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap bg-cocoa-900 text-cream-50 text-[11px] font-bold px-2 py-1 rounded-lg z-10">
                        {p.sub ?? `Rs ${p.value}`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="flex gap-[3px] mt-1.5">
            {points.map((p, i) => (
              <span
                key={p.key}
                className={`flex-1 min-w-[6px] text-center text-[9px] font-bold ${
                  p.highlight ? "text-cocoa-900" : "text-cocoa-500"
                } ${i % labelEvery === 0 ? "opacity-100" : "opacity-0"}`}
              >
                {p.label}
              </span>
            ))}
          </div>
        </div>
      )}
    </ChartCard>
  );
}

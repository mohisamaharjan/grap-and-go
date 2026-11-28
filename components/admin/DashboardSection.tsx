"use client";

import { useMemo, useState } from "react";
import type { OwnerData, OwnerOrder } from "./types";
import { BarsCard, DonutCard, PALETTE, type BarPoint, type Slice } from "./Charts";

type Props = {
  data: OwnerData;
  error: string;
  onRetry: () => void;
  onStatus: (order: OwnerOrder, status: string) => void;
  onNotice: (msg: string) => void;
};

type Sel = { kind: "day"; key: string } | { kind: "range"; days: number };
type DayStat = { key: string; orders: number; salesRs: number };

const pad = (n: number) => String(n).padStart(2, "0");

function keyOf(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function dateFromKey(k: string): Date {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function shiftKey(k: string, days: number): string {
  const d = dateFromKey(k);
  d.setDate(d.getDate() + days);
  return keyOf(d);
}

function rangeKeys(endKey: string, n: number): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(shiftKey(endKey, -i));
  return out;
}

function longLabel(k: string): string {
  return dateFromKey(k).toLocaleDateString(undefined, {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });
}

function shortLabel(k: string): string {
  return dateFromKey(k).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

function weekdayLabel(k: string): string {
  return dateFromKey(k).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
}

function selLabel(sel: Sel, todayKey: string): string {
  if (sel.kind === "day") {
    if (sel.key === todayKey) return "Today";
    if (sel.key === shiftKey(todayKey, -1)) return "Yesterday";
    return longLabel(sel.key);
  }
  return `Last ${sel.days} days`;
}

export default function DashboardSection({ data, error, onRetry, onStatus, onNotice }: Props) {
  const todayKey = keyOf(new Date());
  const [sel, setSel] = useState<Sel>({ kind: "day", key: todayKey });

  const daily = useMemo(() => {
    const map = new Map<string, DayStat>();
    for (const o of data.orders) {
      const k = keyOf(new Date(o.createdAt));
      const cur = map.get(k) ?? { key: k, orders: 0, salesRs: 0 };
      cur.orders += 1;
      cur.salesRs += o.totalRs;
      map.set(k, cur);
    }
    return map;
  }, [data.orders]);

  const selKeys = useMemo(
    () => (sel.kind === "day" ? [sel.key] : rangeKeys(todayKey, sel.days)),
    [sel, todayKey],
  );
  const selSet = useMemo(() => new Set(selKeys), [selKeys]);

  const selectedOrders = useMemo(
    () => data.orders.filter((o) => selSet.has(keyOf(new Date(o.createdAt)))),
    [data.orders, selSet],
  );

  const rows: DayStat[] = selKeys.map((k) => daily.get(k) ?? { key: k, orders: 0, salesRs: 0 });
  const totalSales = rows.reduce((s, r) => s + r.salesRs, 0);
  const totalOrders = rows.reduce((s, r) => s + r.orders, 0);
  const avgRs = totalOrders > 0 ? Math.round(totalSales / totalOrders) : 0;
  const bestDay = rows.reduce<DayStat | null>((b, r) => (!b || r.salesRs > b.salesRs ? r : b), null);

  const topItem = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; salesRs: number }>();
    for (const o of selectedOrders) {
      for (const it of o.items) {
        const cur = map.get(it.name) ?? { name: it.name, qty: 0, salesRs: 0 };
        cur.qty += it.qty;
        cur.salesRs += it.priceRs * it.qty;
        map.set(it.name, cur);
      }
    }
    return [...map.values()].sort((a, b) => b.salesRs - a.salesRs)[0] ?? null;
  }, [selectedOrders]);

  const chartKeys = sel.kind === "day" ? rangeKeys(sel.key, 14) : selKeys;

  const barPoints: BarPoint[] = chartKeys.map((k) => {
    const stat = daily.get(k);
    return {
      key: k,
      label: String(dateFromKey(k).getDate()),
      value: stat?.salesRs ?? 0,
      sub: `${shortLabel(k)} · Rs ${stat?.salesRs ?? 0} · ${stat?.orders ?? 0} order${stat?.orders === 1 ? "" : "s"}`,
      highlight: sel.kind === "day" && k === sel.key,
    };
  });

  const productSlices: Slice[] = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of selectedOrders) {
      for (const it of o.items) map.set(it.name, (map.get(it.name) ?? 0) + it.priceRs * it.qty);
    }
    const sorted = [...map.entries()]
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value);
    const top = sorted.slice(0, 6);
    const rest = sorted.slice(6).reduce((s, x) => s + x.value, 0);
    const list = rest > 0 ? [...top, { label: "Other items", value: rest }] : top;
    return list.map((s, i) => ({ ...s, color: PALETTE[i % PALETTE.length] }));
  }, [selectedOrders]);

  const splitSlices: Slice[] = useMemo(() => {
    let list: { label: string; value: number }[] = [];
    if (sel.kind === "range") {
      const withSales = rows.filter((r) => r.salesRs > 0).sort((a, b) => b.salesRs - a.salesRs);
      const top = withSales.slice(0, 6).map((r) => ({ label: shortLabel(r.key), value: r.salesRs }));
      const rest = withSales.slice(6).reduce((s, r) => s + r.salesRs, 0);
      list = rest > 0 ? [...top, { label: "Other days", value: rest }] : top;
    } else {
      const buckets = [
        { label: "Before 9 AM", from: 0, to: 9 },
        { label: "9 AM – 12 PM", from: 9, to: 12 },
        { label: "12 – 4 PM", from: 12, to: 16 },
        { label: "4 – 8 PM", from: 16, to: 20 },
        { label: "After 8 PM", from: 20, to: 24 },
      ];
      const totals = buckets.map((b) => ({ label: b.label, value: 0 }));
      for (const o of selectedOrders) {
        const h = new Date(o.createdAt).getHours();
        const i = buckets.findIndex((b) => h >= b.from && h < b.to);
        if (i >= 0) totals[i].value += o.totalRs;
      }
      list = totals.filter((t) => t.value > 0);
    }
    return list.map((s, i) => ({ ...s, color: PALETTE[i % PALETTE.length] }));
  }, [sel, rows, selectedOrders]);

  const grouped = useMemo(() => {
    const map = new Map<string, OwnerOrder[]>();
    for (const o of selectedOrders) {
      const k = keyOf(new Date(o.createdAt));
      const arr = map.get(k) ?? [];
      arr.push(o);
      map.set(k, arr);
    }
    return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [selectedOrders]);

  const presets: { label: string; value: Sel }[] = [
    { label: "Today", value: { kind: "day", key: todayKey } },
    { label: "Yesterday", value: { kind: "day", key: shiftKey(todayKey, -1) } },
    { label: "Last 7 days", value: { kind: "range", days: 7 } },
    { label: "Last 30 days", value: { kind: "range", days: 30 } },
  ];

  const isPresetActive = (p: { value: Sel }) =>
    sel.kind === p.value.kind &&
    (sel.kind === "day" && p.value.kind === "day"
      ? sel.key === p.value.key
      : sel.kind === "range" && p.value.kind === "range"
        ? sel.days === p.value.days
        : false);

  return (
    <section className="space-y-8">
      <div>
        <h1 className="font-display font-black text-3xl">Dashboard</h1>
        <div className="grid grid-cols-2 gap-4 mt-4 max-w-lg">
          <div className="bg-white border-2 border-cocoa-900 rounded-3xl shadow-hard-sm p-5">
            <p className="text-xs font-black uppercase tracking-widest text-cocoa-500">Orders today</p>
            <p className="font-display font-black text-4xl mt-1">{data.today.orderCount}</p>
          </div>
          <div className="bg-white border-2 border-cocoa-900 rounded-3xl shadow-hard-sm p-5">
            <p className="text-xs font-black uppercase tracking-widest text-cocoa-500">Sales today</p>
            <p className="font-display font-black text-4xl mt-1">Rs {data.today.salesRs}</p>
          </div>
        </div>
      </div>

      {/* Date picker */}
      <div>
        <h2 className="font-display font-black text-2xl">Records by date</h2>
        <div className="flex flex-wrap items-center gap-2 mt-3">
          {presets.map((p) => (
            <button
              key={p.label}
              onClick={() => setSel(p.value)}
              className={`font-bold text-sm px-4 py-2 rounded-xl border-2 border-cocoa-900 ${
                isPresetActive(p) ? "bg-cocoa-900 text-cream-50 shadow-hard-sm" : "bg-white hover:bg-cream-100"
              }`}
            >
              {p.label}
            </button>
          ))}
          <label className="flex items-center gap-2 font-bold text-sm">
            <span className="text-cocoa-700">Pick a date</span>
            <input
              type="date"
              className="field py-1.5 w-40"
              value={sel.kind === "day" ? sel.key : todayKey}
              onChange={(e) => {
                if (e.target.value) setSel({ kind: "day", key: e.target.value });
              }}
            />
          </label>
        </div>

        {/* Money report */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
          <div className="bg-white border-2 border-cocoa-900 rounded-3xl shadow-hard-sm p-4">
            <p className="text-xs font-black uppercase tracking-widest text-cocoa-500">{selLabel(sel, todayKey)} · money</p>
            <p className="font-display font-black text-3xl mt-1">Rs {totalSales}</p>
          </div>
          <div className="bg-white border-2 border-cocoa-900 rounded-3xl shadow-hard-sm p-4">
            <p className="text-xs font-black uppercase tracking-widest text-cocoa-500">Orders</p>
            <p className="font-display font-black text-3xl mt-1">{totalOrders}</p>
          </div>
          <div className="bg-white border-2 border-cocoa-900 rounded-3xl shadow-hard-sm p-4">
            <p className="text-xs font-black uppercase tracking-widest text-cocoa-500">Average order</p>
            <p className="font-display font-black text-3xl mt-1">Rs {avgRs}</p>
          </div>
          <div className="bg-white border-2 border-cocoa-900 rounded-3xl shadow-hard-sm p-4">
            <p className="text-xs font-black uppercase tracking-widest text-cocoa-500">
              {sel.kind === "range" && bestDay && bestDay.salesRs > 0 ? `Best day · ${shortLabel(bestDay.key)}` : "Top seller"}
            </p>
            <p className="font-display font-black text-3xl mt-1">
              {sel.kind === "range" && bestDay && bestDay.salesRs > 0
                ? `Rs ${bestDay.salesRs}`
                : topItem
                  ? `× ${topItem.qty}`
                  : "–"}
            </p>
            <p className="text-xs font-bold text-cocoa-500 mt-0.5 truncate">
              {topItem ? topItem.name : sel.kind === "range" && bestDay ? weekdayLabel(bestDay.key) : "No sales in this period"}
            </p>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid sm:grid-cols-2 gap-4">
        <DonutCard
          title="Money by product"
          hint={selLabel(sel, todayKey)}
          slices={productSlices}
          emptyText="No sales recorded for this period yet."
          centerTop="Money"
          centerBottom={`Rs ${totalSales}`}
        />
        <DonutCard
          title={sel.kind === "range" ? "Money by day" : "Money by time of day"}
          hint={sel.kind === "range" ? `${sel.days} days` : "Order hours"}
          slices={splitSlices}
          emptyText="No sales recorded for this period yet."
          centerTop={sel.kind === "range" ? "Best day" : "Top hours"}
          centerBottom={`Rs ${Math.max(0, ...splitSlices.map((s) => s.value))}`}
        />
      </div>

      <BarsCard
        title="Sales by day"
        hint={`${chartKeys.length} day${chartKeys.length === 1 ? "" : "s"}`}
        points={barPoints}
        emptyText="No sales recorded yet — the graph fills up as sales come in."
      />

      {/* Daily record rows */}
      {sel.kind === "range" && (
        <div className="bg-white border-2 border-cocoa-900 rounded-[1.75rem] shadow-hard-sm p-5 sm:p-6">
          <h3 className="font-display font-extrabold text-xl">Daily record</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-black uppercase tracking-widest text-cocoa-500 border-b-2 border-cocoa-900/20">
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3 text-right">Orders</th>
                  <th className="py-2 text-right">Money</th>
                </tr>
              </thead>
              <tbody>
                {[...rows].reverse().map((r) => (
                  <tr key={r.key} className="border-b border-cocoa-900/10 last:border-0">
                    <td className="py-2 pr-3 font-bold">{longLabel(r.key)}</td>
                    <td className="py-2 pr-3 text-right font-semibold">{r.orders}</td>
                    <td className={`py-2 text-right font-display font-black ${r.salesRs > 0 ? "text-tang-600" : "text-cocoa-500"}`}>
                      Rs {r.salesRs}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Orders */}
      <div>
        <h2 className="font-display font-black text-2xl">Orders · {selLabel(sel, todayKey)}</h2>
        {error && (
          <div className="bg-white border-2 border-cocoa-900 rounded-2xl p-4 shadow-hard-sm mt-4">
            <p className="font-bold">{error}</p>
            <button onClick={onRetry} className="btn-gloss text-white font-bold px-4 py-2 rounded-xl border-2 border-cocoa-900 mt-3">
              Try again
            </button>
          </div>
        )}
        <div className="space-y-5 mt-4">
          {!error && selectedOrders.length === 0 && (
            <p className="text-cocoa-700 font-semibold">No orders recorded for {selLabel(sel, todayKey)}.</p>
          )}
          {grouped.map(([dayKey, orders]) => (
            <div key={dayKey}>
              <p className="text-xs font-black uppercase tracking-widest text-cocoa-500">
                {longLabel(dayKey)}
                {" · "}
                {orders.length} order{orders.length === 1 ? "" : "s"} · Rs {orders.reduce((s, o) => s + o.totalRs, 0)}
              </p>
              <div className="space-y-3 mt-2">
                {orders.map((o) => (
                  <article key={o.id} className="bg-white border-2 border-cocoa-900 rounded-3xl shadow-hard-sm p-4 sm:p-5">
                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        className={`font-display font-black text-xl px-3 py-1 rounded-xl border-2 border-cocoa-900 ${
                          o.status === "ready" ? "bg-leaf-500 text-white" : o.status === "picked_up" ? "bg-cream-200 text-cocoa-500" : "bg-cream-100"
                        }`}
                      >
                        {o.code}
                      </span>
                      <div className="leading-tight">
                        <p className="font-bold">{o.customerName} · {o.phone}</p>
                        <p className="text-xs text-cocoa-500">{new Date(o.createdAt).toLocaleString()}</p>
                      </div>
                      <p className="ml-auto font-display font-extrabold text-lg">Rs {o.totalRs}</p>
                    </div>
                    <ul className="mt-2 text-sm font-semibold text-cocoa-700">
                      {o.items.map((i, idx) => (
                        <li key={idx}>{i.name} × {i.qty} — Rs {i.priceRs * i.qty}</li>
                      ))}
                    </ul>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {o.status === "preparing" && (
                        <button
                          onClick={() => { onStatus(o, "ready"); onNotice(`${o.code} marked ready.`); }}
                          className="btn-gloss-green text-white font-bold px-4 py-2 rounded-xl border-2 border-cocoa-900"
                        >
                          Mark ready
                        </button>
                      )}
                      {o.status === "ready" && (
                        <>
                          <button
                            onClick={() => { onStatus(o, "picked_up"); onNotice(`${o.code} picked up.`); }}
                            className="btn-gloss text-white font-bold px-4 py-2 rounded-xl border-2 border-cocoa-900"
                          >
                            Picked up
                          </button>
                          <button
                            onClick={() => onStatus(o, "preparing")}
                            className="font-bold px-4 py-2 rounded-xl border-2 border-cocoa-900 bg-white"
                          >
                            Back to preparing
                          </button>
                        </>
                      )}
                      {o.status === "picked_up" && <span className="font-bold text-cocoa-500">Done — picked up</span>}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

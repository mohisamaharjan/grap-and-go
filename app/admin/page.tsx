"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Logo from "@/components/Logo";
import DashboardSection from "@/components/admin/DashboardSection";
import ProductsSection from "@/components/admin/ProductsSection";
import BackupsSection from "@/components/admin/BackupsSection";
import SecuritySection from "@/components/admin/SecuritySection";
import { api, type BackupInfo, type OwnerData, type OwnerOrder, type SectionId } from "@/components/admin/types";

const NAV: { id: SectionId; label: string; hint: string }[] = [
  { id: "dashboard", label: "Dashboard", hint: "Today & orders" },
  { id: "products", label: "Products", hint: "Add & edit menu" },
  { id: "data", label: "Data & backup", hint: "Save / restore" },
  { id: "security", label: "Security", hint: "PIN & lock" },
];

export default function AdminPage() {
  const [authState, setAuthState] = useState<{ pinSet: boolean; authed: boolean } | null>(null);
  const [pin, setPin] = useState("");
  const [pinConfirm, setPinConfirm] = useState("");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  const [tab, setTab] = useState<SectionId>("dashboard");
  const [data, setData] = useState<OwnerData | null>(null);
  const [dataError, setDataError] = useState("");
  const [backups, setBackups] = useState<BackupInfo[]>([]);
  const [notice, setNotice] = useState<{ id: number; text: string } | null>(null);
  const noticeSeq = useRef(0);

  // Every message shows instantly and clears itself — nothing stays stuck on screen.
  const pushNotice = useCallback((text: string) => {
    noticeSeq.current += 1;
    setNotice({ id: noticeSeq.current, text });
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(t);
  }, [notice]);

  const loadData = useCallback(async (opts?: { quiet?: boolean }) => {
    try {
      const [d, b] = await Promise.all([api("/api/owner/data"), api("/api/owner/backups")]);
      setData(d);
      setBackups(b.backups);
      setDataError("");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not load counter data.";
      if (opts?.quiet && /sign-in required/i.test(msg)) return;
      setDataError(msg);
    }
  }, []);

  const loadAuth = useCallback(async () => {
    try {
      setAuthState(await api("/api/auth/state"));
    } catch {
      setAuthState({ pinSet: true, authed: false });
    }
  }, []);

  // Auth and counter data are requested together so the panel opens in one round trip.
  useEffect(() => {
    loadAuth();
    loadData({ quiet: true });
  }, [loadAuth, loadData]);

  async function submitPin() {
    setAuthError("");
    if (!/^\d{4,8}$/.test(pin)) return setAuthError("PIN must be 4–8 digits.");
    if (authState && !authState.pinSet && pin !== pinConfirm) return setAuthError("The two PINs do not match.");
    setAuthBusy(true);
    try {
      await api(authState?.pinSet ? "/api/auth/login" : "/api/auth/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      setPin("");
      setPinConfirm("");
      await loadAuth();
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : "Sign-in failed.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function lock() {
    await api("/api/auth/logout", { method: "POST" }).catch(() => {});
    setData(null);
    setBackups([]);
    setNotice(null);
    setTab("dashboard");
    await loadAuth();
  }

  async function setStatus(order: OwnerOrder, status: string) {
    try {
      await api(`/api/owner/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      loadData();
    } catch (e) {
      pushNotice(e instanceof Error ? e.message : "Could not update the order.");
    }
  }

  const header = (
    <header className="sticky top-0 z-40 bg-cream-50/95 backdrop-blur border-b-2 border-cocoa-900 shadow-soft">
      <div className="mx-auto max-w-6xl px-4 py-2.5 flex items-center gap-3">
        <Logo size={44} />
        <div className="leading-none">
          <p className="font-display font-black text-xl tracking-tight">Grab & Go</p>
          <p className="text-[11px] font-bold uppercase tracking-widest text-tang-600">Admin panel</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Link href="/" className="text-sm font-bold hover:text-tang-600">Shop front</Link>
          {authState?.authed && (
            <button onClick={lock} className="btn-ink rounded-xl px-3.5 py-2 text-sm font-bold">Lock</button>
          )}
        </div>
      </div>
    </header>
  );

  if (authState === null) {
    return <main className="min-h-screen">{header}<p className="p-8 font-bold">Loading…</p></main>;
  }

  if (!authState.authed) {
    const setup = !authState.pinSet;
    return (
      <main className="min-h-screen">
        {header}
        <section className="mx-auto max-w-md px-4 pt-12">
          <div className="bg-white border-2 border-cocoa-900 rounded-[1.75rem] shadow-hard p-6 sm:p-8">
            <div className="flex justify-center"><Logo size={84} /></div>
            <h1 className="font-display font-black text-2xl text-center mt-4">
              {setup ? "Create your owner PIN" : "Owner sign-in"}
            </h1>
            <p className="text-center text-cocoa-700 text-sm mt-1">
              {setup
                ? "First open: choose a 4–8 digit PIN. Only you should know it — it protects sales, prices and backups."
                : "Enter your owner PIN to open the counter."}
            </p>
            <label className="block mt-5">
              <span className="text-sm font-bold">{setup ? "New PIN" : "PIN"}</span>
              <input
                className="field mt-1 text-center text-2xl tracking-[0.4em] font-display font-black"
                type="password" inputMode="numeric" autoComplete="off" maxLength={8}
                value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                onKeyDown={(e) => e.key === "Enter" && !setup && submitPin()}
              />
            </label>
            {setup && (
              <label className="block mt-4">
                <span className="text-sm font-bold">Type it again</span>
                <input
                  className="field mt-1 text-center text-2xl tracking-[0.4em] font-display font-black"
                  type="password" inputMode="numeric" autoComplete="off" maxLength={8}
                  value={pinConfirm} onChange={(e) => setPinConfirm(e.target.value.replace(/\D/g, ""))}
                  onKeyDown={(e) => e.key === "Enter" && submitPin()}
                />
              </label>
            )}
            {authError && <p className="mt-3 font-bold text-red-700 text-center">{authError}</p>}
            <button onClick={submitPin} disabled={authBusy} className="btn-gloss w-full text-white font-display font-extrabold text-lg py-3.5 rounded-2xl border-2 border-cocoa-900 mt-6 disabled:opacity-60">
              {authBusy ? "Please wait…" : setup ? "Set PIN & open counter" : "Open counter"}
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen">
      {header}
      <div className="mx-auto max-w-6xl px-4 py-6">
        <div className="lg:grid lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-7 items-start">
          <aside className="lg:sticky lg:top-[76px] mb-6 lg:mb-0">
            <nav className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0">
              {NAV.map((n) => {
                const active = tab === n.id;
                return (
                  <button
                    key={n.id}
                    onClick={() => { setTab(n.id); setNotice(null); }}
                    aria-current={active ? "page" : undefined}
                    className={`shrink-0 text-left rounded-2xl border-2 border-cocoa-900 px-4 py-2.5 transition ${
                      active
                        ? "bg-cocoa-900 text-cream-50 shadow-hard-sm"
                        : "bg-white hover:bg-cream-100"
                    }`}
                  >
                    <span className="block font-display font-extrabold leading-tight whitespace-nowrap">{n.label}</span>
                    <span className={`hidden lg:block text-[11px] font-bold uppercase tracking-wider ${active ? "text-tang-300" : "text-cocoa-500"}`}>
                      {n.hint}
                    </span>
                  </button>
                );
              })}
            </nav>
          </aside>

          <div className="min-w-0 space-y-6">
            {notice && (
              <p
                key={notice.id}
                className="bg-cream-100 border-2 border-cocoa-900 rounded-2xl px-4 py-3 font-bold shadow-hard-sm"
              >
                {notice.text}
              </p>
            )}

            {!data && dataError && (
              <div className="bg-white border-2 border-cocoa-900 rounded-2xl p-4 shadow-hard-sm">
                <p className="font-bold">{dataError}</p>
                <button onClick={() => loadData()} className="btn-gloss text-white font-bold px-4 py-2 rounded-xl border-2 border-cocoa-900 mt-3">
                  Try again
                </button>
              </div>
            )}

            {tab === "dashboard" &&
              (data ? (
                <DashboardSection data={data} error={dataError} onRetry={loadData} onStatus={setStatus} onNotice={pushNotice} />
              ) : (
                !dataError && <p className="font-bold">Loading counter data…</p>
              ))}

            {tab === "products" && (
              <ProductsSection items={data?.menu ?? []} onChanged={loadData} onNotice={pushNotice} />
            )}

            {tab === "data" && <BackupsSection backups={backups} onChanged={loadData} onNotice={pushNotice} />}

            {tab === "security" && <SecuritySection onNotice={pushNotice} onLock={lock} />}
          </div>
        </div>
      </div>
    </main>
  );
}

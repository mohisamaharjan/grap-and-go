"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Logo from "@/components/Logo";

type MenuItem = {
  id: number;
  slug: string;
  name: string;
  description: string;
  heatNote: string;
  priceRs: number;
  soldOut: boolean;
};

type Board = { preparing: string[]; ready: string[] };

type TrackResult = {
  code: string;
  status: string;
  totalRs: number;
  customerName: string;
  items: { name: string; priceRs: number; qty: number }[];
};

// Photos live in public/menu/<slug>.jpg — any product without its own photo
// falls back to the coffee shot, then hides the image if that is missing too.
const FALLBACK_IMG = "/menu/hot-coffee.jpg";

const STATUS_LABEL: Record<string, string> = {
  preparing: "Being prepared",
  ready: "READY — come and grab it",
  picked_up: "Picked up. Enjoy!",
};

export default function HomePage() {
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [menuError, setMenuError] = useState("");
  const [qty, setQty] = useState<Record<number, number>>({});
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [placing, setPlacing] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [placed, setPlaced] = useState<{ code: string; totalRs: number } | null>(null);
  const [board, setBoard] = useState<Board>({ preparing: [], ready: [] });
  const [trackCode, setTrackCode] = useState("");
  const [tracked, setTracked] = useState<TrackResult | null>(null);
  const [trackError, setTrackError] = useState("");
  const orderRef = useRef<HTMLDivElement>(null);

  const loadMenu = useCallback(async () => {
    try {
      const r = await fetch("/api/menu", { cache: "no-store" });
      if (!r.ok) throw new Error();
      const d = await r.json();
      setMenu(d.items);
      setMenuError("");
    } catch {
      setMenuError("Menu could not load. Check your connection and try again.");
    }
  }, []);

  const loadBoard = useCallback(async () => {
    try {
      const r = await fetch("/api/board", { cache: "no-store" });
      if (r.ok) setBoard(await r.json());
    } catch {
      /* board is best-effort */
    }
  }, []);

  useEffect(() => {
    loadMenu();
    loadBoard();
    const menuT = setInterval(loadMenu, 5000);
    const boardT = setInterval(loadBoard, 8000);
    const refresh = () => {
      if (document.visibilityState === "visible") {
        loadMenu();
        loadBoard();
      }
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(menuT);
      clearInterval(boardT);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [loadMenu, loadBoard]);

  const cart = useMemo(
    () =>
      menu
        .filter((m) => (qty[m.id] ?? 0) > 0)
        .map((m) => ({ item: m, qty: qty[m.id] })),
    [menu, qty]
  );
  const cartTotal = cart.reduce((s, c) => s + c.item.priceRs * c.qty, 0);
  const cartCount = cart.reduce((s, c) => s + c.qty, 0);

  async function placeOrder() {
    setOrderError("");
    if (cart.length === 0) return setOrderError("Pick at least one item first.");
    if (name.trim().length < 1) return setOrderError("Your name is required.");
    if (phone.trim().length < 7) return setOrderError("Enter a valid phone number.");
    setPlacing(true);
    try {
      const r = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name.trim(),
          phone: phone.trim(),
          items: cart.map((c) => ({ menuItemId: c.item.id, qty: c.qty })),
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "Order failed");
      setPlaced({ code: d.code, totalRs: d.totalRs });
      setQty({});
      loadBoard();
    } catch (e) {
      setOrderError(e instanceof Error ? e.message : "Order failed. Try again.");
    } finally {
      setPlacing(false);
    }
  }

  async function track() {
    setTrackError("");
    setTracked(null);
    const code = trackCode.trim().toUpperCase();
    if (!code) return setTrackError("Enter your pickup code, e.g. G-101");
    try {
      const r = await fetch(`/api/orders/track?code=${encodeURIComponent(code)}`);
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "Not found");
      setTracked(d);
    } catch (e) {
      setTrackError(e instanceof Error ? e.message : "Could not track that code.");
    }
  }

  return (
    <main className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-cream-50/95 backdrop-blur border-b-2 border-cocoa-900 shadow-soft">
        <div className="mx-auto max-w-6xl px-4 py-2.5 flex items-center gap-3">
          <Logo size={44} />
          <div className="leading-none">
            <p className="font-display font-black text-xl tracking-tight">Grab &amp; Go</p>
            <p className="text-[11px] font-bold uppercase tracking-widest text-tang-600">Zero waiting</p>
          </div>
          <nav className="ml-auto flex items-center gap-2 sm:gap-4 text-sm font-bold">
            <a href="#menu" className="hidden sm:inline hover:text-tang-600">Menu</a>
            <a href="#board" className="hidden sm:inline hover:text-tang-600">Pickup board</a>
            <a href="#track" className="hidden sm:inline hover:text-tang-600">Track</a>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pt-10 pb-8 grid gap-8 md:grid-cols-2 items-center">
        <div>
          <p className="inline-block bg-cocoa-900 text-cream-50 text-xs font-black uppercase tracking-widest px-3 py-1.5 rounded-full">
            For office runs &amp; busy hands
          </p>
          <h1 className="font-display font-black text-5xl sm:text-6xl leading-[0.95] mt-4">
            Order ahead.<br />Walk in.<br /><span className="text-tang-500">Grab &amp; go.</span>
          </h1>
          <p className="mt-4 text-lg text-cocoa-700 max-w-md">
            Coffee and hot food at prices every worker can afford — blue collar, white collar, no collar.
            No queue, no waiting: your bag is ready when you are.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#menu" className="btn-gloss text-white font-display font-extrabold px-6 py-3 rounded-2xl border-2 border-cocoa-900">
              Order now — from Rs 60
            </a>
            <a href="#board" className="bg-white font-display font-extrabold px-6 py-3 rounded-2xl border-2 border-cocoa-900 shadow-hard-sm">
              See pickup board
            </a>
          </div>
          <div className="mt-7 flex flex-wrap gap-2 text-xs font-black uppercase tracking-wide">
            {["1 · Pick your items", "2 · Get a code", "3 · Grab & go"].map((s) => (
              <span key={s} className="bg-cream-100 border-2 border-cocoa-900 rounded-full px-3 py-1.5 shadow-hard-sm">{s}</span>
            ))}
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-md">
          <div className="absolute inset-0 translate-x-3 translate-y-3 rounded-[2rem] bg-tang-500 border-2 border-cocoa-900" />
          <div className="relative rounded-[2rem] border-2 border-cocoa-900 overflow-hidden shadow-lift min-h-[20rem]">
            <img src="/menu/hero.jpg" alt="Coffee and food" className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-cocoa-900/55" />
            <div className="relative p-6 flex flex-col justify-center min-h-[20rem]">
              <p className="font-display font-black text-2xl text-center leading-tight text-cream-50">Hot, ready &amp;<br />waiting for you</p>
              <p className="text-center text-cream-200 mt-2 text-sm">Average pickup time: under a minute.</p>
            </div>
          </div>
          <span className="absolute -right-2 top-6 bg-leaf-500 text-white font-display font-extrabold text-sm px-3 py-1.5 rounded-full border-2 border-cocoa-900 shadow-hard-sm rotate-[4deg]">
            READY-GRAB IT
          </span>
          <span className="absolute -left-2 bottom-8 bg-white font-display font-extrabold text-sm px-3 py-1.5 rounded-full border-2 border-cocoa-900 shadow-hard-sm rotate-[-3deg]">
            From Rs 60
          </span>
        </div>
      </section>

      {/* Pickup board */}
      <section id="board" className="mx-auto max-w-6xl px-4 pb-10">
        <div className="board-panel rounded-[1.75rem] border-2 border-cocoa-900 p-5 sm:p-7 text-cream-50">
          <div className="flex items-baseline justify-between gap-3 flex-wrap">
            <h2 className="font-display font-black text-2xl sm:text-3xl">Live pickup board</h2>
            <p className="text-cream-200 text-sm">Refreshes automatically</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-5 mt-5">
            <div>
              <p className="font-display font-extrabold uppercase tracking-widest text-cream-200 text-sm mb-3">Preparing</p>
              <div className="flex flex-wrap gap-2">
                {board.preparing.length === 0 && <p className="text-cream-200/70 text-sm">Nothing preparing right now.</p>}
                {board.preparing.map((c) => (
                  <span key={c} className="prep-chip text-cocoa-900 font-display font-black text-lg px-4 py-2 rounded-xl">{c}</span>
                ))}
              </div>
            </div>
            <div>
              <p className="font-display font-extrabold uppercase tracking-widest text-leaf-400 text-sm mb-3">Ready — grab yours</p>
              <div className="flex flex-wrap gap-2">
                {board.ready.length === 0 && <p className="text-cream-200/70 text-sm">No bags waiting yet.</p>}
                {board.ready.map((c) => (
                  <span key={c} className="ready-chip text-white font-display font-black text-lg px-4 py-2 rounded-xl">{c}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Menu + order */}
      <section id="menu" className="mx-auto max-w-6xl px-4 pb-10">
        <h2 className="font-display font-black text-3xl sm:text-4xl">The whole menu. Four things, done right.</h2>
        <p className="text-cocoa-700 mt-1">Small menu = fast kitchen = your order is never stuck in a queue.</p>
        {menuError && (
          <div className="mt-5 bg-white border-2 border-cocoa-900 rounded-2xl p-4 shadow-hard-sm">
            <p className="font-bold">{menuError}</p>
            <button onClick={loadMenu} className="btn-gloss text-white font-bold px-4 py-2 rounded-xl border-2 border-cocoa-900 mt-3">Try again</button>
          </div>
        )}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-6">
          {menu.map((m) => {
            const q = qty[m.id] ?? 0;
            return (
              <article key={m.id} className="card-lift bg-white border-2 border-cocoa-900 rounded-[1.5rem] overflow-hidden shadow-hard flex flex-col">
                <div className="h-48 relative overflow-hidden bg-gradient-to-br from-tang-200 via-cream-100 to-cream-200">
                  <img
                    src={`/menu/${m.slug}.jpg`}
                    alt={m.name}
                    loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover"
                    onError={(e) => {
                      const el = e.currentTarget;
                      if (el.dataset.fallback === "1") {
                        el.style.display = "none";
                        return;
                      }
                      el.dataset.fallback = "1";
                      el.src = FALLBACK_IMG;
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-cocoa-900/70 via-cocoa-900/10 to-transparent" />
                  {m.soldOut && (
                    <span className="absolute top-3 right-3 bg-white text-red-700 text-[11px] font-black tracking-widest px-2.5 py-1 rounded-full border-2 border-red-700">SOLD OUT</span>
                  )}
                <p className="absolute bottom-3 left-4 font-display font-black text-white text-3xl drop-shadow-[2px_2px_0_rgba(28,20,16,.45)]">Rs {m.priceRs}</p>
                </div>
                <div className="p-4 flex flex-col flex-1">
                  <h3 className="font-display font-extrabold text-lg leading-tight">{m.name}</h3>
                  <p className="text-sm text-cocoa-700 mt-1 flex-1">{m.description}</p>
                  <p className="text-xs font-black text-tang-700 mt-2">{m.heatNote}</p>
                  <div className="flex items-center justify-between mt-4">
                    <div className="flex items-center gap-2">
                      <button
                        aria-label={`Remove one ${m.name}`}
                        disabled={m.soldOut || q === 0}
                        onClick={() => setQty((s) => ({ ...s, [m.id]: Math.max(0, (s[m.id] ?? 0) - 1) }))}
                        className="w-9 h-9 rounded-xl border-2 border-cocoa-900 bg-cream-100 font-black disabled:opacity-40"
                      >−</button>
                      <span className="font-display font-black text-lg w-6 text-center">{q}</span>
                      <button
                        aria-label={`Add one ${m.name}`}
                        disabled={m.soldOut}
                        onClick={() => setQty((s) => ({ ...s, [m.id]: Math.min(20, (s[m.id] ?? 0) + 1) }))}
                        className="w-9 h-9 rounded-xl border-2 border-cocoa-900 bg-tang-500 text-white font-black disabled:opacity-40"
                      >+</button>
                    </div>
                    <span className="font-display font-extrabold">{q > 0 ? `Rs ${m.priceRs * q}` : ""}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Order panel */}
        <div ref={orderRef} className="mt-8 bg-white border-2 border-cocoa-900 rounded-[1.75rem] shadow-hard p-5 sm:p-7">
          {placed ? (
            <div className="text-center py-4">
              <p className="font-display font-black text-xl">Your pickup code</p>
              <p className="font-display font-black text-7xl text-tang-500 my-3">{placed.code}</p>
              <p className="font-bold">Total: Rs {placed.totalRs} — pay at the counter when you grab it.</p>
              <p className="text-cocoa-700 mt-1">Watch the board above: when {placed.code} turns green, walk in and take your bag.</p>
              <button onClick={() => setPlaced(null)} className="btn-ink font-bold px-5 py-2.5 rounded-xl mt-5">Place another order</button>
            </div>
          ) : (
            <>
              <h3 className="font-display font-black text-2xl">Get my code</h3>
              {cart.length > 0 ? (
                <ul className="mt-3 space-y-1 text-sm font-semibold">
                  {cart.map((c) => (
                    <li key={c.item.id} className="flex justify-between border-b border-dashed border-cocoa-900/25 pb-1">
                      <span>{c.item.name} × {c.qty}</span><span>Rs {c.item.priceRs * c.qty}</span>
                    </li>
                  ))}
                  <li className="flex justify-between font-display font-extrabold text-base pt-1"><span>Total</span><span>Rs {cartTotal}</span></li>
                </ul>
              ) : (
                <p className="text-cocoa-700 mt-2">Tap + on the items above, then fill this in.</p>
              )}
              <div className="grid sm:grid-cols-2 gap-4 mt-4">
                <label className="block">
                  <span className="text-sm font-bold">Your name</span>
                  <input className="field mt-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ram Sharma" maxLength={80} />
                </label>
                <label className="block">
                  <span className="text-sm font-bold">Phone number</span>
                  <input className="field mt-1" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98XXXXXXXX" inputMode="tel" maxLength={20} />
                </label>
              </div>
              {orderError && <p className="mt-3 font-bold text-red-700">{orderError}</p>}
              <button onClick={placeOrder} disabled={placing} className="btn-gloss text-white font-display font-extrabold text-lg px-7 py-3.5 rounded-2xl border-2 border-cocoa-900 mt-5 disabled:opacity-60">
                {placing ? "Placing…" : "Get my code"}
              </button>
            </>
          )}
        </div>
      </section>

      {/* Track */}
      <section id="track" className="mx-auto max-w-6xl px-4 pb-12">
        <div className="bg-cream-100 border-2 border-cocoa-900 rounded-[1.75rem] shadow-hard-sm p-5 sm:p-7">
          <h2 className="font-display font-black text-2xl">Track your order</h2>
          <div className="flex flex-col sm:flex-row gap-3 mt-4">
            <input
              className="field sm:max-w-xs uppercase"
              value={trackCode}
              onChange={(e) => setTrackCode(e.target.value)}
              placeholder="G-101"
              maxLength={10}
              onKeyDown={(e) => e.key === "Enter" && track()}
            />
            <button onClick={track} className="btn-ink font-display font-extrabold px-6 py-3 rounded-xl">Track</button>
          </div>
          {trackError && <p className="mt-3 font-bold text-red-700">{trackError}</p>}
          {tracked && (
            <div className="mt-4 bg-white border-2 border-cocoa-900 rounded-2xl p-4">
              <p className="font-display font-black text-xl">
                {tracked.code}: <span className={tracked.status === "ready" ? "text-leaf-600" : ""}>{STATUS_LABEL[tracked.status] ?? tracked.status}</span>
              </p>
              <ul className="mt-2 text-sm font-semibold space-y-0.5">
                {tracked.items.map((i, idx) => (
                  <li key={idx} className="flex justify-between max-w-sm"><span>{i.name} × {i.qty}</span><span>Rs {i.priceRs * i.qty}</span></li>
                ))}
              </ul>
              <p className="font-display font-extrabold mt-2">Total: Rs {tracked.totalRs}</p>
            </div>
          )}
        </div>
      </section>

      <footer className="border-t-2 border-cocoa-900 bg-cream-100">
        <div className="mx-auto max-w-6xl px-4 py-8 grid gap-6 sm:grid-cols-3">
          <div className="flex items-center gap-3">
            <Logo size={38} />
            <div className="leading-tight">
              <p className="font-display font-black">Grab &amp; Go</p>
              <p className="text-xs text-cocoa-700">Coffee &amp; hot food for people in a hurry.</p>
            </div>
          </div>
          <nav className="flex flex-col gap-1 text-sm font-bold">
            <a href="#menu" className="hover:text-tang-600">Menu</a>
            <a href="#board" className="hover:text-tang-600">Pickup board</a>
            <a href="#track" className="hover:text-tang-600">Track order</a>
            <Link href="/admin" className="hover:text-tang-600">Admin panel</Link>
          </nav>
          <div className="text-sm text-cocoa-700 sm:text-right">
            <p>Open daily · Walk in, grab &amp; go</p>
            <p className="mt-1 text-xs">© 2026 Grab &amp; Go. All rights reserved.</p>
          </div>
        </div>
      </footer>

      {/* Sticky order bar (mobile) */}
      {cartCount > 0 && !placed && (
        <button
          onClick={() => orderRef.current?.scrollIntoView({ behavior: "smooth" })}
          className="btn-gloss fixed bottom-4 left-4 right-4 z-40 text-white font-display font-extrabold text-lg py-3.5 rounded-2xl border-2 border-cocoa-900 sm:hidden"
        >
          {cartCount} item{cartCount > 1 ? "s" : ""} · Rs {cartTotal} — Get my code
        </button>
      )}
    </main>
  );
}

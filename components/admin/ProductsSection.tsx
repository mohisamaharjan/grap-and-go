"use client";

import { useEffect, useRef, useState } from "react";
import { api, type OwnerMenuItem } from "./types";

type Props = {
  items: OwnerMenuItem[];
  onChanged: () => void;
  onNotice: (msg: string) => void;
};

type FormState = { name: string; price: string; description: string; heatNote: string };

const blank: FormState = { name: "", price: "", description: "", heatNote: "" };

export default function ProductsSection({ items, onChanged, onNotice }: Props) {
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");

  // Local, instant changes. They are dropped as soon as fresh data arrives from the server.
  const [overrides, setOverrides] = useState<Record<number, Partial<OwnerMenuItem>>>({});
  const [removed, setRemoved] = useState<number[]>([]);
  const [temp, setTemp] = useState<OwnerMenuItem | null>(null);
  const prevItems = useRef(items);

  useEffect(() => {
    if (items !== prevItems.current) {
      setOverrides({});
      setRemoved([]);
      setTemp(null);
    }
    prevItems.current = items;
  }, [items]);

  function revert(id: number) {
    setOverrides((o) => {
      const next = { ...o };
      delete next[id];
      return next;
    });
  }

  async function create(values: FormState) {
    setBusy(true);
    setFormError("");
    setTemp({
      id: -1, slug: "tmp", name: values.name, priceRs: Number(values.price),
      description: values.description, heatNote: values.heatNote, soldOut: false,
    });
    onNotice(`${values.name} is on the menu.`);
    try {
      await api("/api/owner/menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name,
          priceRs: Number(values.price),
          description: values.description,
          heatNote: values.heatNote,
        }),
      });
      setAdding(false);
      onChanged();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not add the product.";
      setTemp(null);
      setFormError(msg);
      onNotice(msg);
    } finally {
      setBusy(false);
    }
  }

  async function update(item: OwnerMenuItem, values: FormState) {
    setBusy(true);
    setFormError("");
    setOverrides((o) => ({
      ...o,
      [item.id]: {
        ...o[item.id],
        name: values.name,
        priceRs: Number(values.price),
        description: values.description,
        heatNote: values.heatNote,
      },
    }));
    onNotice(`${values.name} saved.`);
    try {
      await api(`/api/owner/menu/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name,
          priceRs: Number(values.price),
          description: values.description,
          heatNote: values.heatNote,
        }),
      });
      setEditingId(null);
      onChanged();
    } catch (e) {
      revert(item.id);
      const msg = e instanceof Error ? e.message : "Could not save the product.";
      setFormError(msg);
      onNotice(msg);
    } finally {
      setBusy(false);
    }
  }

  async function toggleSoldOut(item: OwnerMenuItem, soldOut: boolean) {
    setOverrides((o) => ({ ...o, [item.id]: { ...o[item.id], soldOut } }));
    onNotice(`${item.name} ${soldOut ? "marked sold out" : "is back on the menu"}.`);
    try {
      await api(`/api/owner/menu/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ soldOut }),
      });
      onChanged();
    } catch (e) {
      revert(item.id);
      onNotice(e instanceof Error ? e.message : "Could not update the product.");
    }
  }

  async function remove(item: OwnerMenuItem) {
    if (!window.confirm(`Delete "${item.name}" from the menu?\n\nPast orders keep their own copy of the name and price.`)) return;
    if (editingId === item.id) setEditingId(null);
    setRemoved((r) => [...r, item.id]);
    onNotice(`${item.name} deleted.`);
    try {
      await api(`/api/owner/menu/${item.id}`, { method: "DELETE" });
      onChanged();
    } catch (e) {
      setRemoved((r) => r.filter((id) => id !== item.id));
      onNotice(e instanceof Error ? e.message : "Could not delete the product.");
    }
  }

  const viewItems: OwnerMenuItem[] = [
    ...(temp ? [temp] : []),
    ...items
      .filter((i) => !removed.includes(i.id))
      .map((i) => (overrides[i.id] ? { ...i, ...overrides[i.id] } : i)),
  ];

  return (
    <section>
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-display font-black text-3xl">Products</h1>
          <p className="text-cocoa-700 text-sm mt-0.5">
            {viewItems.length} {viewItems.length === 1 ? "item" : "items"} on the menu. Add coffee, cappuccino, momo — anything you sell.
          </p>
        </div>
        <button
          onClick={() => { setAdding((v) => !v); setEditingId(null); setFormError(""); }}
          className="btn-gloss text-white font-bold px-5 py-2.5 rounded-xl border-2 border-cocoa-900 ml-auto"
        >
          {adding ? "Cancel" : "Add product"}
        </button>
      </div>

      {adding && (
        <div className="bg-white border-2 border-cocoa-900 rounded-3xl shadow-hard-sm p-5 mt-4">
          <h2 className="font-display font-extrabold text-xl">New product</h2>
          <p className="text-xs font-bold text-cocoa-500 mt-1">
            Photo: put the image in public/menu named after the product in small letters —
            Cappuccino becomes public/menu/cappuccino.jpg. Until then the coffee photo shows.
          </p>
          <ProductForm
            initial={blank}
            submitLabel="Add to menu"
            busy={busy}
            error={formError}
            onCancel={() => { setAdding(false); setFormError(""); }}
            onSubmit={create}
          />
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-4 mt-5">
        {viewItems.length === 0 && !adding && (
          <div className="bg-white border-2 border-dashed border-cocoa-900/40 rounded-3xl p-6 text-center sm:col-span-2">
            <p className="font-display font-extrabold text-lg">No products yet</p>
            <p className="text-cocoa-700 text-sm mt-1">Press “Add product” to put your first item on the menu.</p>
          </div>
        )}

        {viewItems.map((item) =>
          editingId === item.id ? (
            <div key={item.id} className="bg-white border-2 border-cocoa-900 rounded-3xl shadow-hard p-5 sm:col-span-2 lg:col-span-1">
              <div className="flex items-center gap-3">
                <h3 className="font-display font-extrabold text-lg">Editing “{item.name}”</h3>
                <button
                  onClick={() => { setEditingId(null); setFormError(""); }}
                  className="ml-auto font-bold text-sm px-3 py-1.5 rounded-lg border-2 border-cocoa-900 bg-cream-100"
                >
                  Close
                </button>
              </div>
              <ProductForm
                initial={{ name: item.name, price: String(item.priceRs), description: item.description, heatNote: item.heatNote }}
                submitLabel="Save changes"
                busy={busy}
                error={formError}
                onCancel={() => { setEditingId(null); setFormError(""); }}
                onSubmit={(v) => update(item, v)}
              />
            </div>
          ) : (
            <article key={item.id} className={`bg-white border-2 border-cocoa-900 rounded-3xl shadow-hard-sm p-5 ${item.soldOut ? "opacity-70" : ""}`}>
              <div className="flex items-start gap-3">
                <div className="min-w-0">
                  <h3 className="font-display font-extrabold text-lg leading-tight break-words">{item.name}</h3>
                  <p className="font-display font-black text-2xl text-tang-600 mt-1">Rs {item.priceRs}</p>
                </div>
                {item.id > 0 && (
                  <label className="ml-auto flex items-center gap-2 text-sm font-bold cursor-pointer whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={item.soldOut}
                      className="w-5 h-5 accent-[#E85D1A]"
                      onChange={(e) => toggleSoldOut(item, e.target.checked)}
                    />
                    Sold out
                  </label>
                )}
              </div>
              {item.description && <p className="text-sm text-cocoa-700 mt-2">{item.description}</p>}
              {item.heatNote && <p className="text-xs font-bold uppercase tracking-widest text-cocoa-500 mt-2">{item.heatNote}</p>}
              {item.id > 0 ? (
                <>
                  <p className="mt-3 text-[11px] font-bold text-cocoa-500 break-all">
                    Photo file: public/menu/{item.slug}.jpg
                  </p>
                  <div className="flex gap-2 mt-2">
                    <button
                      onClick={() => { setEditingId(item.id); setAdding(false); setFormError(""); }}
                      className="btn-ink font-bold px-4 py-2 rounded-xl text-sm"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => remove(item)}
                      className="font-bold px-4 py-2 rounded-xl border-2 border-cocoa-900 bg-white text-sm text-red-700"
                    >
                      Delete
                    </button>
                  </div>
                </>
              ) : (
                <p className="mt-4 text-xs font-black uppercase tracking-widest text-tang-600">Adding…</p>
              )}
            </article>
          ),
        )}
      </div>
    </section>
  );
}

function ProductForm({
  initial,
  submitLabel,
  busy,
  error,
  onSubmit,
  onCancel,
}: {
  initial: FormState;
  submitLabel: string;
  busy: boolean;
  error: string;
  onSubmit: (values: FormState) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial.name);
  const [price, setPrice] = useState(initial.price);
  const [description, setDescription] = useState(initial.description);
  const [heatNote, setHeatNote] = useState(initial.heatNote);
  const [localError, setLocalError] = useState("");

  function submit() {
    const trimmed = name.trim();
    if (!trimmed) return setLocalError("Give the product a name.");
    const p = Number(price);
    if (!Number.isFinite(p) || p < 0) return setLocalError("Enter a price, e.g. 60.");
    if (!Number.isInteger(p)) return setLocalError("Price must be whole rupees (no decimals).");
    setLocalError("");
    onSubmit({ name: trimmed, price: String(p), description, heatNote });
  }

  const msg = localError || error;

  return (
    <div className="mt-3">
      <div className="grid sm:grid-cols-2 gap-4">
        <label className="block">
          <span className="text-sm font-bold">Product name</span>
          <input
            className="field mt-1"
            maxLength={120}
            placeholder="Cappuccino"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="text-sm font-bold">Price (Rs)</span>
          <input
            className="field mt-1"
            type="number"
            min={0}
            max={100000}
            placeholder="80"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </label>
      </div>
      <label className="block mt-4">
        <span className="text-sm font-bold">Description</span>
        <textarea
          className="field mt-1"
          rows={2}
          maxLength={500}
          placeholder="Fresh espresso with steamed milk and a thick layer of foam."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>
      <label className="block mt-4">
        <span className="text-sm font-bold">Heat note (shown to customers)</span>
        <input
          className="field mt-1"
          maxLength={300}
          placeholder="Ready instantly · Heats in 2 min"
          value={heatNote}
          onChange={(e) => setHeatNote(e.target.value)}
        />
      </label>
      {msg && <p className="mt-3 font-bold text-red-700">{msg}</p>}
      <div className="flex gap-3 mt-4">
        <button
          onClick={submit}
          disabled={busy}
          className="btn-gloss text-white font-bold px-5 py-2.5 rounded-xl border-2 border-cocoa-900 disabled:opacity-60"
        >
          {busy ? "Please wait…" : submitLabel}
        </button>
        <button
          onClick={onCancel}
          disabled={busy}
          className="font-bold px-5 py-2.5 rounded-xl border-2 border-cocoa-900 bg-white disabled:opacity-60"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

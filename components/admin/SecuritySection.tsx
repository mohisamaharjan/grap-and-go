"use client";

import { useState } from "react";
import { api } from "./types";

type Props = {
  onNotice: (msg: string) => void;
  onLock: () => void;
};

export default function SecuritySection({ onNotice, onLock }: Props) {
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [busy, setBusy] = useState(false);

  async function changePin() {
    if (!/^\d{4,8}$/.test(newPin)) return onNotice("New PIN must be 4–8 digits.");
    setBusy(true);
    try {
      await api("/api/auth/change-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPin, newPin }),
      });
      setCurrentPin("");
      setNewPin("");
      onNotice("PIN changed. Use the new PIN next time you sign in.");
    } catch (e) {
      onNotice(e instanceof Error ? e.message : "Could not change the PIN.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="bg-white border-2 border-cocoa-900 rounded-[1.75rem] shadow-hard-sm p-5 sm:p-7">
      <h1 className="font-display font-black text-3xl">Security</h1>
      <p className="text-cocoa-700 text-sm mt-2">
        Your PIN is stored scrambled (hashed) — never as plain text. Sessions use secure httpOnly cookies.
      </p>
      <div className="grid sm:grid-cols-2 gap-4 mt-5 max-w-xl">
        <label className="block">
          <span className="text-sm font-bold">Current PIN</span>
          <input
            className="field mt-1"
            type="password"
            inputMode="numeric"
            maxLength={8}
            value={currentPin}
            onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, ""))}
          />
        </label>
        <label className="block">
          <span className="text-sm font-bold">New PIN (4–8 digits)</span>
          <input
            className="field mt-1"
            type="password"
            inputMode="numeric"
            maxLength={8}
            value={newPin}
            onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
          />
        </label>
      </div>
      <div className="flex flex-wrap gap-3 mt-4">
        <button
          onClick={changePin}
          disabled={busy}
          className="btn-ink font-bold px-5 py-2.5 rounded-xl disabled:opacity-60"
        >
          {busy ? "Please wait…" : "Change PIN"}
        </button>
        <button onClick={onLock} className="font-bold px-5 py-2.5 rounded-xl border-2 border-cocoa-900 bg-white">
          Lock counter now
        </button>
      </div>
    </section>
  );
}

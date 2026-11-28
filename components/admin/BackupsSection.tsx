"use client";

import { useRef } from "react";
import { api, type BackupInfo } from "./types";

type Props = {
  backups: BackupInfo[];
  onChanged: () => void;
  onNotice: (msg: string) => void;
};

export default function BackupsSection({ backups, onChanged, onNotice }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);

  async function createBackup() {
    try {
      const b = await api("/api/owner/backups", { method: "POST" });
      onNotice(`Backup saved: ${b.menuCount} menu items, ${b.orderCount} orders.`);
      onChanged();
    } catch (e) {
      onNotice(e instanceof Error ? e.message : "Backup failed.");
    }
  }

  async function restoreSaved(b: BackupInfo) {
    if (
      !window.confirm(
        `Restore the backup from ${new Date(b.createdAt).toLocaleString()}?\n\nThis REPLACES the current menu and all orders with the backup. This cannot be undone.`,
      )
    )
      return;
    try {
      const d = await api(`/api/owner/backups/${b.id}/restore`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: true }),
      });
      onNotice(`Backup restored: ${d.menuCount} menu items, ${d.orderCount} orders.`);
      onChanged();
    } catch (e) {
      onNotice(e instanceof Error ? e.message : "Restore failed.");
    }
  }

  async function importFile(file: File) {
    try {
      const payload = JSON.parse(await file.text());
      if (!window.confirm("Restore from this backup file?\n\nThis REPLACES the current menu and all orders. This cannot be undone.")) return;
      const d = await api("/api/owner/backups/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: true, payload }),
      });
      onNotice(`Backup file restored: ${d.menuCount} menu items, ${d.orderCount} orders.`);
      onChanged();
    } catch (e) {
      onNotice(e instanceof Error ? e.message : "That file is not a valid Grab & Go backup.");
    }
  }

  return (
    <section className="bg-white border-2 border-cocoa-900 rounded-[1.75rem] shadow-hard-sm p-5 sm:p-7">
      <h1 className="font-display font-black text-3xl">Data & backup</h1>
      <p className="text-cocoa-700 text-sm mt-2 max-w-2xl">
        A backup copies the whole menu and every order. Save one inside the app, and also download the file to your phone or
        computer — if anything ever goes wrong, restore brings everything back. Your Neon database also keeps its own
        automatic backups (see DEPLOY.md).
      </p>
      <div className="flex flex-wrap gap-3 mt-4">
        <button onClick={createBackup} className="btn-gloss text-white font-bold px-5 py-2.5 rounded-xl border-2 border-cocoa-900">
          Save backup now
        </button>
        <button onClick={() => fileRef.current?.click()} className="btn-ink font-bold px-5 py-2.5 rounded-xl">
          Restore from a file…
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) importFile(f);
            e.target.value = "";
          }}
        />
      </div>
      <ul className="mt-5 space-y-2">
        {backups.length === 0 && <li className="text-cocoa-700 font-semibold">No backups saved yet.</li>}
        {backups.map((b) => (
          <li key={b.id} className="flex flex-wrap items-center gap-3 bg-cream-50 border-2 border-cocoa-900/20 rounded-2xl px-4 py-3">
            <div className="leading-tight">
              <p className="font-bold">{new Date(b.createdAt).toLocaleString()}</p>
              <p className="text-xs text-cocoa-500">{b.menuCount} menu items · {b.orderCount} orders</p>
            </div>
            <div className="ml-auto flex gap-2">
              <a
                href={`/api/owner/backups/${b.id}/export`}
                className="font-bold px-3.5 py-2 rounded-xl border-2 border-cocoa-900 bg-white text-sm"
              >
                Download file
              </a>
              <button
                onClick={() => restoreSaved(b)}
                className="font-bold px-3.5 py-2 rounded-xl border-2 border-cocoa-900 bg-tang-100 text-sm"
              >
                Restore
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

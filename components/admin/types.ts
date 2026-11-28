export type OrderItem = { name: string; priceRs: number; qty: number };

export type OwnerOrder = {
  id: number;
  code: string;
  customerName: string;
  phone: string;
  totalRs: number;
  status: string;
  createdAt: string;
  items: OrderItem[];
};

export type OwnerMenuItem = {
  id: number;
  slug: string;
  name: string;
  description: string;
  heatNote: string;
  priceRs: number;
  soldOut: boolean;
};

export type OwnerData = {
  today: { orderCount: number; salesRs: number };
  orders: OwnerOrder[];
  menu: OwnerMenuItem[];
};

export type BackupInfo = { id: number; menuCount: number; orderCount: number; createdAt: string };

export type SectionId = "dashboard" | "products" | "data" | "security";

export async function api(path: string, init?: RequestInit) {
  const r = await fetch(path, init);
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error ?? `Request failed (${r.status})`);
  return d;
}

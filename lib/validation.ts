import { z } from "zod";

export const pinSchema = z
  .string()
  .regex(/^\d{4,8}$/, "PIN must be 4–8 digits");

export const setupPinSchema = z.object({ pin: pinSchema });
export const loginSchema = z.object({ pin: pinSchema });
export const changePinSchema = z.object({
  currentPin: pinSchema,
  newPin: pinSchema,
});

export const placeOrderSchema = z.object({
  customerName: z.string().trim().min(1, "Name is required").max(80),
  phone: z.string().trim().min(7, "Phone looks too short").max(20),
  items: z
    .array(
      z.object({
        menuItemId: z.number().int().positive(),
        qty: z.number().int().min(1).max(50),
      })
    )
    .min(1, "Pick at least one item")
    .max(20),
});

export const orderStatusSchema = z.object({
  status: z.enum(["preparing", "ready", "picked_up"]),
});

export const menuCreateSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120, "Name is too long"),
  description: z.string().trim().max(500, "Description is too long").default(""),
  heatNote: z.string().trim().max(300, "Heat note is too long").default(""),
  priceRs: z.number().int().min(0, "Price cannot be negative").max(100000, "Price is too high"),
  soldOut: z.boolean().default(false),
});

export const menuPatchSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120, "Name is too long").optional(),
  priceRs: z.number().int().min(0, "Price cannot be negative").max(100000, "Price is too high").optional(),
  description: z.string().trim().max(500, "Description is too long").optional(),
  heatNote: z.string().trim().max(300, "Heat note is too long").optional(),
  soldOut: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(100000).optional(),
});

export const menuDeleteSchema = z.object({ confirm: z.literal(true) });

export const backupPayloadSchema = z.object({
  format: z.literal("grab-go-backup"),
  version: z.literal(1),
  exportedAt: z.string(),
  menu: z.array(
    z.object({
      slug: z.string().min(1).max(80),
      name: z.string().min(1).max(120),
      description: z.string().max(500),
      heatNote: z.string().max(300),
      priceRs: z.number().int().min(0).max(100000),
      soldOut: z.boolean(),
      sortOrder: z.number().int(),
    })
  ),
  orders: z.array(
    z.object({
      seq: z.number().int().positive(),
      code: z.string().min(1).max(20),
      customerName: z.string().min(1).max(80),
      phone: z.string().min(1).max(20),
      totalRs: z.number().int().min(0),
      status: z.enum(["preparing", "ready", "picked_up"]),
      createdAt: z.string(),
      items: z.array(
        z.object({
          name: z.string().min(1).max(120),
          priceRs: z.number().int().min(0),
          qty: z.number().int().min(1).max(1000),
          menuSlug: z.string().max(80).nullable().optional(),
        })
      ),
    })
  ),
});

export type BackupPayload = z.infer<typeof backupPayloadSchema>;

export const importBackupSchema = z.object({
  confirm: z.literal(true),
  payload: backupPayloadSchema,
});

export const restoreBackupSchema = z.object({ confirm: z.literal(true) });

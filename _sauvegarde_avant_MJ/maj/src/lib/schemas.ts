/**
 * Zod validation schemas shared between server actions and unit tests.
 * Kept OUT of "use server" files because those may only export async
 * functions — this module is the importable, testable source of truth.
 */
import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export const createSchema = z.object({
  title: z.string().trim().min(3).max(120),
  roomId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date"),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  purpose: z.string().trim().max(500).optional().or(z.literal("")),
  participants: z.array(z.string()).max(50).default([]),
});

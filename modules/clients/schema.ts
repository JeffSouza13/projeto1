import { z } from "zod";
export const clientCreate = z.object({ full_name: z.string().trim().min(2).max(160), email: z.string().trim().email().or(z.literal("")), phone: z.string().trim().max(40), notes: z.string().trim().max(2000) });

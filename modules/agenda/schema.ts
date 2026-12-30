import { z } from "zod";
export const appointmentCreate = z.object({ title: z.string().trim().min(2).max(160), customer_name: z.string().trim().max(160), starts_at: z.string().datetime({ offset: true }), notes: z.string().trim().max(2000) });

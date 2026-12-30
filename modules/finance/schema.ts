import { z } from "zod";
export const financeCreate = z.object({ description: z.string().trim().min(2).max(180), direction: z.enum(["income","expense"]), amount: z.coerce.number().finite().positive().max(9999999999.99), due_on: z.string().date(), notes: z.string().trim().max(2000) });

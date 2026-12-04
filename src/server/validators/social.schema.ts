import { z } from "zod";
import { idField } from "./posts.schema";

// follow, unfollow, block, unblock, mute, unmute (spec features M2, AC-M2-14..16).
// Self-targeting is rejected in the service and by the DB checks.

export const userTargetSchema = z.object({ userId: idField });

export type UserTargetInput = z.infer<typeof userTargetSchema>;

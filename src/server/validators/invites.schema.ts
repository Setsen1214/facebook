import { z } from "zod";

// create_invite takes no input (spec features M6 `create_invite` action). Unknown keys from
// a FormData submit (Next adds $ACTION_ ids) are stripped.
export const createInviteSchema = z.object({});
export type CreateInviteInput = z.output<typeof createInviteSchema>;

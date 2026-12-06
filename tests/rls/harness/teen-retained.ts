// Review fix N6: deleting a teen DM (or a teen account) copies its body into teen_dm_retained,
// which has no foreign keys and outlives the users. Tests drop those copies by conversation
// with the service role, AFTER dropping the users (account deletion creates copies too).
import { admin } from "./admin";

export async function dropTeenRetained(convs: (string | undefined | null)[]): Promise<void> {
  const ids = convs.filter((c): c is string => Boolean(c));
  if (ids.length) await admin().from("teen_dm_retained").delete().in("conversation_id", ids);
}

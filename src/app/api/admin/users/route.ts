import { listRoute } from "@/server/list-route";
import { searchUsers } from "@/server/services/admin-users.service";
import { userSearchSchema } from "@/server/validators/admin-users.schema";

// GET /api/admin/users?q&cursor&limit (AC-M2-29, AC-M2-32): admin user search by handle,
// name or exact email (the email is never returned). Query values are never logged.

export async function GET(request: Request) {
  return listRoute("admin.users", request, userSearchSchema, (q, page) => searchUsers(q.q, page));
}

import { getAdmin } from "@/lib/auth/admin";
import { AccountMenu } from "./AccountMenu";

export async function TopbarAccount() {
  const admin = await getAdmin();
  return admin ? <AccountMenu email={admin.email} /> : null;
}

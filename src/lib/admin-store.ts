import { cookies } from "next/headers";
import { isStoreId, StoreId, stores } from "@/data/stores";
import { ADMIN_STORE_COOKIE } from "@/lib/admin-store-cookie";

/** Local con el que se está trabajando en este dispositivo. */
export async function currentAdminStore(): Promise<StoreId> {
  const value = (await cookies()).get(ADMIN_STORE_COOKIE)?.value;
  return isStoreId(value) ? value : stores[0].id;
}

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getUserBySession } from "@/lib/data";
import type { Role } from "@/lib/types";

export const SESSION_COOKIE = "crm_session";

export async function currentUser() {
  const jar = await cookies();
  return getUserBySession(jar.get(SESSION_COOKIE)?.value);
}

export async function requireUser(roles?: Role[]) {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (roles && !roles.includes(user.role)) redirect("/dashboard");
  return user;
}

export async function apiUser(roles?: Role[]) {
  const user = await currentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  if (roles && !roles.includes(user.role)) throw new Error("FORBIDDEN");
  return user;
}

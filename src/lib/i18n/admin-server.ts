// The staff member's admin language on the server (server only)
import { cookies } from "next/headers";
import { ADMIN_LANGUAGE_COOKIE, adminLocale, adminMessageT, adminT, validAdminLanguage } from "./admin";

export async function getAdminLanguage() {
  return validAdminLanguage((await cookies()).get(ADMIN_LANGUAGE_COOKIE)?.value);
}

// t() for a server page: const t = await getAdminT();
export async function getAdminT() {
  return adminT(await getAdminLanguage());
}

export async function getAdminI18n() {
  const language = await getAdminLanguage();
  return { language, t: adminT(language), messageT: adminMessageT(language), locale: adminLocale(language) };
}

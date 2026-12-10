import { headers } from "next/headers";

// The absolute address of this app, used for the one-tap follow-up links in
// calendar entries. The configured value wins; otherwise the request's own
// host is used, so a prefilled calendar link always points back here.
export async function getSiteUrl(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();

  if (configured) {
    return configured.replace(/\/+$/, "");
  }

  const headerList = await headers();
  const host =
    headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "";

  if (!host) {
    return "";
  }

  const proto =
    headerList.get("x-forwarded-proto") ??
    (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");

  return `${proto}://${host}`;
}

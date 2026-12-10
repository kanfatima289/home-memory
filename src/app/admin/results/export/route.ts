import { isAdminSession } from "@/lib/admin-auth";
import { buildExport } from "@/lib/admin-export";
import { isExportTable } from "@/lib/export-tables";

export async function GET(request: Request) {
  if (!(await isAdminSession())) {
    return new Response("Not found", { status: 404 });
  }

  const table = new URL(request.url).searchParams.get("table");

  if (!table || !isExportTable(table)) {
    return new Response("Not found", { status: 404 });
  }

  let result: Awaited<ReturnType<typeof buildExport>>;

  try {
    result = await buildExport(table);
  } catch {
    return new Response("The export failed. Please try again.", {
      status: 503,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }

  const { fileName, csv } = result;

  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${fileName}"`,
      "cache-control": "no-store",
    },
  });
}

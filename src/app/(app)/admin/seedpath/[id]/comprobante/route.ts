import { z } from "zod";
import { seedpath } from "@/config/seedpath";
import { audit } from "@/lib/audit";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export async function GET(_request: Request, context: RouteContext<"/admin/seedpath/[id]/comprobante">) {
  const admin = await requireRole(["admin", "super_admin"]);
  const { id } = await context.params;
  const missing = () => new Response("Comprobante no disponible.", { status: 404 });
  if (!z.uuid().safeParse(id).success) return missing();

  const db = await createClient();
  const { data } = await db.from("seedpath_registrations")
    .select("voucher_path").eq("id", id).eq("kind", "inscripcion").maybeSingle();
  const path = data?.voucher_path;
  if (!path) return missing();

  const { data: file, error } = await db.storage.from(seedpath.bucket).download(path);
  if (error) return missing();
  await audit({ actorId: admin.id, action: "SEEDPATH_VOUCHER_DOWNLOADED", entity: "seedpath_registrations", entityId: id });

  return new Response(file.stream(), {
    headers: {
      "Content-Type": file.type,
      "Content-Disposition": `attachment; filename="seedpath-${id}.${path.split(".").pop()}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

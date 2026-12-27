"use server";

import { after } from "next/server";
import { z } from "zod";
import { seedpath } from "@/config/seedpath";
import { audit, clientIp } from "@/lib/audit";
import { checkRateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { fail, fromZodError, ok, type ActionResult } from "@/lib/result";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  checkVoucher, registrationSchema, voucherError, voucherSchema, voucherTypes,
} from "@/lib/validations/seedpath";
import type { Database } from "@/types/database";

const retry = "No pudimos guardar tu solicitud. Vuelve a intentarlo en unos minutos.";
const limited = "Demasiados envíos desde esta conexión. Inténtalo en una hora.";
const invalidVoucher = () => fail(voucherError, "VALIDATION", { voucher: [voucherError] });

async function allowed(scope: string) {
  const { limit, windowMs } = RATE_LIMITS.publicForm;
  return checkRateLimit(`seedpath:${scope}:${await clientIp()}`, limit, windowMs);
}

// El archivo va directo a Storage. El permiso temporal solo permite crear un objeto
// de nombre aleatorio, sin leerlo ni sobrescribirlo.
export async function prepareVoucherAction(
  form: FormData,
  metadata: { type: string; size: number },
): Promise<ActionResult<{ path: string; token: string }>> {
  const parsed = registrationSchema.safeParse(Object.fromEntries(form));
  const file = voucherSchema.safeParse(metadata);
  if (!parsed.success || parsed.data.kind !== "inscripcion" || !file.success) return invalidVoucher();
  if (!(await allowed("upload"))) return fail(limited);

  try {
    const db = createAdminClient();
    const bucket = db.storage.from(seedpath.bucket);
    const path = `temporal/${crypto.randomUUID()}.${voucherTypes[file.data.type]}`;
    const { data, error } = await bucket.createSignedUploadUrl(path, { upsert: false });
    if (error) return fail("No pudimos iniciar la carga. Inténtalo de nuevo.");
    // Una carga interrumpida o una inserción sin respuesta puede dejar huérfanos.
    after(async () => {
      const cutoff = Date.now() - 24 * 60 * 60 * 1000;
      const limit = 50;
      for (const folder of ["temporal", "registros"]) {
        for (let offset = 0; ; offset += limit) {
          const { data: files, error } = await bucket.list(folder, {
            limit, offset, sortBy: { column: "updated_at", order: "asc" },
          });
          if (error || !files.length) break;
          const candidates = files.filter((file) =>
            /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\.(jpg|png|pdf)$/.test(file.name)
            && Date.parse(file.created_at ?? "") < cutoff && Date.parse(file.updated_at ?? "") < cutoff
          ).map((file) => `${folder}/${file.name}`);
          if (candidates.length) {
            const { data: rows, error } = await db.from("seedpath_registrations")
              .select("voucher_path").in("voucher_path", candidates);
            if (error) return;
            const linked = new Set(rows.map((row) => row.voucher_path));
            const abandoned = candidates.filter((path) => !linked.has(path));
            if (abandoned.length) {
              await bucket.remove(abandoned);
              break;
            }
          }
          if (files.length < limit || Date.parse(files[files.length - 1].updated_at ?? "") >= cutoff) break;
        }
      }
    });
    return ok({ path, token: data.token });
  } catch {
    return fail(retry);
  }
}

type Registration = Database["public"]["Tables"]["seedpath_registrations"]["Insert"];

export async function registerSeedpathAction(form: FormData): Promise<ActionResult<null>> {
  const parsed = registrationSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fromZodError(parsed.error.flatten().fieldErrors);
  const input = parsed.data;
  if (!(await allowed(input.kind))) return fail(limited);

  const minor = input.age_group === "menor";
  const now = new Date().toISOString();
  const row: Registration = {
    kind: input.kind,
    status: input.kind === "inscripcion" ? "pendiente de verificación" : "recibida",
    full_name: input.full_name,
    email: input.email,
    phone: input.phone,
    consent_at: now,
    is_minor: minor,
    guardian_name: minor ? input.guardian_name : null,
    guardian_contact: minor ? input.guardian_contact : null,
    guardian_authorized_at: minor ? now : null,
  };

  if (input.kind === "mentor") {
    row.profession = input.profession;
    row.experience_years = input.experience_years;
    row.linkedin = input.linkedin || null;
    row.topic = input.topic;
  } else {
    row.profile = input.profile;
    row.region = input.region;
    row.career = input.kind === "preinscripcion" && input.career === "otra" ? input.proposal : input.career;
  }

  try {
    const db = createAdminClient();
    const bucket = db.storage.from(seedpath.bucket);
    if (input.kind === "inscripcion") {
      const path = z.string().regex(/^temporal\/[0-9a-f-]{36}\.(jpg|png|pdf)$/).safeParse(form.get("upload"));
      if (!path.success) return invalidVoucher();
      const { data: file, error } = await bucket.download(path.data);
      if (error) return fail("No pudimos recuperar el comprobante. Intenta subirlo de nuevo.");
      const ext = await checkVoucher(file);
      if (!ext || !path.data.endsWith(`.${ext}`)) {
        return invalidVoucher();
      }
      // El permiso del navegador nunca sirve para la ruta que consulta administración.
      const destination = `registros/${crypto.randomUUID()}.${ext}`;
      const moved = await bucket.move(path.data, destination);
      if (moved.error) return fail(retry);
      row.voucher_path = destination;
      row.program = input.program;
      row.operation_code = input.operation_code;
      row.method = input.method;
    }

    const { data, error } = await db.from("seedpath_registrations").insert(row).select("id").single();
    if (error) {
      if (error.code === "23505") {
        return fail("Revisa si ya enviaste esta solicitud. Si necesitas corregirla, escríbenos por WhatsApp.");
      }
      console.error("[seedpath] No se pudo guardar el registro", error.code);
      return fail(retry);
    }
    await audit({ action: "SEEDPATH_REGISTERED", entity: "seedpath_registrations", entityId: data.id });
    return ok(null);
  } catch {
    return fail(retry);
  }
}

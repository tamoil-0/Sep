import { z } from "zod";
import { REGION_OPTIONS } from "@/config/regions";
import { seedpath, seedpathPrograms, upcomingCareers } from "@/config/seedpath";

const name = z.string().trim().min(3, "Escribe tu nombre completo.").max(120);
const phone = z.string().trim().max(25)
  .transform((value) => value.replace(/[\s()-]/g, ""))
  .pipe(z.string().regex(/^\+?[0-9]{8,15}$/, "Escribe un teléfono válido con 8 a 15 dígitos."));
const email = z.string().trim().toLowerCase().max(254).email("Escribe un correo válido.");
const common = {
  full_name: name,
  email,
  phone,
  age_group: z.enum(["adulto", "menor"], { message: "Indica si tienes 18 años o más." }),
  guardian_name: name.optional(),
  guardian_contact: z.union([phone, email], { message: "Escribe un teléfono o correo válido." }).optional(),
  guardian_authorized: z.literal("on").optional(),
  consent: z.literal("on", { message: "Debes aceptar el uso de tus datos." }),
};
const student = {
  ...common,
  profile: z.enum(["secundaria", "universitario", "otro"], { message: "Elige tu perfil." }),
  region: z.enum(REGION_OPTIONS, { message: "Elige tu región." }),
};

export const registrationSchema = z.discriminatedUnion("kind", [
  z.object({
    ...student,
    kind: z.literal("preinscripcion"),
    career: z.enum([...upcomingCareers.map((c) => c.name), "otra"], { message: "Elige una carrera." }),
    proposal: z.string().trim().min(3, "Escribe la carrera que propones.").max(120)
      .transform((value) => value.replace(/\s+/g, " ")).optional(),
  }),
  z.object({
    ...student,
    kind: z.literal("inscripcion"),
    career: z.literal(seedpath.career, { message: "Elige una carrera disponible." }),
    program: z.enum(seedpathPrograms.map((p) => p.id), { message: "Elige un programa." }),
    method: z.enum(["yape", "plin"], { message: "Elige Yape o Plin." }),
    operation_code: z.string().trim().toUpperCase()
      .regex(/^[A-Z0-9][A-Z0-9-]{5,19}$/, "Copia de 6 a 20 caracteres de la operación de tu app."),
  }),
  z.object({
    ...common,
    kind: z.literal("mentor"),
    profession: z.string().trim().min(2, "Indica tu profesión.").max(120),
    experience_years: z.string().regex(/^\d{1,2}$/, "Indica los años completos de experiencia.").transform(Number),
    linkedin: z.string().trim().max(300).refine((link) => {
      if (!link) return true;
      const url = URL.parse(link);
      return url?.protocol === "https:" && /(^|\.)linkedin\.com$/.test(url.hostname) && url.pathname.length > 1;
    }, "Usa la URL de tu perfil de LinkedIn con https://").optional(),
    topic: z.string().trim().min(3, "Describe el tema que puedes compartir.").max(1000),
  }),
]).superRefine((data, ctx) => {
  if (data.age_group === "menor") {
    if (!data.guardian_name) ctx.addIssue({ code: "custom", path: ["guardian_name"], message: "Falta el nombre del apoderado." });
    if (!data.guardian_contact) ctx.addIssue({ code: "custom", path: ["guardian_contact"], message: "Falta el contacto del apoderado." });
    if (!data.guardian_authorized) ctx.addIssue({ code: "custom", path: ["guardian_authorized"], message: "Necesitas la autorización de tu apoderado." });
  }
  if (data.kind === "preinscripcion" && data.career === "otra" && !data.proposal) {
    ctx.addIssue({ code: "custom", path: ["proposal"], message: "Escribe la carrera que propones." });
  }
});

export type SeedpathKind = z.infer<typeof registrationSchema>["kind"];

export const voucherTypes = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "application/pdf": "pdf",
} as const;
export const voucherSchema = z.object({
  type: z.enum(["image/jpeg", "image/png", "application/pdf"]),
  size: z.number().int().positive().max(5 * 1024 * 1024),
});
export const voucherError = "Adjunta un comprobante en JPG, PNG o PDF de hasta 5 MB.";

// Se comprueban los primeros bytes también en el servidor, después de la carga.
export async function checkVoucher(file: Blob) {
  const parsed = voucherSchema.safeParse({ type: file.type, size: file.size });
  if (!parsed.success) return null;
  const extension = voucherTypes[parsed.data.type];
  const signature = {
    jpg: [0xff, 0xd8, 0xff],
    png: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    pdf: [0x25, 0x50, 0x44, 0x46, 0x2d],
  }[extension];
  const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  return signature.every((byte, i) => byte === header[i]) ? extension : null;
}

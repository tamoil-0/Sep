"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Checkbox, Field, FormAlert, Input, Select, Textarea } from "@/components/forms/field";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/primitives";
import { REGION_OPTIONS } from "@/config/regions";
import { seedpath, seedpathPrograms, upcomingCareers } from "@/config/seedpath";
import { fail, fromZodError, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/client";
import { formatSoles } from "@/lib/utils";
import { checkVoucher, registrationSchema, voucherError, type SeedpathKind } from "@/lib/validations/seedpath";
import { prepareVoucherAction, registerSeedpathAction } from "@/server/actions/seedpath";

const labels: Record<SeedpathKind, [string, string]> = {
  preinscripcion: ["Preinscribirme", "Recibimos tu preinscripción. Te avisaremos si se confirma el evento."],
  mentor: ["Quiero ser mentor o ponente", "Recibimos tu postulación. El equipo de Seedpath revisará tu propuesta."],
  inscripcion: ["Enviar inscripción", "Recibimos tu comprobante. Tu inscripción está pendiente de verificación."],
};

async function submit(form: FormData): Promise<ActionResult<null>> {
  const parsed = registrationSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fromZodError(parsed.error.flatten().fieldErrors);

  if (parsed.data.kind === "inscripcion") {
    const file = form.get("voucher");
    if (!(file instanceof File) || !(await checkVoucher(file))) {
      return fail(voucherError, "VALIDATION", { voucher: [voucherError] });
    }
    form.delete("voucher");
    const permission = await prepareVoucherAction(form, { type: file.type, size: file.size });
    if (!permission.ok) return permission;
    const { path, token } = permission.data;
    const { error } = await createClient().storage.from(seedpath.bucket)
      .uploadToSignedUrl(path, token, file, { contentType: file.type });
    if (error) return fail("No pudimos subir el comprobante. Revisa tu conexión e inténtalo otra vez.");
    form.set("upload", path);
  }
  return registerSeedpathAction(form);
}

type FormProps =
  | { kind: "preinscripcion"; career: string; onCareer: (career: string) => void }
  | { kind: "inscripcion"; payment: ReactNode }
  | { kind: "mentor" };

export function RegistrationForm(props: FormProps) {
  const { kind } = props;
  const [state, setState] = useState<ActionResult<null> | null>(null);
  const [minor, setMinor] = useState(false);
  const [pending, setPending] = useState(false);
  const sending = useRef(false);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  const id = (name: string) => `${kind}-${name}`;
  const field = (name: string, label: string) => ({
    htmlFor: id(name), label, error: errors?.[name], required: true,
  });
  const control = (name: string) => ({ id: id(name), name, required: true });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    const element = event.currentTarget;
    const data = new FormData(element);
    sending.current = true;
    setPending(true);
    setState(null);
    try {
      const result = await submit(data);
      setState(result);
      if (result.ok) {
        element.reset();
        setMinor(false);
        if (props.kind === "preinscripcion") props.onCareer("");
        requestAnimationFrame(() => element.querySelector<HTMLElement>("[data-confirmation]")?.focus());
      }
    } catch {
      setState(fail("Error de conexión. Conservamos tus datos en el formulario para que puedas reintentar."));
    } finally {
      sending.current = false;
      setPending(false);
    }
  }

  return (
    <Card className="p-5 shadow-soft sm:p-7">
      <form onSubmit={handleSubmit} onChange={() => { if (state?.ok) setState(null); }}
        method="post" aria-label={labels[kind][0]} aria-busy={pending}>
        <input type="hidden" name="kind" value={kind} />
        {state?.ok && !(props.kind === "preinscripcion" && props.career) && (
          <div className="mb-5 scroll-mt-28" tabIndex={-1} data-confirmation>
            <FormAlert tone="success">{labels[kind][1]}</FormAlert>
          </div>
        )}
        <fieldset disabled={pending} className="grid min-w-0 gap-4 sm:grid-cols-2 [&>div]:min-w-0">
          {props.kind === "preinscripcion" && (
            <>
              <Field {...field("career", "Carrera de interés")} className="sm:col-span-2">
                <Select {...control("career")} value={props.career}
                  onChange={(e) => { props.onCareer(e.target.value); setState(null); }}>
                  <option value="">Elige una carrera</option>
                  {upcomingCareers.map((c) => <option key={c.name}>{c.name}</option>)}
                  <option value="otra">Proponer otra carrera</option>
                </Select>
              </Field>
              {props.career === "otra" && (
                <Field {...field("proposal", "¿Qué carrera propones?")} className="sm:col-span-2">
                  <Input {...control("proposal")} maxLength={120} />
                </Field>
              )}
            </>
          )}
          {kind === "inscripcion" && (
            <>
              <Field {...field("career", "Carrera")} className="sm:col-span-2">
                <Select {...control("career")}><option>{seedpath.career}</option></Select>
              </Field>
              <Field {...field("program", "Programa")} className="sm:col-span-2">
                <Select {...control("program")} defaultValue="webinar">
                  {seedpathPrograms.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} · {formatSoles(p.price)}</option>
                  ))}
                </Select>
              </Field>
            </>
          )}
          <Field {...field("full_name", "Nombre y apellidos")} className="sm:col-span-2">
            <Input {...control("full_name")} autoComplete="name" maxLength={120} />
          </Field>
          <Field {...field("email", "Correo electrónico")}>
            <Input {...control("email")} autoComplete="email" type="email" maxLength={254} />
          </Field>
          <Field {...field("phone", "WhatsApp")}>
            <Input {...control("phone")} autoComplete="tel" type="tel" maxLength={25} />
          </Field>
          {kind === "mentor" ? (
            <>
              <Field {...field("profession", "Profesión")}>
                <Input {...control("profession")} maxLength={120} />
              </Field>
              <Field {...field("experience_years", "Años de experiencia")}>
                <Input {...control("experience_years")} type="number" min={0} max={99} />
              </Field>
              <Field htmlFor={id("linkedin")} label="LinkedIn" error={errors?.linkedin} className="sm:col-span-2">
                <Input id={id("linkedin")} name="linkedin" type="url" maxLength={300} placeholder="https://www.linkedin.com/in/…" />
              </Field>
              <Field {...field("topic", "¿Qué tema puedes compartir?")} className="sm:col-span-2">
                <Textarea {...control("topic")} maxLength={1000} />
              </Field>
            </>
          ) : (
            <>
              <Field {...field("profile", "Perfil")}>
                <Select {...control("profile")} defaultValue="">
                  <option value="">Elige tu perfil</option>
                  <option value="secundaria">Secundaria</option>
                  <option value="universitario">Universitario</option>
                  <option value="otro">Otro</option>
                </Select>
              </Field>
              <Field {...field("region", "Región")}>
                <Select {...control("region")} defaultValue="">
                  <option value="">Elige tu región</option>
                  {REGION_OPTIONS.map((region) => <option key={region}>{region}</option>)}
                </Select>
              </Field>
            </>
          )}
          <Field {...field("age_group", "Edad del participante")} className="sm:col-span-2">
            <Select {...control("age_group")} defaultValue="" onChange={(e) => setMinor(e.target.value === "menor")}>
              <option value="">Elige una opción</option>
              <option value="menor">Menor de 18 años</option>
              <option value="adulto">18 años o más</option>
            </Select>
          </Field>
          {minor && (
            <>
              <Field {...field("guardian_name", "Nombre del apoderado")}>
                <Input {...control("guardian_name")} maxLength={120} autoComplete="off" />
              </Field>
              <Field {...field("guardian_contact", "Teléfono o correo del apoderado")}>
                <Input {...control("guardian_contact")} maxLength={254} autoComplete="off" />
              </Field>
              <div className="sm:col-span-2">
                <Checkbox {...control("guardian_authorized")}
                  label="Como apoderado, autorizo la participación del menor y el uso de sus datos para esta solicitud." />
              </div>
            </>
          )}
          {props.kind === "inscripcion" && (
            <>
              <div className="rounded-sm bg-surface-1 p-4 text-body-sm text-graphite sm:col-span-2">{props.payment}</div>
              <Field {...field("method", "Medio de pago")}>
                <Select {...control("method")} defaultValue="">
                  <option value="">Elige el medio</option>
                  <option value="yape">Yape</option>
                  <option value="plin">Plin</option>
                </Select>
              </Field>
              <Field {...field("operation_code", "Código de operación")}>
                <Input {...control("operation_code")} minLength={6} maxLength={20} />
              </Field>
              <Field {...field("voucher", "Comprobante de pago")} className="sm:col-span-2" hint="JPG, PNG o PDF de hasta 5 MB.">
                <Input {...control("voucher")} type="file" accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                  className="cursor-pointer truncate py-2 file:mr-3 file:font-medium file:text-acento" />
              </Field>
            </>
          )}
          <div className="sm:col-span-2">
            <Checkbox {...control("consent")} label={
              <>Autorizo a SEP a usar mis datos personales para gestionar esta solicitud de Seedpath y contactarme según la{" "}
                <a href="/legal/privacidad" className="text-acento underline" target="_blank" rel="noopener noreferrer">política de privacidad</a>.
              </>
            } />
          </div>
          {state && !state.ok && <div className="sm:col-span-2"><FormAlert tone="error">{state.error}</FormAlert></div>}
          <Button type="submit" loading={pending} className="w-full whitespace-normal px-3 sm:col-span-2">{labels[kind][0]}</Button>
        </fieldset>
      </form>
    </Card>
  );
}

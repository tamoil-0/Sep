import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Input } from "@/components/forms/field";
import { Download } from "lucide-react";
import { SeedpathLogo } from "@/components/brand/seedpath";
import { Button } from "@/components/ui/button";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { seedpathPrograms, upcomingCareers } from "@/config/seedpath";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatSoles } from "@/lib/utils";

export const metadata = { title: "Registros de Seedpath" };

const labels = { preinscripcion: "Preinscripción", inscripcion: "Inscripción", mentor: "Mentor o ponente" };
const perPage = 25;

function Header({ error = false }: { error?: boolean }) {
  return (
    <header className="cabecera-panel theme-night halo relative mb-6 overflow-hidden rounded-lg px-5 py-6 sm:mb-8 sm:px-8 sm:py-8">
      <h1><SeedpathLogo /></h1>
      {error ? (
        <p role="alert" className="mt-2 text-danger">No se pudieron cargar los registros. Revisa la conexión y la migración de Seedpath.</p>
      ) : (
        <p className="mt-2 text-slate-ui">Preinscripciones, comprobantes de pago y postulaciones de profesionales.</p>
      )}
    </header>
  );
}

async function savePayment(form: FormData) {
  "use server";
  await requireRole(["admin", "super_admin"]);
  const phone = String(form.get("phone") ?? "").trim();
  const holder = String(form.get("holder") ?? "").trim();
  const db = await createClient();
  const { error } = await db.from("seedpath_payment").upsert({ id: true, phone, holder });
  if (error) redirect("/admin/seedpath?pago=error");
  revalidatePath("/seedpath");
  revalidatePath("/admin/seedpath");
  redirect("/admin/seedpath?pago=guardado");
}

export default async function AdminSeedpath({ searchParams }: PageProps<"/admin/seedpath">) {
  await requireRole(["admin", "super_admin"]);
  const pageParam = Number((await searchParams).pagina);
  const page = Number.isSafeInteger(pageParam) && pageParam > 0 ? pageParam : 1;
  const from = (page - 1) * perPage;
  const db = await createClient();

  const { pago } = await searchParams;
  const [payment, registrations, counts] = await Promise.all([
    db.from("seedpath_payment").select("phone, holder").maybeSingle(),
    db.from("seedpath_registrations").select("*", { count: "exact" })
      .order("created_at", { ascending: false }).order("id", { ascending: false })
      .range(from, from + perPage - 1),
    db.from("seedpath_career_counts").select("career,total").order("total", { ascending: false }),
  ]);
  if (registrations.error || counts.error) {
    return <Header error />;
  }

  const totals = new Map<string, number>(upcomingCareers.map(({ name }) => [name, 0]));
  for (const { career, total } of counts.data) totals.set(career, total);

  return (
    <>
      <Header />
      <Card className="mb-6">
        <h2 className="mb-3 font-display text-h4 font-semibold text-ink">Yape o Plin de Seedpath</h2>
        <p className="mb-4 text-body-sm">Al guardar, el número y el titular se publicarán en el formulario de inscripción.</p>
        <form action={savePayment} className="grid items-end gap-4 sm:grid-cols-3">
          <label>Número de celular
            <Input name="phone" type="tel" required pattern="9[0-9]{8}" placeholder="9 dígitos" defaultValue={payment.data?.phone} />
          </label>
          <label>Titular
            <Input name="holder" required maxLength={120} defaultValue={payment.data?.holder} />
          </label>
          <Button type="submit" disabled={!!payment.error}>Guardar datos de pago</Button>
        </form>
        {payment.error || pago === "error" ? (
          <p role="alert">No se pudieron consultar o guardar los datos. Revisa el número y el titular.</p>
        ) : pago === "guardado" && <p role="status">Datos de pago guardados.</p>}
      </Card>
      <Card>
        <h2 className="font-display text-h4 font-semibold text-ink">Preinscritos por carrera</h2>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from(totals, ([name, total]) => (
            <div key={name} className="flex items-center justify-between gap-3 rounded-sm bg-surface-1 p-3">
              <dt className="break-words text-body-sm text-graphite [overflow-wrap:anywhere]">{name}</dt>
              <dd className="tabular font-semibold text-acento">{total}</dd>
            </div>
          ))}
        </dl>
      </Card>
      <h2 className="mb-4 mt-8 font-display text-h4 font-semibold text-ink">Registros ({registrations.count})</h2>
      <div className="space-y-3">
        {registrations.data.length === 0 && <EmptyState title="No hay registros en esta página" />}
        {registrations.data.map((row) => (
          <Card key={row.id} className="space-y-3 text-body-sm text-graphite [overflow-wrap:anywhere]">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="brand">{labels[row.kind]}</Badge>
              <Badge tone={row.status === "pendiente de verificación" ? "warning" : "neutral"}>{row.status}</Badge>
              <span className="text-caption text-mist">{formatDate(row.created_at)}</span>
            </div>
            <div>
              <h3 className="font-display text-h4 font-semibold text-ink">{row.full_name}</h3>
              <p>{row.email} · {row.phone}</p>
              {row.career && <p>{row.career} · {row.profile} · {row.region}</p>}
            </div>
            {row.kind === "mentor" && (
              <div>
                <p>{row.profession} · {row.experience_years} años de experiencia</p>
                <p>Tema propuesto · {row.topic}</p>
                {row.linkedin && <a className="text-acento underline" href={row.linkedin} target="_blank" rel="noopener noreferrer">Perfil de LinkedIn</a>}
              </div>
            )}
            {row.is_minor && (
              <p>Menor de edad · Apoderado · {row.guardian_name} · {row.guardian_contact}
                {row.guardian_authorized_at && " · Autorización registrada"}
              </p>
            )}
            {row.kind === "inscripcion" && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                <div>
                  <p className="font-semibold">{seedpathPrograms.find((p) => p.id === row.program)?.name}
                    {row.amount_cents && ` · ${formatSoles(row.amount_cents)}`}
                  </p>
                  <p>{row.method?.toUpperCase()} · Operación {row.operation_code}</p>
                </div>
                <a className="inline-flex min-h-control items-center gap-2 font-medium text-acento underline"
                  href={`/admin/seedpath/${row.id}/comprobante`} download>
                  <Download className="size-4" aria-hidden /> Descargar comprobante
                </a>
              </div>
            )}
          </Card>
        ))}
      </div>
      <nav className="mt-5 flex gap-3" aria-label="Páginas de registros">
        {page > 1 && <Button variant="outline" href={`/admin/seedpath?pagina=${page - 1}`}>Anterior</Button>}
        {page * perPage < (registrations.count ?? 0) &&
          <Button variant="outline" href={`/admin/seedpath?pagina=${page + 1}`}>Siguiente</Button>}
      </nav>
    </>
  );
}

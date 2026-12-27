import { createClient } from "@/lib/supabase/server";
import {
  ArrowRight, Backpack, BriefcaseBusiness, CalendarCheck, ClipboardList, FlaskConical,
  Globe, GraduationCap, Handshake, MapPinned, Mic, Network, Presentation, Video,
} from "lucide-react";
import { SeedpathLogo } from "@/components/brand/seedpath";
import { FaqAccordion } from "@/components/marketing/faq-accordion";
import { Button } from "@/components/ui/button";
import { Card, Container, Section, SectionHeader } from "@/components/ui/primitives";
import { seedpath, seedpathPrograms } from "@/config/seedpath";
import { createPageMetadata } from "@/lib/seo";
import { formatSoles } from "@/lib/utils";
import { Careers } from "./careers";
import { RegistrationForm } from "./registration-form";
import { Webinar } from "./webinar";

export const metadata = createPageMetadata({
  title: "Seedpath · Explora carreras con jóvenes profesionales",
  description: "Conoce carreras, participa en webinars y recibe acompañamiento para decidir qué estudiar. Seedpath es un spin-off de Semillero de Emprendedores Perú.",
  path: "/seedpath",
});

const audiences = [
  [Backpack, "Estudiantes de secundaria", "Descubre qué carrera encaja contigo y qué se hace en cada una, antes de postular."],
  [GraduationCap, "Universitarios", "Conoce líneas de especialización, prácticas, investigación y programas de incubación."],
  [BriefcaseBusiness, "Jóvenes profesionales", "Comparte tu experiencia, genera impacto y gana visibilidad como mentor o ponente."],
] as const;

const differences = [
  [MapPinned, "Desde las regiones", "Conoce las universidades cercanas, los trabajos de la zona y cuánto cuesta estudiar fuera."],
  [Handshake, "Mentores cercanos", "Aprende de jóvenes profesionales que estuvieron en tu lugar hace poco."],
  [FlaskConical, "Prueba antes de elegir", "Haz una mini-experiencia con profesionales para saber si te gusta la carrera."],
  [ClipboardList, "Sales con un plan", "Compara universidades, traza una ruta de becas y prepara tu plan de acción."],
  [Globe, "Red de oportunidades", "Forma parte de nuestra red de egresados y participa en convocatorias y eventos."],
] as const;

const professionalInfo = [
  [GraduationCap, "Qué buscamos", "Profesionales o egresados con experiencia en su área y ganas de compartirla."],
  [Network, "Qué ganas", "Impacto social, visibilidad en la plataforma y una red de contactos."],
  [CalendarCheck, "Cómo participas", "Sesiones por proyectos, en horarios que acordamos contigo."],
] as const;

const steps = [
  ["Elige", "Escoge el programa y la carrera que quieres conocer."],
  ["Inscríbete", "Completa el formulario y paga por Yape o Plin."],
  ["Conéctate", "Recibe el enlace y asiste a tu sesión virtual."],
  ["Avanza", "Sal con un plan de acción claro para tu decisión."],
];

const questions = [
  { q: "¿Cómo pago?", a: "Por Yape o Plin. En el formulario subes tu comprobante y el código de operación." },
  { q: "¿Las sesiones garantizan mi ingreso a la universidad?", a: "No. Son sesiones de orientación y acompañamiento para decidir mejor. No reemplazan una evaluación psicológica vocacional." },
  { q: "¿Puedo participar siendo menor de edad?", a: "Sí, con autorización de tu apoderado." },
  { q: "¿Puedo reprogramar una sesión?", a: "Sí, avisando con 24 horas de anticipación." },
];

function WhatsApp() {
  return <a className="font-semibold text-acento underline" href={seedpath.whatsappUrl}
    target="_blank" rel="noopener noreferrer">WhatsApp al <span className="whitespace-nowrap">{seedpath.whatsapp}</span></a>;
}

async function PaymentDetails() {
  const db = await createClient();
  const { data } = await db.from("seedpath_payment").select("phone, holder").maybeSingle();
  const number = data?.phone;
  const holder = data?.holder;
  return number && holder ? (
    <p>Paga por Yape o Plin al <strong>{number}</strong> a nombre de <strong>{holder}</strong>.</p>
  ) : (
    <p>Antes de pagar, consulta el número y el titular de Yape o Plin por <WhatsApp />.</p>
  );
}

function InfoList({ items }: { items: typeof differences | typeof professionalInfo }) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {items.map(([Icon, title, description]) => (
        <li key={title} className="flex gap-4 py-5">
          <Icon aria-hidden className="mt-1 size-6 shrink-0 text-acento" />
          <div>
            <h3 className="font-display text-h4 font-semibold text-ink">{title}</h3>
            <p className="mt-1 text-body-sm text-slate-ui">{description}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function SeedpathPage() {
  return (
    <>
      <Section tone="night" className="py-10 md:py-14 lg:py-20">
        <Container size="wide" className="relative grid items-center gap-9 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
          <div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <SeedpathLogo />
              <span className="text-body-sm text-slate-ui">Spin-off de Semillero de Emprendedores Perú</span>
            </div>
            <h1 className="mt-6 max-w-xl font-display text-h1 font-semibold text-ink lg:text-hero">
              Aprende de quien <span className="block text-cian-500">ya recorrió el camino</span>
            </h1>
            <p className="mt-5 max-w-xl text-body-lg text-slate-ui">
              Conectamos a jóvenes profesionales con estudiantes de secundaria y universitarios en sesiones de aprendizaje, eventos abiertos y entrevistas sobre STEM, emprendimiento y carreras.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button href="#programas" variant="neon">Ver programas <ArrowRight aria-hidden /></Button>
              <Button href="#profesionales" variant="outline-white">Soy profesional</Button>
            </div>
          </div>
          <Webinar />
        </Container>
      </Section>

      <Section>
        <Container size="wide">
          <SectionHeader title="¿Para quién es?" description="Tres perfiles con un mismo objetivo. Decidir mejor y avanzar con acompañamiento real." />
          <div className="mt-9 grid gap-7 md:grid-cols-3 md:gap-10">
            {audiences.map(([Icon, title, description]) => (
              <div key={title} className="border-t border-line pt-6">
                <Icon className="size-8 text-acento" aria-hidden />
                <h3 className="mt-4 font-display text-h4 font-semibold text-ink">{title}</h3>
                <p className="mt-2 text-slate-ui">{description}</p>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      <Section id="diferencial" tone="muted">
        <Container size="wide" className="grid items-start gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div className="lg:sticky lg:top-28">
            <SectionHeader title="¿Por qué Seedpath?" description="Explora la realidad de cada carrera en tu región y pon a prueba lo que te interesa." />
            <Button href="#carreras" className="mt-6">Explorar carreras <ArrowRight aria-hidden /></Button>
          </div>
          <InfoList items={differences} />
        </Container>
      </Section>

      <Section id="programas" tone="night" className="scroll-mt-16">
        <Container size="wide" className="relative">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <SectionHeader title="Programas" description="Elige el formato que necesitas. Los cupos son limitados." />
            <Button href="#carreras" variant="neon">Ver carreras <ArrowRight aria-hidden /></Button>
          </div>
          <div className="mt-9 grid gap-4 md:grid-cols-3">
            {seedpathPrograms.map((program) => {
              const Icon = { webinar: Video, grupo: FlaskConical, individual: Handshake }[program.id];
              return (
                <Card key={program.id} className="flex flex-col p-6">
                  <Icon className="size-7 text-cian-500" aria-hidden />
                  <h3 className="mt-5 font-display text-h4 font-semibold text-ink">{program.name}</h3>
                  <p className="mt-2 flex-1 text-body-sm text-slate-ui">{program.description}</p>
                  <p className="mt-6 border-t border-line pt-5 font-display text-h2 font-semibold text-ink">{formatSoles(program.price)}</p>
                  <p className="mt-1 text-body-sm text-slate-ui md:min-h-11">{program.note}</p>
                </Card>
              );
            })}
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="flex items-center gap-2 font-display text-h4 font-semibold"><Mic className="size-5 text-acento" aria-hidden /> Entrevistas STEM</h3>
              <p className="mt-2 text-body-sm text-slate-ui">Conversaciones con personas del mundo STEM sobre su camino, retos y consejos. Acceso abierto · Próximamente.</p>
            </div>
            <div>
              <h3 className="flex items-center gap-2 font-display text-h4 font-semibold"><Presentation className="size-5 text-acento" aria-hidden /> Eventos abiertos</h3>
              <p className="mt-2 text-body-sm text-slate-ui">Talleres, charlas y encuentros para conectar con el ecosistema de innovación. Precio según el evento · Anuncios en redes.</p>
            </div>
          </div>
        </Container>
      </Section>

      <Careers>
        <Section className="border-t border-line">
          <Container size="wide">
            <SectionHeader title="Cómo funciona" description="Cuatro pasos, todo en línea." />
            <ol className="mt-9 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map(([title, body], i) => (
                <li key={title} className="border-l-2 border-violeta-200 pl-5">
                  <h3 className="font-display text-h4 font-semibold text-ink">
                    <span className="mr-3 text-acento">{i + 1}</span>{title}
                  </h3>
                  <p className="mt-2 text-body-sm text-slate-ui">{body}</p>
                </li>
              ))}
            </ol>
          </Container>
        </Section>
      </Careers>

      <Section id="profesionales" className="scroll-mt-16">
        <Container size="wide" className="grid items-start gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:gap-16">
          <div className="space-y-7">
            <SectionHeader title="¿Eres joven profesional?" description="Súmate como mentor o ponente y ayuda a otros jóvenes a decidir con información real." />
            <InfoList items={professionalInfo} />
          </div>
          <RegistrationForm kind="mentor" />
        </Container>
      </Section>

      <Section id="inscripcion" tone="muted" className="scroll-mt-16">
        <Container size="wide" className="grid items-start gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:gap-16">
          <div className="lg:sticky lg:top-28">
            <SectionHeader title="Inscripción" description="Completa tus datos, paga por Yape o Plin y sube tu comprobante. Te enviaremos el enlace de tu sesión después de verificar el pago." />
            <p className="mt-5 text-slate-ui">Si eres menor de edad, inscríbete con tu apoderado.</p>
            <p className="mt-5 text-slate-ui">¿Dudas? Escríbenos por <WhatsApp />.</p>
          </div>
          <RegistrationForm kind="inscripcion" payment={<PaymentDetails />} />
        </Container>
      </Section>

      <Section>
        <Container size="wide" className="grid items-start gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <SectionHeader title="Preguntas frecuentes" />
          <FaqAccordion items={questions} />
        </Container>
      </Section>
    </>
  );
}

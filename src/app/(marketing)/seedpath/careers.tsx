"use client";

import { useState, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterPills } from "@/components/ui/filter-pills";
import { Badge, Card, Container, Section, SectionHeader } from "@/components/ui/primitives";
import { seedpath, upcomingCareers } from "@/config/seedpath";
import { RegistrationForm } from "./registration-form";

const careers = [
  { name: seedpath.career, description: `Webinar el ${seedpath.webinarDate} y acompañamiento individual.`, available: true },
  ...upcomingCareers.map((career) => ({ ...career, available: false })),
];

export function Careers({ children }: { children: ReactNode }) {
  const [filter, setFilter] = useState<"all" | "open" | "soon">("all");
  const [career, setCareer] = useState("");
  const visible = careers.filter((c) => filter === "all" || c.available === (filter === "open"));

  function choose(name: string) {
    setCareer(name);
    document.getElementById("preinscripcion")?.scrollIntoView();
    document.getElementById("preinscripcion-career")?.focus({ preventScroll: true });
  }

  return (
    <>
      <Section id="carreras" className="scroll-mt-16">
        <Container size="wide">
          <SectionHeader title="Explora carreras" description="Empezamos con Ingeniería Agroindustrial y pronto abriremos más." />
          <FilterPills
            label="Filtrar carreras"
            className="my-7"
            options={[
              { key: "all", label: "Todas" },
              { key: "open", label: "Disponibles" },
              { key: "soon", label: "Próximamente" },
            ]}
            value={filter}
            onChange={setFilter}
          />
          <p className="sr-only" role="status">{visible.length === 1 ? "1 carrera" : `${visible.length} carreras`}</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((item) => (
              <Card key={item.name} as="article" className="flex flex-col items-start p-6">
                <Badge tone={item.available ? "success" : "neutral"}>
                  {item.available ? "Disponible" : "Próximamente"}
                </Badge>
                <h3 className="mt-4 font-display text-h4 font-semibold text-ink">{item.name}</h3>
                <p className="mb-5 mt-2 flex-1 text-body-sm text-slate-ui">{item.description}</p>
                {item.available ? (
                  <Button href="#inscripcion">Inscribirme <ArrowRight aria-hidden /></Button>
                ) : (
                  <Button variant="outline" onClick={() => choose(item.name)} aria-label={`Preinscribirme en ${item.name}`}>
                    Preinscribirme <ArrowRight aria-hidden />
                  </Button>
                )}
              </Card>
            ))}
          </div>
          <p className="mt-6 text-body-sm text-slate-ui">
            Las carreras que figuran como «Próximamente» se abrirán según la demanda. ¿No ves la tuya?{" "}
            <button type="button" onClick={() => choose("otra")} className="font-medium text-acento underline">
              Propón una carrera
            </button>
          </p>
        </Container>
      </Section>
      {children}
      <Section id="preinscripcion" className="scroll-mt-16" tone="muted">
        <Container size="wide" className="grid items-start gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:gap-16">
          <div>
            <SectionHeader title="Preinscripción y propuestas"
              description="Si una carrera reúne suficiente demanda, organizamos el evento y te avisamos." />
            <p className="mt-5 text-slate-ui">
              Elige una carrera próxima a abrirse o propón la que te interesa. Preinscribirte no reserva un cupo.
            </p>
          </div>
          <RegistrationForm kind="preinscripcion" career={career} onCareer={setCareer} />
        </Container>
      </Section>
    </>
  );
}

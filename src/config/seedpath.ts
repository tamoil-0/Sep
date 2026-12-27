export const seedpath = {
  whatsapp: "910 612 976",
  whatsappUrl: "https://wa.me/51910612976",
  webinarDate: "23 de enero de 2027",
  career: "Ingeniería Agroindustrial",
  bucket: "seedpath-vouchers",
} as const;

export const upcomingCareers = [
  { name: "Ingeniería Industrial", description: "Procesos, calidad y gestión de operaciones." },
  { name: "Ingeniería de Sistemas", description: "Software, datos e innovación tecnológica." },
  { name: "Biotecnología", description: "Ciencia aplicada a salud, alimentos y ambiente." },
  { name: "Ingeniería Civil", description: "Diseño y construcción de obras e infraestructura." },
  { name: "Ingeniería en Energía", description: "Generación, eficiencia y uso de energías renovables." },
] as const;

export const seedpathPrograms = [
  {
    id: "webinar",
    name: "Webinar abierto",
    description: "Una carrera o tema explicado por una profesional. Con preguntas en vivo.",
    price: 2500,
    note: "Costo social · Se abre cuando hay grupo disponible.",
  },
  {
    id: "grupo",
    name: "Mini-experiencia en grupo",
    description: "Haz una tarea real de la carrera con una profesional. Se abre cuando hay grupo disponible.",
    price: 6000,
    note: "Por persona",
  },
  {
    id: "individual",
    name: "Acompañamiento individual",
    description: "3 sesiones personalizadas con un joven profesional de la carrera que te interesa.",
    price: 25000,
    note: "Por las 3 sesiones · Precio de lanzamiento (regular S/ 300)",
  },
] as const;

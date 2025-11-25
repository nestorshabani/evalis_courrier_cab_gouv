import { prisma } from "@/lib/db";

export async function generateNumeroCourrier(): Promise<string> {
  const annee = new Date().getFullYear();

  const count = await prisma.courrier.count({
    where: {
      dateCreation: {
        gte: new Date(`${annee}-01-01`),
        lt: new Date(`${annee + 1}-01-01`),
      },
    },
  });

  const sequence = (count + 1).toString().padStart(5, "0");
  return `COUR-${annee}-${sequence}`;
}

export function getStatutCourrierConfig(statut: string) {
  const config = {
    EN_ATTENTE: {
      color: "bg-yellow-100 text-yellow-800 border-yellow-200",
      label: "En attente",
      icon: "clock",
    },
    ENREGISTRE: {
      color: "bg-blue-100 text-blue-800 border-blue-200",
      label: "Enregistré",
      icon: "mail",
    },
    TRAITE: {
      color: "bg-green-100 text-green-800 border-green-200",
      label: "Traité",
      icon: "check-circle",
    },
    ARCHIVE: {
      color: "bg-gray-100 text-gray-800 border-gray-200",
      label: "Archivé",
      icon: "archive",
    },
  };
  return config[statut as keyof typeof config] || config.EN_ATTENTE;
}

export function getPrioriteCourrierConfig(priorite: string) {
  const config = {
    URGENT: {
      color: "bg-red-100 text-red-800 border-red-200",
      label: "Urgent",
      icon: "alert-triangle",
    },
    NORMAL: {
      color: "bg-blue-100 text-blue-800 border-blue-200",
      label: "Normal",
      icon: "info",
    },
    FAIBLE: {
      color: "bg-gray-100 text-gray-800 border-gray-200",
      label: "Faible",
      icon: "minus",
    },
  };
  return config[priorite as keyof typeof config] || config.NORMAL;
}

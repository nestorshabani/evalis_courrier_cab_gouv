//src/types/rapports.ts

export interface Indicateurs {
  totalDossiersActifs: number;
  dossiersEnRetard: number;
  dossiersEnAttente: number;
  courriersEntrantsNonTraites: number;
  courriersSortantsNonTraites: number;
  tauxRetard: number;
}

export interface ActiviteRecent {
  id: string;
  type: string;
  description: string;
  utilisateur: string;
  dossier: string | null;
  date: string;
  heure: string;
}

export interface Alerte {
  id: string;
  numero: string;
  objet: string;
  coordination: string;
  assigneA: string;
  joursRetard: number;
  priorite: string;
}

export interface MetriquesPerformance {
  tempsReponseMoyen: number;
  tauxResolution: number;
  chargeUtilisateurs: Array<{
    utilisateur: string;
    dossiersActifs: number;
    performance: number;
  }>;
}

export interface RapportInstantaneData {
  timestamp: string;
  indicateurs: Indicateurs;
  repartition: {
    dossiers: Record<string, number>;
    courriers: Record<string, number>;
  };
  activiteRecent: ActiviteRecent[];
  alertes: Alerte[];
  metriquesPerformance: MetriquesPerformance;
}

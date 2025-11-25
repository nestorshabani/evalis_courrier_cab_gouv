// src/lib/performance.ts
import { prisma } from "@/lib/db";

export interface PerformanceMetrics {
  performance: number;
  dossiersTraites: number;
  dossiersEnRetard: number;
  delaiMoyenTraitement: number;
  tauxRespectDelais: number;
}

// CORRECTION dans src/lib/performance.ts :
export class PerformanceService {
  static async calculerPerformanceCoordination(coordinationId: string): Promise<PerformanceMetrics> {
    // Récupérer les dossiers de la coordination
    const dossiers = await prisma.dossier.findMany({
      where: { coordinationId },
      select: {
        id: true,
        statut: true,
        dateDepot: true,
        datePriseEnCharge: true,
        dateCloture: true,
        delaiTraitementMax: true,
        estEnRetard: true,
      }
    });

    const dossiersTotal = dossiers.length;
    const dossiersClotures = dossiers.filter(d => d.statut === 'CLOTURE' || d.statut === 'VALIDE').length;
    const dossiersEnRetard = dossiers.filter(d => d.estEnRetard).length;

    // Calcul du taux de traitement
    const tauxTraitement = dossiersTotal > 0 ? (dossiersClotures / dossiersTotal) * 100 : 0;

    // Calcul du respect des délais (pour les dossiers clôturés)
    const dossiersAvecDelai = dossiers.filter(d => 
      d.dateCloture && d.delaiTraitementMax && d.dateDepot
    );
    
    const dossiersRespectDelai = dossiersAvecDelai.filter(dossier => {
      const delaiReel = Math.ceil(
        (dossier.dateCloture!.getTime() - dossier.dateDepot.getTime()) / (1000 * 60 * 60 * 24)
      );
      return delaiReel <= dossier.delaiTraitementMax!;
    }).length;

    const tauxRespectDelais = dossiersAvecDelai.length > 0 
      ? (dossiersRespectDelai / dossiersAvecDelai.length) * 100 
      : 100;

    // Calcul de la performance globale (pondérée)
    const performance = Math.round(
      (tauxTraitement * 0.4) +
      (tauxRespectDelais * 0.4) +
      ((100 - (dossiersEnRetard / Math.max(dossiersTotal, 1)) * 100) * 0.2)
    );

    return {
      performance: Math.min(100, Math.max(0, performance)),
      dossiersTraites: dossiersClotures,
      dossiersEnRetard,
      delaiMoyenTraitement: 0,
      tauxRespectDelais
    };
  }
}

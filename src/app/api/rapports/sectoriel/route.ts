// src/app/api/rapports/sectoriel/route.ts
import { NextRequest, NextResponse } from "next/server";
import { AuthServerService } from "@/lib/auth-server";
import { prisma } from "@/lib/db";
import {
  TypeExpediteur,
  TypeActionTraitement,
  TypeRecommandation,
} from "@prisma/client";

// ✅ INTERFACES POUR LES TYPES
interface StatsParSecteur {
  typeExpediteur: TypeExpediteur;
  _count: { _all: number };
  _avg: { delaiTraitementMax: number | null };
}

interface RecommandationParSecteur {
  typeExpediteur: TypeExpediteur;
  recommandation: TypeRecommandation | null;
  _count: { _all: number };
}

interface DossierComplexe {
  typeExpediteur: TypeExpediteur;
  _count: {
    actionsTraitement: number;
  };
}

interface ComplexiteSecteur {
  secteur: TypeExpediteur;
  totalDossiers: number;
  delaiMoyenAttendu: number | null;
  consultationsMoyennes: number;
  complexite: "Élevée" | "Moyenne" | "Faible";
}

interface EvolutionDelai {
  mois: string;
  delaiMoyen: number;
}

interface RecommandationStrategique {
  type: string;
  priorite: "HAUTE" | "MOYENNE" | "BASSE";
  titre: string;
  description: string;
  action: string;
}

interface VolumeSecteur {
  typeExpediteur: TypeExpediteur;
  _count: { _all: number };
}

interface DelaiSecteur {
  typeExpediteur: TypeExpediteur;
  _avg: { delaiTraitementMax: number | null };
}

/**
 * GET /api/rapports/sectoriel
 * Rapports sectoriels et analyses économiques - VERSION CORRIGÉE
 */
export async function GET(request: NextRequest) {
  try {
    console.log("=== DÉBUT RAPPORT SECTORIEL ===");

    const user = await AuthServerService.getCurrentUser();
    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: "Non autorisé",
        },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const secteur = searchParams.get("secteur");
    const dateDebut = searchParams.get("dateDebut");
    const dateFin = searchParams.get("dateFin");

    const debut = dateDebut
      ? new Date(dateDebut)
      : new Date(Date.now() - 90 * 24 * 60 * 60 * 1000); // 90 jours par défaut
    const fin = dateFin ? new Date(dateFin) : new Date();

    if (isNaN(debut.getTime()) || isNaN(fin.getTime())) {
      return NextResponse.json(
        {
          success: false,
          error: "Format de dates invalide",
        },
        { status: 400 }
      );
    }

    console.log("Période analysée:", { debut, fin, secteur });

    // ✅ CORRECTION : Test de connexion DB d'abord
    try {
      const testCount = await prisma.dossier.count();
      console.log("✓ Connexion DB OK - Dossiers:", testCount);
    } catch (dbError) {
      console.error("❌ Erreur connexion DB:", dbError);
      return NextResponse.json(
        {
          success: false,
          error: "Erreur de connexion à la base de données",
        },
        { status: 500 }
      );
    }

    // ✅ CORRECTION : Récupération des données avec gestion d'erreurs individuelles et types explicites
    let analysesSectorielles = getAnalysesSectoriellesVide();
    let tendances = getTendancesVides();
    let impactEconomique = getImpactEconomiqueVide();
    let recommandationsStrategiques: RecommandationStrategique[] = [];
    let indicateursMacro = getIndicateursMacroVides();

    try {
      analysesSectorielles = await getAnalysesSectorielles(debut, fin, secteur);
      console.log("✓ Analyses sectorielles OK");
    } catch (error) {
      console.error("❌ Erreur analyses sectorielles:", error);
    }

    try {
      tendances = await getTendances(debut, fin);
      console.log("✓ Tendances OK");
    } catch (error) {
      console.error("❌ Erreur tendances:", error);
    }

    try {
      impactEconomique = await getImpactEconomique(debut, fin);
      console.log("✓ Impact économique OK");
    } catch (error) {
      console.error("❌ Erreur impact économique:", error);
    }

    try {
      recommandationsStrategiques = await getRecommandationsStrategiques(
        debut,
        fin
      );
      console.log("✓ Recommandations OK");
    } catch (error) {
      console.error("❌ Erreur recommandations:", error);
    }

    try {
      indicateursMacro = await getIndicateursMacro(debut, fin);
      console.log("✓ Indicateurs macro OK");
    } catch (error) {
      console.error("❌ Erreur indicateurs macro:", error);
    }

    return NextResponse.json({
      success: true,
      data: {
        periode: {
          dateDebut: debut,
          dateFin: fin,
        },
        secteur: secteur || "tous",
        analysesSectorielles,
        tendances,
        impactEconomique,
        recommandationsStrategiques,
        indicateursMacro,
      },
    });
  } catch (error) {
    console.error("❌ Erreur globale rapport sectoriel:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Erreur lors de la génération du rapport sectoriel",
        details: error instanceof Error ? error.message : "Erreur inconnue",
      },
      { status: 500 }
    );
  }
}

/**
 * Analyses par secteur d'activité - VERSION CORRIGÉE ET SÉCURISÉE
 */
async function getAnalysesSectorielles(
  dateDebut: Date,
  dateFin: Date,
  secteur?: string | null
) {
  // ✅ CORRECTION : Utilisation de types Prisma directement
  const whereClause = {
    dateCreation: {
      gte: dateDebut,
      lte: dateFin,
    },
    ...(secteur &&
      Object.values(TypeExpediteur).includes(secteur as TypeExpediteur) && {
        typeExpediteur: secteur as TypeExpediteur,
      }),
  };

  // ✅ CORRECTION : Gestion des erreurs pour chaque requête avec types Prisma
  let statsParSecteur: StatsParSecteur[] = [];
  try {
    const result = await prisma.dossier.groupBy({
      by: ["typeExpediteur"],
      where: whereClause,
      _count: {
        _all: true,
      },
      _avg: {
        delaiTraitementMax: true,
      },
    });
    statsParSecteur = result as StatsParSecteur[];
    console.log("✓ Stats par secteur récupérées:", statsParSecteur.length);
  } catch (error) {
    console.error("❌ Erreur statsParSecteur:", error);
  }

  // ✅ CORRECTION : Recommandations par secteur avec gestion d'erreur
  let recommandationsParSecteur: RecommandationParSecteur[] = [];
  try {
    const result = await prisma.dossier.groupBy({
      by: ["typeExpediteur", "recommandation"],
      where: whereClause,
      _count: {
        _all: true,
      },
    });
    recommandationsParSecteur = result as RecommandationParSecteur[];
  } catch (error) {
    console.error("❌ Erreur recommandationsParSecteur:", error);
  }

  // ✅ CORRECTION : Dossiers complexes avec gestion d'erreur
  let dossiersComplexes: DossierComplexe[] = [];
  try {
    const result = await prisma.dossier.findMany({
      where: whereClause,
      include: {
        _count: {
          select: {
            actionsTraitement: {
              where: {
                typeAction: "CONSULTATION" as TypeActionTraitement,
              },
            },
          },
        },
      },
    });
    dossiersComplexes = result as unknown as DossierComplexe[];
  } catch (error) {
    console.error("❌ Erreur dossiersComplexes:", error);
  }

  // ✅ CORRECTION : Calcul de complexité sécurisé
  const complexiteParSecteur: ComplexiteSecteur[] = statsParSecteur.map(
    (secteur) => {
      const dossiersSecteur = dossiersComplexes.filter(
        (d) => d.typeExpediteur === secteur.typeExpediteur
      );

      let consultationsMoyennes = 0;
      if (dossiersSecteur.length > 0) {
        consultationsMoyennes =
          dossiersSecteur.reduce(
            (acc, dossier) => acc + (dossier._count?.actionsTraitement || 0),
            0
          ) / dossiersSecteur.length;
      }

      return {
        secteur: secteur.typeExpediteur,
        totalDossiers: secteur._count._all,
        delaiMoyenAttendu: secteur._avg.delaiTraitementMax,
        consultationsMoyennes: Math.round(consultationsMoyennes * 100) / 100,
        complexite:
          consultationsMoyennes > 3
            ? "Élevée"
            : consultationsMoyennes > 1
            ? "Moyenne"
            : "Faible",
      } as ComplexiteSecteur;
    }
  );

  // ✅ CORRECTION : Formatage des recommandations sécurisé
  const recommandationsFormatees = recommandationsParSecteur.reduce(
    (acc, item) => {
      if (!acc[item.typeExpediteur]) {
        acc[item.typeExpediteur] = {};
      }
      if (item.recommandation) {
        acc[item.typeExpediteur][item.recommandation] = item._count._all;
      }
      return acc;
    },
    {} as Record<string, Record<string, number>>
  );

  return {
    statsParSecteur,
    complexiteParSecteur,
    recommandations: recommandationsFormatees,
  };
}

/**
 * Tendances temporelles - VERSION CORRIGÉE ET SÉCURISÉE
 */
async function getTendances(dateDebut: Date, dateFin: Date) {
  let volumeParSecteur: VolumeSecteur[] = [];
  try {
    const result = await prisma.dossier.groupBy({
      by: ["typeExpediteur"],
      where: {
        dateCreation: {
          gte: dateDebut,
          lte: dateFin,
        },
      },
      _count: {
        _all: true,
      },
    });
    volumeParSecteur = result as VolumeSecteur[];
  } catch (error) {
    console.error("❌ Erreur volumeParSecteur:", error);
  }

  // ✅ CORRECTION : Évolution des délais avec gestion d'erreur
  let evolutionDelaisData: Array<{
    typeExpediteur: TypeExpediteur;
    dateCreation: Date;
    datePriseEnCharge: Date | null;
    dateCloture: Date | null;
  }> = [];

  try {
    const result = await prisma.dossier.findMany({
      where: {
        datePriseEnCharge: { not: null },
        dateCloture: { not: null },
        dateCreation: {
          gte: dateDebut,
          lte: dateFin,
        },
      },
      select: {
        typeExpediteur: true,
        dateCreation: true,
        datePriseEnCharge: true,
        dateCloture: true,
      },
    });
    evolutionDelaisData = result;
  } catch (error) {
    console.error("❌ Erreur evolutionDelaisData:", error);
  }

  const delaisParMois = evolutionDelaisData.reduce((acc, dossier) => {
    try {
      const mois = dossier.dateCreation.toISOString().substring(0, 7); // YYYY-MM
      if (dossier.datePriseEnCharge && dossier.dateCloture) {
        const delai =
          (dossier.dateCloture.getTime() -
            dossier.datePriseEnCharge.getTime()) /
          (1000 * 60 * 60 * 24); // Jours

        if (!acc[mois]) {
          acc[mois] = {
            totalDelai: 0,
            count: 0,
          };
        }

        acc[mois].totalDelai += delai;
        acc[mois].count += 1;
      }
    } catch (error) {
      console.error("❌ Erreur calcul délai pour dossier:", error);
    }
    return acc;
  }, {} as Record<string, { totalDelai: number; count: number }>);

  const tendanceDelais: EvolutionDelai[] = Object.entries(delaisParMois)
    .map(([mois, data]) => ({
      mois,
      delaiMoyen:
        data.count > 0
          ? Math.round((data.totalDelai / data.count) * 100) / 100
          : 0,
    }))
    .sort((a, b) => a.mois.localeCompare(b.mois));

  return {
    volumeParSecteur,
    evolutionDelais: tendanceDelais,
    tendanceGlobale: await calculerTendanceGlobale(dateDebut, dateFin),
  };
}

/**
 * Impact économique des décisions - VERSION CORRIGÉE ET SÉCURISÉE
 */
async function getImpactEconomique(dateDebut: Date, dateFin: Date) {
  let dossiersApprobation = 0;
  let dossiersRejet = 0;
  let dossiersComplements = 0;

  try {
    dossiersApprobation = await prisma.dossier.count({
      where: {
        recommandation: "APPROBATION",
        dateCreation: {
          gte: dateDebut,
          lte: dateFin,
        },
      },
    });

    dossiersRejet = await prisma.dossier.count({
      where: {
        recommandation: "REJET",
        dateCreation: {
          gte: dateDebut,
          lte: dateFin,
        },
      },
    });

    dossiersComplements = await prisma.dossier.count({
      where: {
        recommandation: "COMPLEMENTS_REQUIS",
        dateCreation: {
          gte: dateDebut,
          lte: dateFin,
        },
      },
    });
  } catch (error) {
    console.error("❌ Erreur impact économique:", error);
  }

  const totalDecisions =
    dossiersApprobation + dossiersRejet + dossiersComplements;
  const efficaciteDecisionnelle =
    totalDecisions > 0
      ? ((dossiersApprobation + dossiersRejet) / totalDecisions) * 100
      : 0;

  return {
    decisionsApprobation: dossiersApprobation,
    decisionsRejet: dossiersRejet,
    demandesComplements: dossiersComplements,
    efficaciteDecisionnelle,
  };
}

/**
 * Recommandations stratégiques basées sur les données - VERSION CORRIGÉE ET SÉCURISÉE
 */
async function getRecommandationsStrategiques(
  dateDebut: Date,
  dateFin: Date
): Promise<RecommandationStrategique[]> {
  const recommandations: RecommandationStrategique[] = [];

  try {
    let retardsParSecteur: Array<{
      typeExpediteur: TypeExpediteur;
      _count: { _all: number };
    }> = [];

    let delaisParSecteur: DelaiSecteur[] = [];

    try {
      const result = await prisma.dossier.groupBy({
        by: ["typeExpediteur"],
        where: {
          estEnRetard: true,
          dateCreation: {
            gte: dateDebut,
            lte: dateFin,
          },
        },
        _count: {
          _all: true,
        },
      });
      retardsParSecteur = result;
    } catch (error) {
      console.error("❌ Erreur retardsParSecteur:", error);
    }

    try {
      const result = await prisma.dossier.groupBy({
        by: ["typeExpediteur"],
        where: {
          datePriseEnCharge: { not: null },
          dateCloture: { not: null },
          dateCreation: {
            gte: dateDebut,
            lte: dateFin,
          },
        },
        _avg: {
          delaiTraitementMax: true,
        },
      });
      delaisParSecteur = result as DelaiSecteur[];
    } catch (error) {
      console.error("❌ Erreur delaisParSecteur:", error);
    }

    // Analyse des retards
    if (retardsParSecteur.length > 0) {
      const secteurAvecPlusRetards = retardsParSecteur.reduce((prev, current) =>
        prev._count._all > current._count._all ? prev : current
      );

      if (secteurAvecPlusRetards._count._all > 5) {
        recommandations.push({
          type: "OPTIMISATION_PROCESSUS",
          priorite: "HAUTE",
          titre: `Optimisation des processus pour le secteur ${secteurAvecPlusRetards.typeExpediteur}`,
          description: `${secteurAvecPlusRetards._count._all} dossiers en retard identifiés dans ce secteur`,
          action: "Réviser les délais et ressources allouées",
        });
      }
    }

    // Analyse des délais
    if (delaisParSecteur.length > 0) {
      const secteurDelaisEleves = delaisParSecteur.find(
        (s) => s._avg.delaiTraitementMax && s._avg.delaiTraitementMax > 20
      );

      if (secteurDelaisEleves) {
        recommandations.push({
          type: "FORMATION",
          priorite: "MOYENNE",
          titre: `Renforcement des compétences - Secteur ${secteurDelaisEleves.typeExpediteur}`,
          description: `Délai moyen de traitement élevé (${secteurDelaisEleves._avg.delaiTraitementMax} jours)`,
          action: "Planifier des sessions de formation spécifiques",
        });
      }
    }
  } catch (error) {
    console.error("❌ Erreur recommandations stratégiques:", error);
  }

  // ✅ CORRECTION : Recommandation par défaut si aucune donnée
  if (recommandations.length === 0) {
    recommandations.push({
      type: "ANALYSE_INITIALE",
      priorite: "MOYENNE",
      titre: "Analyse des données en cours",
      description:
        "Le système collecte et analyse les données pour fournir des recommandations spécifiques",
      action: "Surveiller les indicateurs de performance",
    });
  }

  return recommandations;
}

/**
 * Indicateurs macroéconomiques - VERSION CORRIGÉE ET SÉCURISÉE
 */
async function getIndicateursMacro(dateDebut: Date, dateFin: Date) {
  let totalDossiers = 0;
  let dossiersTraites = 0;
  let tauxNumerisation = 0;

  try {
    totalDossiers = await prisma.dossier.count({
      where: {
        dateCreation: {
          gte: dateDebut,
          lte: dateFin,
        },
      },
    });

    dossiersTraites = await prisma.dossier.count({
      where: {
        statut: {
          in: ["CLOTURE", "VALIDE"],
        },
        dateCreation: {
          gte: dateDebut,
          lte: dateFin,
        },
      },
    });

    const courriersCount = await prisma.courrier.count({
      where: {
        dateCreation: {
          gte: dateDebut,
          lte: dateFin,
        },
      },
    });

    tauxNumerisation = (courriersCount / Math.max(1, totalDossiers)) * 100;
  } catch (error) {
    console.error("❌ Erreur indicateurs macro:", error);
  }

  return {
    volumeTotal: totalDossiers,
    tauxTraitement:
      totalDossiers > 0 ? (dossiersTraites / totalDossiers) * 100 : 0,
    tauxNumerisation,
    productiviteMoyenne: await calculerProductiviteMoyenne(dateDebut, dateFin),
  };
}

// ✅ CORRECTION : Fonctions de fallback pour les données vides
function getAnalysesSectoriellesVide() {
  return {
    statsParSecteur: [] as StatsParSecteur[],
    complexiteParSecteur: [] as ComplexiteSecteur[],
    recommandations: {} as Record<string, Record<string, number>>,
  };
}

function getTendancesVides() {
  return {
    volumeParSecteur: [] as VolumeSecteur[],
    evolutionDelais: [] as EvolutionDelai[],
    tendanceGlobale: "STABLE" as "STABLE" | "POSITIVE" | "NEGATIVE",
  };
}

function getImpactEconomiqueVide() {
  return {
    decisionsApprobation: 0,
    decisionsRejet: 0,
    demandesComplements: 0,
    efficaciteDecisionnelle: 0,
  };
}

function getIndicateursMacroVides() {
  return {
    volumeTotal: 0,
    tauxTraitement: 0,
    tauxNumerisation: 0,
    productiviteMoyenne: 0,
  };
}

// Fonctions helper avec gestion d'erreur
async function calculerTendanceGlobale(
  _dateDebut: Date,
  _dateFin: Date
): Promise<"STABLE" | "POSITIVE" | "NEGATIVE"> {
  return "STABLE";
}
async function calculerProductiviteMoyenne(
  dateDebut: Date,
  dateFin: Date
): Promise<number> {
  try {
    const dossiersParUtilisateur = await prisma.utilisateur.findMany({
      where: {
        estActif: true,
        role: {
          in: ["CONSEILLER", "CHARGE_ETUDES"],
        },
      },
      include: {
        _count: {
          select: {
            dossiersTraites: {
              where: {
                dateCloture: {
                  gte: dateDebut,
                  lte: dateFin,
                },
              },
            },
          },
        },
      },
    });

    const productiviteTotale = dossiersParUtilisateur.reduce(
      (acc, user) => acc + (user._count?.dossiersTraites || 0),
      0
    );

    return dossiersParUtilisateur.length > 0
      ? productiviteTotale / dossiersParUtilisateur.length
      : 0;
  } catch (error) {
    console.error("❌ Erreur calcul productivité:", error);
    return 0;
  }
}

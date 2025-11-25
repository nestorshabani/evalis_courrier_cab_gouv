//src/app/api/supervision/alertes/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";


export async function GET(request: NextRequest) {
  try {
    // 🔐 AUTHENTIFICATION
    const user = await AuthService.getCurrentUserFromRequest(request);
    if (!user || !["SUPER_ADMIN", "DIRECTEUR_CABINET"].includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Accès non autorisé" },
        { status: 403 }
      );
    }

    // 📅 PÉRIODE : 7 derniers jours pour les alertes
    const aujourdhui = new Date();
    const dateDebutAlertes = new Date(
      aujourdhui.getTime() - 7 * 24 * 60 * 60 * 1000
    );

    // 🚨 DÉTECTION DES ALERTES
    const alertes = [];

    // 1. Dossiers en retard critique
    const dossiersRetardCritique = await prisma.dossier.findMany({
      where: {
        estEnRetard: true,
        dateDerniereRelance: {
          lt: new Date(aujourdhui.getTime() - 2 * 24 * 60 * 60 * 1000),
        },
      },
      include: {
        coordination: { select: { nom: true, couleur: true } },
        assigneA: { select: { nom: true, prenom: true } },
      },
      take: 10,
    });

    dossiersRetardCritique.forEach((dossier) => {
      alertes.push({
        id: `retard-${dossier.id}`,
        type: "RETARD" as const,
        severite: "CRITIQUE" as const,
        titre: "Dossier en retard critique",
        description: `Le dossier "${dossier.objet}" est en retard depuis plus de 48h`,
        cible: dossier.assigneA
          ? `${dossier.assigneA.prenom} ${dossier.assigneA.nom}`
          : "Non assigné",
        dateDetection: dossier.dateDerniereRelance || dossier.dateDepot,
        actionRequise: true,
      });
    });

    // 2. Courriers non attribués
    const courriersNonAttribues = await prisma.courrier.count({
      where: {
        dateCreation: { gte: dateDebutAlertes },
        dossierCree: null,
        statut: { in: ["EN_ATTENTE", "ENREGISTRE"] },
      },
    });

    if (courriersNonAttribues > 5) {
      alertes.push({
        id: "courriers-non-attribues",
        type: "DOSSIER_BLOQUE" as const,
        severite: "ELEVEE" as const,
        titre: "Courriers en attente d'attribution",
        description: `${courriersNonAttribues} courriers n'ont pas encore été transformés en dossiers`,
        cible: "Système d'attribution",
        dateDetection: aujourdhui.toISOString(),
        actionRequise: true,
      });
    }

    // 3. Charge de travail élevée
    const chargeUtilisateurs = await prisma.utilisateur.findMany({
      where: {
        role: { in: ["CONSEILLER", "CHARGE_ETUDES"] },
        estActif: true,
      },
      include: {
        _count: {
          select: {
            dossiersAssignes: {
              where: {
                statut: { in: ["ATTRIBUE", "EN_TRAITEMENT", "EN_VALIDATION"] },
              },
            },
          },
        },
      },
    });

    chargeUtilisateurs.forEach((utilisateur) => {
      if (utilisateur._count.dossiersAssignes > 10) {
        alertes.push({
          id: `charge-${utilisateur.id}`,
          type: "CHARGE_ELEVEE" as const,
          severite: "MOYENNE" as const,
          titre: "Charge de travail élevée",
          description: `${utilisateur.prenom} ${utilisateur.nom} a ${utilisateur._count.dossiersAssignes} dossiers en cours`,
          cible: `${utilisateur.prenom} ${utilisateur.nom}`,
          dateDetection: aujourdhui.toISOString(),
          actionRequise: false,
        });
      }
    });

    // 4. Performance basse détection
    const performanceBasse = await prisma.actionTraitement.groupBy({
      by: ["utilisateurId"],
      where: {
        dateCreation: { gte: dateDebutAlertes },
        efficaciteScore: { not: null },
      },
      _avg: {
        efficaciteScore: true,
      },
      having: {
        efficaciteScore: {
          _avg: { lt: 50 },
        },
      },
    });

    if (performanceBasse.length > 0) {
      alertes.push({
        id: "performance-basse",
        type: "PERFORMANCE_BASSE" as const,
        severite: "MOYENNE" as const,
        titre: "Performance d'équipe à améliorer",
        description: `${performanceBasse.length} collaborateur(s) avec une performance inférieure à 50%`,
        cible: "Équipe de traitement",
        dateDetection: aujourdhui.toISOString(),
        actionRequise: true,
      });
    }

    // Tri par sévérité et date
    const severiteOrdre = { CRITIQUE: 0, ELEVEE: 1, MOYENNE: 2, FAIBLE: 3 };
    alertes.sort((a, b) => {
      if (severiteOrdre[a.severite] !== severiteOrdre[b.severite]) {
        return severiteOrdre[a.severite] - severiteOrdre[b.severite];
      }
      return (
        new Date(b.dateDetection).getTime() -
        new Date(a.dateDetection).getTime()
      );
    });

    return NextResponse.json({
      success: true,
      data: { alertes },
    });
  } catch (error: unknown) {
    console.error("❌ Erreur API alertes:", error);
    return NextResponse.json(
      { success: false, error: "Erreur lors du chargement des alertes" },
      { status: 500 }
    );
  }
}

// src/app/api/courriers/[id]/creer-dossier/route.ts
import { NextRequest, NextResponse } from "next/server";
import { AuthService } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Vérification d'authentification avec VOTRE système
    const user = await AuthService.getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    // Vérification des permissions (Directeur de Cabinet uniquement)
    if (user.role !== "DIRECTEUR_CABINET") {
      return NextResponse.json(
        { error: "Permissions insuffisantes" },
        { status: 403 }
      );
    }

    const courrierId = (await params).id;
    const { delaiTraitementMax, priorite } = await request.json();

    // Récupérer le courrier avec ses relations
    const courrier = await prisma.courrier.findUnique({
      where: { id: courrierId },
      include: {
        coordinationProposee: {
          include: {
            configurationsDelai: {
              where: { actif: true },
            },
          },
        },
      },
    });

    if (!courrier) {
      return NextResponse.json(
        { error: "Courrier non trouvé" },
        { status: 404 }
      );
    }

    // AJOUTEZ ICI LA VALIDATION :
    if (!courrier.coordinationProposeeId) {
      return NextResponse.json(
        {
          error:
            "Le courrier doit avoir une coordination proposée pour créer un dossier",
          details:
            "Le Directeur de Cabinet doit d'abord analyser et proposer une coordination",
        },
        { status: 400 }
      );
    }

    // Vérifier si un dossier existe déjà
    const dossierExistant = await prisma.dossier.findFirst({
      where: { courrierOrigineId: courrierId },
    });

    if (dossierExistant) {
      return NextResponse.json(
        {
          error: "Un dossier existe déjà pour ce courrier",
          dossierId: dossierExistant.id,
        },
        { status: 400 }
      );
    }

    // Générer le numéro de dossier (cohérent avec votre système)
    const count = await prisma.dossier.count({
      where: {
        dateCreation: {
          gte: new Date(new Date().getFullYear(), 0, 1),
          lt: new Date(new Date().getFullYear() + 1, 0, 1),
        },
      },
    });

    const numeroDossier = `DOSS-${new Date().getFullYear()}-${(count + 1)
      .toString()
      .padStart(4, "0")}`;

    // Déterminer les délais
    const delaiDefaut =
      courrier.coordinationProposee?.configurationsDelai?.[0]
        ?.delaiTraitementMax || 15;
    const delaiFinal = delaiTraitementMax || delaiDefaut;

    // Créer le dossier
    const dossier = await prisma.dossier.create({
      data: {
        numero: numeroDossier,
        objet: courrier.objet,
        description: courrier.description,
        typeExpediteur: courrier.typeExpediteur,
        nomExpediteur: courrier.nomExpediteur,
        contactExpediteur: courrier.contactExpediteur,
        adresseExpediteur: courrier.adresseExpediteur,
        coordinationId: courrier.coordinationProposeeId,
        priorite: priorite || "NORMAL",
        delaiTraitementMax: delaiFinal,
        motsCles: courrier.motsCles,
        courrierOrigineId: courrierId,
        statut: "ATTENTE_ATTRIBUTION",
      },
      include: {
        coordination: true,
        courrierOrigine: true,
      },
    });

    // Mettre à jour le statut du courrier
    await prisma.courrier.update({
      where: { id: courrierId },
      data: { statut: "ENREGISTRE" },
    });

    // Journaliser l'action (cohérent avec votre système)
    await prisma.journalAudit.create({
      data: {
        action: "CREATION_DOSSIER",
        entite: "Dossier",
        entiteId: dossier.id,
        utilisateurId: user.id,
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent") || "unknown",
        reussi: true,
      },
    });

    // Créer une action de traitement
    await prisma.actionTraitement.create({
      data: {
        typeAction: "CREATION_DOSSIER",
        description: `Création du dossier ${numeroDossier} à partir du courrier ${courrier.numero}`,
        dossierId: dossier.id,
        utilisateurId: user.id,
        dateDebut: new Date(),
        dateFin: new Date(),
      },
    });

    return NextResponse.json(
      {
        success: true,
        dossier,
        message: "Dossier créé avec succès",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erreur création dossier:", error);

    // Journalisation d'erreur
    const user = await AuthService.getCurrentUser();
    await prisma.journalAudit.create({
      data: {
        action: "CREATION_DOSSIER",
        entite: "Dossier",
        entiteId: (await params).id,
        utilisateurId: user?.id || "unknown",
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent") || "unknown",
        messageErreur:
          error instanceof Error ? error.message : "Erreur inconnue",
        reussi: false,
      },
    });

    return NextResponse.json(
      {
        success: false,
        error: "Erreur lors de la création du dossier",
      },
      { status: 500 }
    );
  }
}

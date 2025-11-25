// src/app/api/dossiers/[id]/attribuer/route.ts
import { authorizeApiRequest } from "@/middleware/authorization";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Vérification par le middleware d'autorisation
    const authResponse = await authorizeApiRequest(request);
    if (authResponse) return authResponse;

    // Récupérer l'utilisateur depuis les headers (déjà vérifié par le middleware)
    const userId = request.headers.get("X-User-ID");
    const userRole = request.headers.get("X-User-Role");
    const userNom = request.headers.get("X-User-Nom");
    const userPrenom = request.headers.get("X-User-Prenom");

    if (!userId || !userRole) {
      return NextResponse.json(
        { success: false, error: "Contexte utilisateur manquant" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await request.json();
    const { assigneAId, delaiTraitementMax, commentaires } = body;

    if (!assigneAId) {
      return NextResponse.json(
        { success: false, error: "L'utilisateur assigné est requis" },
        { status: 400 }
      );
    }

    // Récupérer le dossier
    const dossier = await prisma.dossier.findUnique({
      where: { id },
      include: { assigneA: true },
    });

    if (!dossier) {
      return NextResponse.json(
        { success: false, error: "Dossier non trouvé" },
        { status: 404 }
      );
    }

    // Vérifier que l'utilisateur assigné existe
    const utilisateurAssigné = await prisma.utilisateur.findUnique({
      where: { id: assigneAId },
    });

    if (!utilisateurAssigné) {
      return NextResponse.json(
        { success: false, error: "Utilisateur assigné non trouvé" },
        { status: 404 }
      );
    }

    // Vérifier que l'utilisateur assigné a le bon rôle
    const rolesAutorises = ["CONSEILLER", "CHARGE_ETUDES"];
    if (!rolesAutorises.includes(utilisateurAssigné.role)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "L'utilisateur assigné doit être un Conseiller ou Chargé d'études",
        },
        { status: 400 }
      );
    }

    // Vérifier le statut actuel
    if (dossier.statut !== "ATTENTE_ATTRIBUTION") {
      return NextResponse.json(
        {
          success: false,
          error: "Le dossier n'est pas en attente d'attribution",
        },
        { status: 400 }
      );
    }

    // Mettre à jour le dossier
    const dossierMisAJour = await prisma.dossier.update({
      where: { id },
      data: {
        statut: "ATTRIBUE",
        assigneAId: assigneAId,
        dateAttribution: new Date(),
        delaiTraitementMax: delaiTraitementMax || dossier.delaiTraitementMax,
      },
      include: {
        coordination: { select: { nom: true, couleur: true } },
        assigneA: {
          select: { id: true, nom: true, prenom: true, email: true },
        },
      },
    });

    // Journalisation
    await prisma.journalAudit.create({
      data: {
        action: "ATTRIBUTION_DOSSIER",
        entite: "Dossier",
        entiteId: id,
        utilisateurId: userId,
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent"),
        reussi: true,
      },
    });

    // Créer une action de traitement
    await prisma.actionTraitement.create({
      data: {
        typeAction: "ATTRIBUTION",
        description: `Dossier attribué à ${utilisateurAssigné.prenom} ${utilisateurAssigné.nom}`,
        dossierId: id,
        utilisateurId: userId,
        dateDebut: new Date(),
        details: {
          assigneA: {
            id: utilisateurAssigné.id,
            nom: utilisateurAssigné.nom,
            prenom: utilisateurAssigné.prenom,
          },
          assignePar: {
            id: userId,
            nom: userNom || "Inconnu",
            prenom: userPrenom || "Inconnu",
          },
          delaiTraitementMax: delaiTraitementMax,
          commentaires: commentaires,
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: dossierMisAJour,
      message: "Dossier attribué avec succès",
    });
  } catch (error: unknown) {
    console.error("Erreur attribution dossier:", error);

    await prisma.journalAudit.create({
      data: {
        action: "ERREUR_ATTRIBUTION_DOSSIER",
        entite: "Dossier",
        entiteId: (await params).id,
        utilisateurId: "unknown",
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent"),
        reussi: false,
        messageErreur:
          error instanceof Error ? error.message : "Erreur inconnue",
      },
    });

    return NextResponse.json(
      { success: false, error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}

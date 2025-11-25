// src/app/api/dossiers/[id]/documents/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { existsSync } from "fs";
import { TypeDocument } from "@prisma/client";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = request.headers.get("authorization")?.replace("Bearer ", "");
    if (!token) {
      return NextResponse.json(
        { success: false, error: "Token manquant" },
        { status: 401 }
      );
    }

    const user = await AuthService.verifyToken(token);
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Token invalide" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const formData = await request.formData();
    const file = formData.get("file") as File;
    const type = formData.get("type") as string;
    const titre = formData.get("titre") as string;

    if (!file || !type || !titre) {
      return NextResponse.json(
        { success: false, error: "Fichier, type et titre sont requis" },
        { status: 400 }
      );
    }

    // Vérifier que le dossier existe
    const dossier = await prisma.dossier.findUnique({
      where: { id },
    });

    if (!dossier) {
      return NextResponse.json(
        { success: false, error: "Dossier non trouvé" },
        { status: 404 }
      );
    }

    // Créer le répertoire de stockage
    const uploadDir = join(process.cwd(), "uploads", "documents", id);
    if (!existsSync(uploadDir)) {
      await mkdir(uploadDir, { recursive: true });
    }

    // Générer un nom de fichier unique
    const timestamp = Date.now();
    const extension = file.name.split(".").pop();
    const fileName = `${timestamp}-${file.name.replace(
      /[^a-zA-Z0-9.-]/g,
      "_"
    )}`;
    const filePath = join(uploadDir, fileName);

    // Convertir le fichier en buffer et l'écrire
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filePath, buffer);

    // Créer l'entrée document dans la base
    const document = await prisma.document.create({
      data: {
        type: type as TypeDocument,
        titre: titre.trim(),
        cheminFichier: filePath,
        dossierId: id,
        auteurId: user.id,
        formatFichier: extension,
        tailleFichier: buffer.length,
      },
      include: {
        auteur: {
          select: { nom: true, prenom: true },
        },
      },
    });

    // Journalisation
    await prisma.journalAudit.create({
      data: {
        action: "UPLOAD_DOCUMENT",
        entite: "Document",
        entiteId: document.id,
        utilisateurId: user.id,
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent"),
        reussi: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: document,
      message: "Document uploadé avec succès",
    });
  } catch (error: unknown) {
    console.error("Erreur upload document:", error);
    return NextResponse.json(
      { success: false, error: "Erreur lors de l'upload du document" },
      { status: 500 }
    );
  }
}

// GET - Liste des documents d'un dossier
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = request.headers.get("authorization")?.replace("Bearer ", "");
    if (!token) {
      return NextResponse.json(
        { success: false, error: "Token manquant" },
        { status: 401 }
      );
    }

    const user = await AuthService.verifyToken(token);
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Token invalide" },
        { status: 401 }
      );
    }

    const { id } = await params;

    const documents = await prisma.document.findMany({
      where: { dossierId: id },
      include: {
        auteur: {
          select: { nom: true, prenom: true },
        },
      },
      orderBy: { dateCreation: "desc" },
    });

    return NextResponse.json({
      success: true,
      data: documents,
    });
  } catch (error: unknown) {
    console.error("Erreur récupération documents:", error);
    return NextResponse.json(
      { success: false, error: "Erreur lors de la récupération des documents" },
      { status: 500 }
    );
  }
}

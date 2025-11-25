// src/app/api/courriers/[id]/documents/route.ts
import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { existsSync } from "fs";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";
import { TypeDocumentCourrier } from "@prisma/client";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await AuthService.getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    // Vérifier que le courrier existe
    const courrier = await prisma.courrier.findUnique({
      where: { id: (await params).id },
    });

    if (!courrier) {
      return NextResponse.json(
        { error: "Courrier non trouvé" },
        { status: 404 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file") as File;
    const typeDocument = formData.get("typeDocument") as string;

    if (!file) {
      return NextResponse.json({ error: "Fichier manquant" }, { status: 400 });
    }

    // Validation du type de document avec l'enum Prisma
    const validDocumentTypes = Object.values(TypeDocumentCourrier);
    if (!validDocumentTypes.includes(typeDocument as TypeDocumentCourrier)) {
      return NextResponse.json(
        { error: "Type de document invalide" },
        { status: 400 }
      );
    }

    // Créer le dossier de stockage si inexistant
    const uploadDir = join(process.cwd(), "uploads", "courriers", (await params).id);
    if (!existsSync(uploadDir)) {
      await mkdir(uploadDir, { recursive: true });
    }

    // Générer un nom de fichier unique
    const timestamp = Date.now();
    const originalName = file.name;
    const fileName = `${timestamp}-${originalName}`;
    const filePath = join(uploadDir, fileName);

    // Convertir le File en Buffer et l'écrire
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filePath, buffer);

    // Enregistrer le document en base de données
    const document = await prisma.documentCourrier.create({
      data: {
        nomFichier: originalName,
        cheminFichier: filePath,
        typeDocument: typeDocument as TypeDocumentCourrier,
        taille: buffer.length,
        courrierId: (await params).id,
      },
    });

    // Journalisation
    await prisma.journalAudit.create({
      data: {
        action: "UPLOAD_DOCUMENT_COURRIER",
        entite: "DocumentCourrier",
        entiteId: document.id,
        utilisateurId: user.id,
        reussi: true,
      },
    });

    // Action de traitement pour l'upload
    await prisma.actionTraitement.create({
      data: {
        typeAction: "UPLOAD_DOCUMENT",
        description: `Upload du document "${originalName}"`,
        courrierId: (await params).id,
        utilisateurId: user.id,
        dateDebut: new Date(),
        dateFin: new Date(),
      },
    });

    return NextResponse.json(document, { status: 201 });
  } catch (error) {
    console.error("Erreur upload document:", error);
    return NextResponse.json(
      { error: "Erreur lors de l'upload du document" },
      { status: 500 }
    );
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await AuthService.getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const documents = await prisma.documentCourrier.findMany({
      where: { courrierId: (await params).id },
      orderBy: { dateCreation: "desc" },
    });

    return NextResponse.json({ documents });
  } catch (error) {
    console.error("Erreur récupération documents:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération des documents" },
      { status: 500 }
    );
  }
}

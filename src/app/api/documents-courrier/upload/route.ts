// src/app/api/documents-courrier/upload/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { createHash } from "crypto";
import { stat } from "fs/promises";
import { authorizeApiRequest } from "@/middleware/authorization";
import { TypeDocumentCourrier, RoleUtilisateur } from "@prisma/client";

/* ---------- CONFIGURATION ---------- */
const UPLOAD_DIR = join(process.cwd(), "uploads", "courriers");
const MAX_SIZE = 10 * 1024 * 1024; // 10 Mo
const ALLOWED_MIME = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

/* ---------- HELPER : ensureDir ---------- */
async function ensureDir(path: string) {
  try {
    await stat(path);
  } catch {
    await mkdir(path, { recursive: true });
  }
}

/* ---------- POST ---------- */
export async function POST(request: NextRequest) {
  try {
    /* 1. Autorisation */
    const authResponse = await authorizeApiRequest(request);
    if (authResponse) return authResponse;

    const userId = request.headers.get("X-User-ID")!;
    const userRole = request.headers.get("X-User-Role")!;

    // 🔥 CORRECTION : Utiliser l'enum Prisma pour la cohérence parfaite
    if (userRole !== RoleUtilisateur.AGENT_RECEPTION) {
      return NextResponse.json(
        { success: false, error: "Rôle insuffisant" },
        { status: 403 }
      );
    }

    /* 2. Parsing FormData */
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const courrierId = formData.get("courrierId") as string;
    const typeDocument = formData.get("typeDocument") as string;

    if (!file || !courrierId || !typeDocument) {
      return NextResponse.json(
        {
          success: false,
          error: "Champs manquants (file, courrierId, typeDocument)",
        },
        { status: 400 }
      );
    }

    /* 3. Validation fichier */
    if (!ALLOWED_MIME.includes(file.type)) {
      return NextResponse.json(
        { success: false, error: "Type de fichier non autorisé" },
        { status: 400 }
      );
    }
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { success: false, error: "Fichier > 10 Mo" },
        { status: 400 }
      );
    }

    /* 4. Vérification courrier */
    const courrier = await prisma.courrier.findUnique({
      where: { id: courrierId },
      select: { statut: true },
    });
    if (!courrier) {
      return NextResponse.json(
        { success: false, error: "Courrier introuvable" },
        { status: 404 }
      );
    }
    if (courrier.statut !== "EN_ATTENTE") {
      return NextResponse.json(
        { success: false, error: "Le courrier a déjà été traité" },
        { status: 409 }
      );
    }

    /* 5. Hash + nom unique */
    const buffer = Buffer.from(await file.arrayBuffer());
    const hash = createHash("sha256").update(buffer).digest("hex").slice(0, 16);
    const ext = file.name.split(".").pop() || "bin";
    const fileName = `${hash}.${ext}`;
    const subDir = new Date().toISOString().slice(0, 7); // YYYY-MM
    const dirPath = join(UPLOAD_DIR, subDir);
    const filePath = join(dirPath, fileName);
    const relativePath = `courriers/${subDir}/${fileName}`;

    /* 6. Écriture disque */
    await ensureDir(dirPath);
    await writeFile(filePath, buffer);

    /* 7. Enregistrement base */
    const docRecord = await prisma.documentCourrier.create({
      data: {
        nomFichier: file.name,
        cheminFichier: relativePath,
        typeDocument: typeDocument as TypeDocumentCourrier,
        taille: file.size,
        courrierId,
      },
    });

    /* 8. Journal audit */
    await prisma.journalAudit.create({
      data: {
        action: "UPLOAD_DOCUMENT_COURRIER",
        entite: "DocumentCourrier",
        entiteId: docRecord.id,
        utilisateurId: userId,
        adresseIP: request.headers.get("x-forwarded-for") ?? "unknown",
        agentUtilisateur: request.headers.get("user-agent"),
        reussi: true,
      },
    });

    /* 9. Réponse */
    return NextResponse.json({
      success: true,
      data: {
        id: docRecord.id,
        nomFichier: docRecord.nomFichier,
        cheminFichier: docRecord.cheminFichier,
        taille: docRecord.taille,
        typeDocument: docRecord.typeDocument,
      },
      message: "Document uploadé avec succès",
    });
  } catch (error: unknown) {
    console.error("Erreur API upload document courrier:", error);

    /* Journal erreur */
    try {
      await prisma.journalAudit.create({
        data: {
          action: "ERREUR_UPLOAD_DOCUMENT_COURRIER",
          entite: "Système",
          utilisateurId: "unknown",
          adresseIP: request.headers.get("x-forwarded-for") ?? "unknown",
          agentUtilisateur: request.headers.get("user-agent"),
          reussi: false,
          messageErreur:
            error instanceof Error ? error.message : "Erreur inconnue",
        },
      });
    } catch (auditError) {
      console.error("Erreur journalisation:", auditError);
    }

    return NextResponse.json(
      { success: false, error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}

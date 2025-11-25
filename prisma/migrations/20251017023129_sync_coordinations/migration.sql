/*
  Warnings:

  - You are about to drop the column `responsable` on the `coordinations` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[courrierOrigineId]` on the table `dossiers` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "TypeCourrier" AS ENUM ('ENTRANT', 'SORTANT');

-- CreateEnum
CREATE TYPE "StatutCourrier" AS ENUM ('EN_ATTENTE', 'ENREGISTRE', 'TRAITE', 'ARCHIVE');

-- CreateEnum
CREATE TYPE "PrioriteCourrier" AS ENUM ('URGENT', 'NORMAL', 'FAIBLE');

-- CreateEnum
CREATE TYPE "TypeDocumentCourrier" AS ENUM ('ORIGINAL', 'COPIE', 'ACCUSE_RECEPTION', 'ANNEXE');

-- CreateEnum
CREATE TYPE "StatutArchivage" AS ENUM ('ARCHIVE', 'DESTRUCTIBLE', 'CONSERVE', 'HISTORIQUE', 'RESTAURE');

-- CreateEnum
CREATE TYPE "TypeEvenement" AS ENUM ('REUNION', 'ECHEANCE', 'AUDIT', 'RAPPORT', 'FORMATION', 'VISITE', 'AUTRE');

-- CreateEnum
CREATE TYPE "PrioriteEvenement" AS ENUM ('HAUTE', 'MOYENNE', 'BASSE');

-- AlterEnum
ALTER TYPE "TypeActionTraitement" ADD VALUE 'UPLOAD_DOCUMENT';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "TypeNotification" ADD VALUE 'CHANGEMENT_STATUT';
ALTER TYPE "TypeNotification" ADD VALUE 'ACCUSE_RECEPTION';

-- DropForeignKey
ALTER TABLE "public"."actions_traitement" DROP CONSTRAINT "actions_traitement_dossierId_fkey";

-- AlterTable
ALTER TABLE "actions_traitement" ADD COLUMN     "courrierId" TEXT,
ALTER COLUMN "dossierId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "coordinations" DROP COLUMN "responsable",
ADD COLUMN     "responsableId" TEXT;

-- AlterTable
ALTER TABLE "dossiers" ADD COLUMN     "archiveParId" TEXT,
ADD COLUMN     "courrierOrigineId" TEXT,
ADD COLUMN     "dateArchivage" TIMESTAMP(3),
ADD COLUMN     "dateDestructionPrevue" TIMESTAMP(3),
ADD COLUMN     "dureeConservation" INTEGER,
ADD COLUMN     "estArchive" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "motifArchivage" TEXT,
ADD COLUMN     "statutArchivage" "StatutArchivage";

-- AlterTable
ALTER TABLE "notifications" ADD COLUMN     "courrierId" TEXT,
ADD COLUMN     "evenementId" TEXT;

-- CreateTable
CREATE TABLE "courriers" (
    "id" TEXT NOT NULL,
    "numero" TEXT NOT NULL,
    "type" "TypeCourrier" NOT NULL DEFAULT 'ENTRANT',
    "objet" TEXT NOT NULL,
    "description" TEXT,
    "typeExpediteur" "TypeExpediteur" NOT NULL,
    "nomExpediteur" TEXT NOT NULL,
    "contactExpediteur" TEXT,
    "adresseExpediteur" TEXT,
    "coordinationId" TEXT NOT NULL,
    "enregistreParId" TEXT NOT NULL,
    "assigneAId" TEXT,
    "statut" "StatutCourrier" NOT NULL DEFAULT 'EN_ATTENTE',
    "priorite" "PrioriteCourrier" NOT NULL DEFAULT 'NORMAL',
    "dateDepot" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateReception" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateTraitement" TIMESTAMP(3),
    "dateCloture" TIMESTAMP(3),
    "dateCreation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateMiseAJour" TIMESTAMP(3) NOT NULL,
    "motsCles" TEXT[],
    "commentaires" TEXT,

    CONSTRAINT "courriers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "documents_courrier" (
    "id" TEXT NOT NULL,
    "nomFichier" TEXT NOT NULL,
    "cheminFichier" TEXT NOT NULL,
    "typeDocument" "TypeDocumentCourrier" NOT NULL,
    "taille" INTEGER NOT NULL,
    "courrierId" TEXT NOT NULL,
    "dateCreation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "documents_courrier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "evenements" (
    "id" TEXT NOT NULL,
    "titre" TEXT NOT NULL,
    "description" TEXT,
    "dateDebut" TIMESTAMP(3) NOT NULL,
    "dateFin" TIMESTAMP(3),
    "typeEvenement" "TypeEvenement" NOT NULL,
    "priorite" "PrioriteEvenement" NOT NULL DEFAULT 'MOYENNE',
    "lieu" TEXT,
    "participantsIds" TEXT[],
    "coordinationId" TEXT,
    "createurId" TEXT NOT NULL,
    "estAnnule" BOOLEAN NOT NULL DEFAULT false,
    "rappel" BOOLEAN NOT NULL DEFAULT true,
    "dateCreation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateMiseAJour" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "evenements_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "courriers_numero_key" ON "courriers"("numero");

-- CreateIndex
CREATE INDEX "courriers_numero_idx" ON "courriers"("numero");

-- CreateIndex
CREATE INDEX "courriers_dateReception_idx" ON "courriers"("dateReception");

-- CreateIndex
CREATE INDEX "courriers_statut_idx" ON "courriers"("statut");

-- CreateIndex
CREATE INDEX "courriers_coordinationId_idx" ON "courriers"("coordinationId");

-- CreateIndex
CREATE INDEX "courriers_typeExpediteur_idx" ON "courriers"("typeExpediteur");

-- CreateIndex
CREATE INDEX "courriers_enregistreParId_idx" ON "courriers"("enregistreParId");

-- CreateIndex
CREATE INDEX "courriers_assigneAId_idx" ON "courriers"("assigneAId");

-- CreateIndex
CREATE INDEX "documents_courrier_courrierId_idx" ON "documents_courrier"("courrierId");

-- CreateIndex
CREATE INDEX "evenements_dateDebut_idx" ON "evenements"("dateDebut");

-- CreateIndex
CREATE INDEX "evenements_typeEvenement_idx" ON "evenements"("typeEvenement");

-- CreateIndex
CREATE INDEX "evenements_coordinationId_idx" ON "evenements"("coordinationId");

-- CreateIndex
CREATE INDEX "actions_traitement_courrierId_idx" ON "actions_traitement"("courrierId");

-- CreateIndex
CREATE UNIQUE INDEX "dossiers_courrierOrigineId_key" ON "dossiers"("courrierOrigineId");

-- CreateIndex
CREATE INDEX "dossiers_statutArchivage_idx" ON "dossiers"("statutArchivage");

-- CreateIndex
CREATE INDEX "dossiers_dateArchivage_idx" ON "dossiers"("dateArchivage");

-- CreateIndex
CREATE INDEX "dossiers_dateDestructionPrevue_idx" ON "dossiers"("dateDestructionPrevue");

-- CreateIndex
CREATE INDEX "dossiers_estArchive_idx" ON "dossiers"("estArchive");

-- CreateIndex
CREATE INDEX "notifications_courrierId_idx" ON "notifications"("courrierId");

-- CreateIndex
CREATE INDEX "notifications_evenementId_idx" ON "notifications"("evenementId");

-- AddForeignKey
ALTER TABLE "coordinations" ADD CONSTRAINT "coordinations_responsableId_fkey" FOREIGN KEY ("responsableId") REFERENCES "utilisateurs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "courriers" ADD CONSTRAINT "courriers_coordinationId_fkey" FOREIGN KEY ("coordinationId") REFERENCES "coordinations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "courriers" ADD CONSTRAINT "courriers_enregistreParId_fkey" FOREIGN KEY ("enregistreParId") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "courriers" ADD CONSTRAINT "courriers_assigneAId_fkey" FOREIGN KEY ("assigneAId") REFERENCES "utilisateurs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_courrierOrigineId_fkey" FOREIGN KEY ("courrierOrigineId") REFERENCES "courriers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_archiveParId_fkey" FOREIGN KEY ("archiveParId") REFERENCES "utilisateurs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documents_courrier" ADD CONSTRAINT "documents_courrier_courrierId_fkey" FOREIGN KEY ("courrierId") REFERENCES "courriers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actions_traitement" ADD CONSTRAINT "actions_traitement_dossierId_fkey" FOREIGN KEY ("dossierId") REFERENCES "dossiers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actions_traitement" ADD CONSTRAINT "actions_traitement_courrierId_fkey" FOREIGN KEY ("courrierId") REFERENCES "courriers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_courrierId_fkey" FOREIGN KEY ("courrierId") REFERENCES "courriers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_evenementId_fkey" FOREIGN KEY ("evenementId") REFERENCES "evenements"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evenements" ADD CONSTRAINT "evenements_createurId_fkey" FOREIGN KEY ("createurId") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evenements" ADD CONSTRAINT "evenements_coordinationId_fkey" FOREIGN KEY ("coordinationId") REFERENCES "coordinations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

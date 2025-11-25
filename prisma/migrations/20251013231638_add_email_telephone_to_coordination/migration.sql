-- CreateEnum
CREATE TYPE "RoleUtilisateur" AS ENUM ('SUPER_ADMIN', 'DIRECTEUR_CABINET', 'MINISTRE_FINANCES', 'CONSEILLER', 'CHARGE_ETUDES', 'AGENT_RECEPTION');

-- CreateEnum
CREATE TYPE "TypeExpediteur" AS ENUM ('CITOYEN', 'ENTREPRISE', 'ONG', 'COMMERCANT', 'AUTRE', 'ADMINISTRATION');

-- CreateEnum
CREATE TYPE "StatutDossier" AS ENUM ('ENREGISTRE', 'ATTENTE_ATTRIBUTION', 'ATTRIBUE', 'EN_TRAITEMENT', 'EN_VALIDATION', 'VALIDE', 'CLOTURE', 'REJETE', 'ARCHIVE');

-- CreateEnum
CREATE TYPE "PrioriteDossier" AS ENUM ('URGENT', 'ELEVEE', 'NORMAL', 'BASSE');

-- CreateEnum
CREATE TYPE "TypeRecommandation" AS ENUM ('APPROBATION', 'REJET', 'MODIFICATION', 'COMPLEMENTS_REQUIS', 'INFORMATION_PURE', 'TRANSFERT');

-- CreateEnum
CREATE TYPE "TypeDocument" AS ENUM ('ACCUSE_RECEPTION', 'NOTE_TECHNIQUE', 'NOTE_INFORMATION', 'PROPOSITION_ARRETE', 'DECISION_FINALE', 'AUTRE', 'RAPPORT_ANALYSE', 'COURRIER_SORTANT');

-- CreateEnum
CREATE TYPE "TypeActionTraitement" AS ENUM ('CREATION_DOSSIER', 'ATTRIBUTION', 'PRISE_EN_CHARGE', 'ANALYSE', 'RECHERCHE', 'REDACTION', 'CONSULTATION', 'SOUMISSION_VALIDATION', 'VALIDATION', 'REJET', 'MODIFICATION', 'CLOTURE', 'RELANCE', 'TRANSFERT', 'ARCHIVAGE');

-- CreateEnum
CREATE TYPE "TypeNotification" AS ENUM ('NOUVEAU_DOSSIER', 'ATTRIBUTION', 'RETARD_ATTRIBUTION', 'RETARD_TRAITEMENT', 'VALIDATION_REQUISE', 'RAPPEL_ECHEANCE', 'DOSSIER_CLOTURE', 'URGENCE', 'RELANCE_AUTOMATIQUE', 'ALERTE_PERFORMANCE', 'NOUVEAU_COMMENTAIRE');

-- CreateEnum
CREATE TYPE "NiveauUrgence" AS ENUM ('BAS', 'MOYEN', 'ELEVE', 'CRITIQUE');

-- CreateEnum
CREATE TYPE "PeriodeRapport" AS ENUM ('QUOTIDIEN', 'HEBDOMADAIRE', 'MENSUEL', 'TRIMESTRIEL', 'ANNUEL');

-- CreateEnum
CREATE TYPE "TypeSauvegarde" AS ENUM ('COMPLETE', 'DIFFERENTIELLE', 'JOURNALIERE');

-- CreateTable
CREATE TABLE "utilisateurs" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "motDePasse" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "prenom" TEXT,
    "telephone" TEXT,
    "role" "RoleUtilisateur" NOT NULL,
    "coordinationId" TEXT,
    "estActif" BOOLEAN NOT NULL DEFAULT true,
    "derniereConnexion" TIMESTAMP(3),
    "dateCreation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateMiseAJour" TIMESTAMP(3) NOT NULL,
    "blocageJusquA" TIMESTAMP(3),
    "expirationTokenReinitialisation" TIMESTAMP(3),
    "tentativesConnexion" INTEGER NOT NULL DEFAULT 0,
    "tokenReinitialisation" TEXT,

    CONSTRAINT "utilisateurs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coordinations" (
    "id" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "description" TEXT,
    "responsable" TEXT,
    "email" TEXT,
    "telephone" TEXT,
    "dateCreation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateMiseAJour" TIMESTAMP(3) NOT NULL,
    "couleur" TEXT,
    "ordreAffichage" INTEGER,

    CONSTRAINT "coordinations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dossiers" (
    "id" TEXT NOT NULL,
    "numero" TEXT NOT NULL,
    "objet" TEXT NOT NULL,
    "description" TEXT,
    "typeExpediteur" "TypeExpediteur" NOT NULL,
    "nomExpediteur" TEXT NOT NULL,
    "contactExpediteur" TEXT,
    "statut" "StatutDossier" NOT NULL DEFAULT 'ENREGISTRE',
    "priorite" "PrioriteDossier" NOT NULL DEFAULT 'NORMAL',
    "coordinationId" TEXT NOT NULL,
    "assigneAId" TEXT,
    "traiteParId" TEXT,
    "dateDepot" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateEnregistrement" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateAttribution" TIMESTAMP(3),
    "datePriseEnCharge" TIMESTAMP(3),
    "dateSoumission" TIMESTAMP(3),
    "dateValidation" TIMESTAMP(3),
    "dateCloture" TIMESTAMP(3),
    "recommandation" "TypeRecommandation",
    "decisionFinale" TEXT,
    "dateCreation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateMiseAJour" TIMESTAMP(3) NOT NULL,
    "adresseExpediteur" TEXT,
    "commentairesValidation" TEXT,
    "dateDerniereRelance" TIMESTAMP(3),
    "delaiAttributionMax" INTEGER,
    "delaiTraitementMax" INTEGER,
    "delaiValidationMax" INTEGER,
    "estEnRetard" BOOLEAN NOT NULL DEFAULT false,
    "motifsRetard" TEXT,
    "motsCles" TEXT[],
    "nombreRelances" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "dossiers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "documents" (
    "id" TEXT NOT NULL,
    "type" "TypeDocument" NOT NULL,
    "titre" TEXT NOT NULL,
    "contenu" TEXT,
    "cheminFichier" TEXT,
    "dossierId" TEXT NOT NULL,
    "auteurId" TEXT NOT NULL,
    "estValide" BOOLEAN NOT NULL DEFAULT false,
    "validePar" TEXT,
    "dateValidation" TIMESTAMP(3),
    "dateCreation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateMiseAJour" TIMESTAMP(3) NOT NULL,
    "commentairesValidation" TEXT,
    "documentParentId" TEXT,
    "estVersionCourante" BOOLEAN NOT NULL DEFAULT true,
    "formatFichier" TEXT,
    "tailleFichier" INTEGER,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "actions_traitement" (
    "id" TEXT NOT NULL,
    "typeAction" "TypeActionTraitement" NOT NULL,
    "description" TEXT,
    "dossierId" TEXT NOT NULL,
    "utilisateurId" TEXT NOT NULL,
    "dureeTraitement" INTEGER,
    "dateDebut" TIMESTAMP(3),
    "dateFin" TIMESTAMP(3),
    "dateCreation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "details" JSONB,
    "difficultesRencontrees" TEXT,
    "efficaciteScore" INTEGER,

    CONSTRAINT "actions_traitement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "type" "TypeNotification" NOT NULL,
    "titre" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "estLue" BOOLEAN NOT NULL DEFAULT false,
    "utilisateurId" TEXT NOT NULL,
    "dossierId" TEXT,
    "dateCreation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateLecture" TIMESTAMP(3),
    "donnees" JSONB,
    "urgence" "NiveauUrgence" NOT NULL DEFAULT 'MOYEN',

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "configurations_delai" (
    "id" TEXT NOT NULL,
    "coordinationId" TEXT NOT NULL,
    "typeDossier" TEXT,
    "delaiAttributionMax" INTEGER NOT NULL,
    "delaiTraitementMax" INTEGER NOT NULL,
    "delaiValidationMax" INTEGER NOT NULL,
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "dateCreation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateMiseAJour" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "configurations_delai_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "configurations_utilisateur" (
    "id" TEXT NOT NULL,
    "utilisateurId" TEXT NOT NULL,
    "langue" TEXT NOT NULL DEFAULT 'fr',
    "fuseauHoraire" TEXT NOT NULL DEFAULT 'Africa/Lubumbashi',
    "notificationsEmail" BOOLEAN NOT NULL DEFAULT true,
    "notificationsPush" BOOLEAN NOT NULL DEFAULT true,
    "themeSombre" BOOLEAN NOT NULL DEFAULT false,
    "widgetsTableauBord" JSONB,
    "dateCreation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateMiseAJour" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "configurations_utilisateur_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rapports_performance" (
    "id" TEXT NOT NULL,
    "periode" "PeriodeRapport" NOT NULL,
    "dateDebut" TIMESTAMP(3) NOT NULL,
    "dateFin" TIMESTAMP(3) NOT NULL,
    "totalDossiersEntrants" INTEGER NOT NULL,
    "totalDossiersTraites" INTEGER NOT NULL,
    "tauxTraitement" DOUBLE PRECISION NOT NULL,
    "delaiMoyenTraitement" DOUBLE PRECISION NOT NULL,
    "statsCoordination" JSONB NOT NULL,
    "statsUtilisateurs" JSONB NOT NULL,
    "dateGeneration" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "estAutomatique" BOOLEAN NOT NULL DEFAULT true,
    "generePar" TEXT,
    "statsTypesDossier" JSONB NOT NULL,
    "tauxRespectDelais" DOUBLE PRECISION NOT NULL,
    "titre" TEXT NOT NULL,
    "totalDossiersEnRetard" INTEGER NOT NULL,

    CONSTRAINT "rapports_performance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "journal_audit" (
    "id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entite" TEXT NOT NULL,
    "entiteId" TEXT,
    "utilisateurId" TEXT NOT NULL,
    "adresseIP" TEXT,
    "agentUtilisateur" TEXT,
    "dateCreation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "messageErreur" TEXT,
    "reussi" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "journal_audit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sauvegardes" (
    "id" TEXT NOT NULL,
    "cheminFichier" TEXT NOT NULL,
    "taille" BIGINT NOT NULL,
    "typeSauvegarde" "TypeSauvegarde" NOT NULL,
    "reussi" BOOLEAN NOT NULL DEFAULT true,
    "messageErreur" TEXT,
    "dateCreation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateDebut" TIMESTAMP(3),
    "dateFin" TIMESTAMP(3),

    CONSTRAINT "sauvegardes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "utilisateurs_email_key" ON "utilisateurs"("email");

-- CreateIndex
CREATE INDEX "utilisateurs_email_idx" ON "utilisateurs"("email");

-- CreateIndex
CREATE INDEX "utilisateurs_role_idx" ON "utilisateurs"("role");

-- CreateIndex
CREATE INDEX "utilisateurs_coordinationId_idx" ON "utilisateurs"("coordinationId");

-- CreateIndex
CREATE UNIQUE INDEX "coordinations_nom_key" ON "coordinations"("nom");

-- CreateIndex
CREATE UNIQUE INDEX "dossiers_numero_key" ON "dossiers"("numero");

-- CreateIndex
CREATE INDEX "dossiers_numero_idx" ON "dossiers"("numero");

-- CreateIndex
CREATE INDEX "dossiers_dateDepot_idx" ON "dossiers"("dateDepot");

-- CreateIndex
CREATE INDEX "dossiers_statut_idx" ON "dossiers"("statut");

-- CreateIndex
CREATE INDEX "dossiers_assigneAId_idx" ON "dossiers"("assigneAId");

-- CreateIndex
CREATE INDEX "dossiers_coordinationId_idx" ON "dossiers"("coordinationId");

-- CreateIndex
CREATE INDEX "dossiers_statut_dateCreation_idx" ON "dossiers"("statut", "dateCreation");

-- CreateIndex
CREATE INDEX "dossiers_estEnRetard_idx" ON "dossiers"("estEnRetard");

-- CreateIndex
CREATE INDEX "dossiers_priorite_statut_idx" ON "dossiers"("priorite", "statut");

-- CreateIndex
CREATE INDEX "documents_dossierId_idx" ON "documents"("dossierId");

-- CreateIndex
CREATE INDEX "documents_auteurId_idx" ON "documents"("auteurId");

-- CreateIndex
CREATE INDEX "documents_type_dateCreation_idx" ON "documents"("type", "dateCreation");

-- CreateIndex
CREATE INDEX "actions_traitement_dossierId_idx" ON "actions_traitement"("dossierId");

-- CreateIndex
CREATE INDEX "actions_traitement_utilisateurId_idx" ON "actions_traitement"("utilisateurId");

-- CreateIndex
CREATE INDEX "actions_traitement_typeAction_idx" ON "actions_traitement"("typeAction");

-- CreateIndex
CREATE INDEX "actions_traitement_dateCreation_idx" ON "actions_traitement"("dateCreation");

-- CreateIndex
CREATE INDEX "notifications_utilisateurId_idx" ON "notifications"("utilisateurId");

-- CreateIndex
CREATE INDEX "notifications_dossierId_idx" ON "notifications"("dossierId");

-- CreateIndex
CREATE INDEX "notifications_estLue_idx" ON "notifications"("estLue");

-- CreateIndex
CREATE INDEX "notifications_dateCreation_idx" ON "notifications"("dateCreation");

-- CreateIndex
CREATE INDEX "notifications_urgence_dateCreation_idx" ON "notifications"("urgence", "dateCreation");

-- CreateIndex
CREATE UNIQUE INDEX "configurations_delai_coordinationId_typeDossier_key" ON "configurations_delai"("coordinationId", "typeDossier");

-- CreateIndex
CREATE UNIQUE INDEX "configurations_utilisateur_utilisateurId_key" ON "configurations_utilisateur"("utilisateurId");

-- CreateIndex
CREATE INDEX "rapports_performance_dateDebut_dateFin_idx" ON "rapports_performance"("dateDebut", "dateFin");

-- CreateIndex
CREATE INDEX "rapports_performance_periode_idx" ON "rapports_performance"("periode");

-- CreateIndex
CREATE INDEX "journal_audit_dateCreation_idx" ON "journal_audit"("dateCreation");

-- CreateIndex
CREATE INDEX "journal_audit_entite_entiteId_idx" ON "journal_audit"("entite", "entiteId");

-- CreateIndex
CREATE INDEX "journal_audit_utilisateurId_idx" ON "journal_audit"("utilisateurId");

-- CreateIndex
CREATE INDEX "journal_audit_action_idx" ON "journal_audit"("action");

-- CreateIndex
CREATE INDEX "sauvegardes_dateCreation_idx" ON "sauvegardes"("dateCreation");

-- CreateIndex
CREATE INDEX "sauvegardes_typeSauvegarde_idx" ON "sauvegardes"("typeSauvegarde");

-- AddForeignKey
ALTER TABLE "utilisateurs" ADD CONSTRAINT "utilisateurs_coordinationId_fkey" FOREIGN KEY ("coordinationId") REFERENCES "coordinations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_assigneAId_fkey" FOREIGN KEY ("assigneAId") REFERENCES "utilisateurs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_coordinationId_fkey" FOREIGN KEY ("coordinationId") REFERENCES "coordinations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_traiteParId_fkey" FOREIGN KEY ("traiteParId") REFERENCES "utilisateurs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_auteurId_fkey" FOREIGN KEY ("auteurId") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_dossierId_fkey" FOREIGN KEY ("dossierId") REFERENCES "dossiers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actions_traitement" ADD CONSTRAINT "actions_traitement_dossierId_fkey" FOREIGN KEY ("dossierId") REFERENCES "dossiers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actions_traitement" ADD CONSTRAINT "actions_traitement_utilisateurId_fkey" FOREIGN KEY ("utilisateurId") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_dossierId_fkey" FOREIGN KEY ("dossierId") REFERENCES "dossiers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_utilisateurId_fkey" FOREIGN KEY ("utilisateurId") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "configurations_delai" ADD CONSTRAINT "configurations_delai_coordinationId_fkey" FOREIGN KEY ("coordinationId") REFERENCES "coordinations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "configurations_utilisateur" ADD CONSTRAINT "configurations_utilisateur_utilisateurId_fkey" FOREIGN KEY ("utilisateurId") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_audit" ADD CONSTRAINT "journal_audit_utilisateurId_fkey" FOREIGN KEY ("utilisateurId") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

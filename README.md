This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.


generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model Utilisateur {
  id                              String                    @id @default(cuid())
  email                           String                    @unique
  motDePasse                      String
  nom                             String
  prenom                          String?
  telephone                       String?
  role                            RoleUtilisateur
  coordinationId                  String?
  estActif                        Boolean                   @default(true)
  derniereConnexion               DateTime?
  dateCreation                    DateTime                  @default(now())
  dateMiseAJour                   DateTime                  @updatedAt
  blocageJusquA                   DateTime?
  expirationTokenReinitialisation DateTime?
  tentativesConnexion             Int                       @default(0)
  tokenReinitialisation           String?
  actionsTraitement               ActionTraitement[]
  configurationsUtilisateur       ConfigurationUtilisateur?
  documentsProduits               Document[]
  dossiersAssignes                Dossier[]                 @relation("DossiersAssignes")
  dossiersTraites                 Dossier[]                 @relation("DossiersTraites")
  journauxAudit                   JournalAudit[]
  notifications                   Notification[]
  coordination                    Coordination?             @relation(fields: [coordinationId], references: [id])

  @@index([email])
  @@index([role])
  @@index([coordinationId])
  @@map("utilisateurs")
}

model Coordination {
  id                  String               @id @default(cuid())
  nom                 String               @unique
  description         String?
  responsable         String?
  dateCreation        DateTime             @default(now())
  dateMiseAJour       DateTime             @updatedAt
  couleur             String?
  ordreAffichage      Int?
  configurationsDelai ConfigurationDelai[]
  dossiers            Dossier[]
  utilisateurs        Utilisateur[]

  @@map("coordinations")
}

model Dossier {
  id                     String              @id @default(cuid())
  numero                 String              @unique
  objet                  String
  description            String?
  typeExpediteur         TypeExpediteur
  nomExpediteur          String
  contactExpediteur      String?
  statut                 StatutDossier       @default(ENREGISTRE)
  priorite               PrioriteDossier     @default(NORMAL)
  coordinationId         String
  assigneAId             String?
  traiteParId            String?
  dateDepot              DateTime            @default(now())
  dateEnregistrement     DateTime            @default(now())
  dateAttribution        DateTime?
  datePriseEnCharge      DateTime?
  dateSoumission         DateTime?
  dateValidation         DateTime?
  dateCloture            DateTime?
  recommandation         TypeRecommandation?
  decisionFinale         String?
  dateCreation           DateTime            @default(now())
  dateMiseAJour          DateTime            @updatedAt
  adresseExpediteur      String?
  commentairesValidation String?
  dateDerniereRelance    DateTime?
  delaiAttributionMax    Int?
  delaiTraitementMax     Int?
  delaiValidationMax     Int?
  estEnRetard            Boolean             @default(false)
  motifsRetard           String?
  motsCles               String[]
  nombreRelances         Int                 @default(0)
  actionsTraitement      ActionTraitement[]
  documents              Document[]
  assigneA               Utilisateur?        @relation("DossiersAssignes", fields: [assigneAId], references: [id])
  coordination           Coordination        @relation(fields: [coordinationId], references: [id])
  traitePar              Utilisateur?        @relation("DossiersTraites", fields: [traiteParId], references: [id])
  notifications          Notification[]

  @@index([numero])
  @@index([dateDepot])
  @@index([statut])
  @@index([assigneAId])
  @@index([coordinationId])
  @@index([statut, dateCreation])
  @@index([estEnRetard])
  @@index([priorite, statut])
  @@map("dossiers")
}

model Document {
  id                     String       @id @default(cuid())
  type                   TypeDocument
  titre                  String
  contenu                String?
  cheminFichier          String?
  dossierId              String
  auteurId               String
  estValide              Boolean      @default(false)
  validePar              String?
  dateValidation         DateTime?
  dateCreation           DateTime     @default(now())
  dateMiseAJour          DateTime     @updatedAt
  commentairesValidation String?
  documentParentId       String?
  estVersionCourante     Boolean      @default(true)
  formatFichier          String?
  tailleFichier          Int?
  version                Int          @default(1)
  auteur                 Utilisateur  @relation(fields: [auteurId], references: [id])
  dossier                Dossier      @relation(fields: [dossierId], references: [id])

  @@index([dossierId])
  @@index([auteurId])
  @@index([type, dateCreation])
  @@map("documents")
}

model ActionTraitement {
  id                     String               @id @default(cuid())
  typeAction             TypeActionTraitement
  description            String?
  dossierId              String
  utilisateurId          String
  dureeTraitement        Int?
  dateDebut              DateTime?
  dateFin                DateTime?
  dateCreation           DateTime             @default(now())
  details                Json?
  difficultesRencontrees String?
  efficaciteScore        Int?
  dossier                Dossier              @relation(fields: [dossierId], references: [id])
  utilisateur            Utilisateur          @relation(fields: [utilisateurId], references: [id])

  @@index([dossierId])
  @@index([utilisateurId])
  @@index([typeAction])
  @@index([dateCreation])
  @@map("actions_traitement")
}

model Notification {
  id            String           @id @default(cuid())
  type          TypeNotification
  titre         String
  message       String
  estLue        Boolean          @default(false)
  utilisateurId String
  dossierId     String?
  dateCreation  DateTime         @default(now())
  dateLecture   DateTime?
  donnees       Json?
  urgence       NiveauUrgence    @default(MOYEN)
  dossier       Dossier?         @relation(fields: [dossierId], references: [id])
  utilisateur   Utilisateur      @relation(fields: [utilisateurId], references: [id])

  @@index([utilisateurId])
  @@index([dossierId])
  @@index([estLue])
  @@index([dateCreation])
  @@index([urgence, dateCreation])
  @@map("notifications")
}

model ConfigurationDelai {
  id                  String       @id @default(cuid())
  coordinationId      String
  typeDossier         String?
  delaiAttributionMax Int
  delaiTraitementMax  Int
  delaiValidationMax  Int
  actif               Boolean      @default(true)
  dateCreation        DateTime     @default(now())
  dateMiseAJour       DateTime     @updatedAt
  coordination        Coordination @relation(fields: [coordinationId], references: [id])

  @@unique([coordinationId, typeDossier])
  @@map("configurations_delai")
}

model ConfigurationUtilisateur {
  id                 String      @id @default(cuid())
  utilisateurId      String      @unique
  langue             String      @default("fr")
  fuseauHoraire      String      @default("Africa/Lubumbashi")
  notificationsEmail Boolean     @default(true)
  notificationsPush  Boolean     @default(true)
  themeSombre        Boolean     @default(false)
  widgetsTableauBord Json?
  dateCreation       DateTime    @default(now())
  dateMiseAJour      DateTime    @updatedAt
  utilisateur        Utilisateur @relation(fields: [utilisateurId], references: [id])

  @@map("configurations_utilisateur")
}

model RapportPerformance {
  id                    String         @id @default(cuid())
  periode               PeriodeRapport
  dateDebut             DateTime
  dateFin               DateTime
  totalDossiersEntrants Int
  totalDossiersTraites  Int
  tauxTraitement        Float
  delaiMoyenTraitement  Float
  statsCoordination     Json
  statsUtilisateurs     Json
  dateGeneration        DateTime       @default(now())
  estAutomatique        Boolean        @default(true)
  generePar             String?
  statsTypesDossier     Json
  tauxRespectDelais     Float
  titre                 String
  totalDossiersEnRetard Int

  @@index([dateDebut, dateFin])
  @@index([periode])
  @@map("rapports_performance")
}

model JournalAudit {
  id               String      @id @default(cuid())
  action           String
  entite           String
  entiteId         String?
  utilisateurId    String
  adresseIP        String?
  agentUtilisateur String?
  dateCreation     DateTime    @default(now())
  messageErreur    String?
  reussi           Boolean     @default(true)
  utilisateur      Utilisateur @relation(fields: [utilisateurId], references: [id])

  @@index([dateCreation])
  @@index([entite, entiteId])
  @@index([utilisateurId])
  @@index([action])
  @@map("journal_audit")
}

model Sauvegarde {
  id             String         @id @default(cuid())
  cheminFichier  String
  taille         BigInt
  typeSauvegarde TypeSauvegarde
  reussi         Boolean        @default(true)
  messageErreur  String?
  dateCreation   DateTime       @default(now())
  dateDebut      DateTime?
  dateFin        DateTime?

  @@index([dateCreation])
  @@index([typeSauvegarde])
  @@map("sauvegardes")
}

enum RoleUtilisateur {
  SUPER_ADMIN
  DIRECTEUR_CABINET
  MINISTRE_FINANCES
  CONSEILLER
  CHARGE_ETUDES
  AGENT_RECEPTION
}

enum TypeExpediteur {
  CITOYEN
  ENTREPRISE
  ONG
  COMMERCANT
  AUTRE
  ADMINISTRATION
}

enum StatutDossier {
  ENREGISTRE
  ATTENTE_ATTRIBUTION
  ATTRIBUE
  EN_TRAITEMENT
  EN_VALIDATION
  VALIDE
  CLOTURE
  REJETE
  ARCHIVE
}

enum PrioriteDossier {
  URGENT
  ELEVEE
  NORMAL
  BASSE
}

enum TypeRecommandation {
  APPROBATION
  REJET
  MODIFICATION
  COMPLEMENTS_REQUIS
  INFORMATION_PURE
  TRANSFERT
}

enum TypeDocument {
  ACCUSE_RECEPTION
  NOTE_TECHNIQUE
  NOTE_INFORMATION
  PROPOSITION_ARRETE
  DECISION_FINALE
  AUTRE
  RAPPORT_ANALYSE
  COURRIER_SORTANT
}

enum TypeActionTraitement {
  CREATION_DOSSIER
  ATTRIBUTION
  PRISE_EN_CHARGE
  ANALYSE
  RECHERCHE
  REDACTION
  CONSULTATION
  SOUMISSION_VALIDATION
  VALIDATION
  REJET
  MODIFICATION
  CLOTURE
  RELANCE
  TRANSFERT
  ARCHIVAGE
}

enum TypeNotification {
  NOUVEAU_DOSSIER
  ATTRIBUTION
  RETARD_ATTRIBUTION
  RETARD_TRAITEMENT
  VALIDATION_REQUISE
  RAPPEL_ECHEANCE
  DOSSIER_CLOTURE
  URGENCE
  RELANCE_AUTOMATIQUE
  ALERTE_PERFORMANCE
  NOUVEAU_COMMENTAIRE
}

enum NiveauUrgence {
  BAS
  MOYEN
  ELEVE
  CRITIQUE
}

enum PeriodeRapport {
  QUOTIDIEN
  HEBDOMADAIRE
  MENSUEL
  TRIMESTRIEL
  ANNUEL
}

enum TypeSauvegarde {
  COMPLETE
  DIFFERENTIELLE
  JOURNALIERE
}




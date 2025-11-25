// src/types/courrier.ts
export interface Courrier {
  id: string;
  numero: string;
  type: "ENTRANT" | "SORTANT";
  objet: string;
  description?: string;
  typeExpediteur:
    | "CITOYEN"
    | "ENTREPRISE"
    | "ONG"
    | "COMMERCANT"
    | "AUTRE"
    | "ADMINISTRATION";
  nomExpediteur: string;
  contactExpediteur?: string;
  adresseExpediteur?: string;
  coordinationProposeeId?: string;
  enregistreParId: string;
  statut: "EN_ATTENTE" | "ENREGISTRE" | "TRAITE" | "ARCHIVE";
  priorite: "URGENT" | "NORMAL" | "FAIBLE";
  dateDepot: Date;
  dateReception: Date;
  dateCreation: Date;
  dateMiseAJour: Date;
  motsCles: string[];
  commentaires?: string;

  // Relations
  coordinationProposee?: Coordination;
  enregistrePar?: Utilisateur;
  documents?: DocumentCourrier[];
  dossierCree?: Dossier;
}

export interface DocumentCourrier {
  id: string;
  nomFichier: string;
  cheminFichier: string;
  typeDocument: "ORIGINAL" | "COPIE" | "ACCUSE_RECEPTION" | "ANNEXE";
  taille: number;
  courrierId: string;
  dateCreation: Date;
}

// src/types/dossier.ts
export interface Dossier {
  id: string;
  numero: string;
  objet: string;
  description?: string;
  typeExpediteur:
    | "CITOYEN"
    | "ENTREPRISE"
    | "ONG"
    | "COMMERCANT"
    | "AUTRE"
    | "ADMINISTRATION";
  nomExpediteur: string;
  contactExpediteur?: string;
  statut:
    | "ATTENTE_ATTRIBUTION"
    | "ATTRIBUE"
    | "EN_TRAITEMENT"
    | "EN_VALIDATION"
    | "VALIDE"
    | "CLOTURE"
    | "REJETE"
    | "ARCHIVE";
  priorite: "URGENT" | "ELEVEE" | "NORMAL" | "BASSE";
  coordinationId: string;
  assigneAId?: string;
  traiteParId?: string;
  dateDepot: Date;
  dateEnregistrement: Date;
  dateAttribution?: Date;
  datePriseEnCharge?: Date;
  dateSoumission?: Date;
  dateValidation?: Date;
  dateCloture?: Date;
  recommandation?:
    | "APPROBATION"
    | "REJET"
    | "MODIFICATION"
    | "COMPLEMENTS_REQUIS"
    | "INFORMATION_PURE"
    | "TRANSFERT";
  decisionFinale?: string;
  dateCreation: Date;
  dateMiseAJour: Date;
  adresseExpediteur?: string;
  commentairesValidation?: string;
  dateDerniereRelance?: Date;
  delaiAttributionMax?: number;
  delaiTraitementMax?: number;
  delaiValidationMax?: number;
  estEnRetard: boolean;
  motifsRetard?: string;
  motsCles: string[];
  nombreRelances: number;

  // Gestion de l'archivage
  statutArchivage?:
    | "ARCHIVE"
    | "DESTRUCTIBLE"
    | "CONSERVE"
    | "HISTORIQUE"
    | "RESTAURE";
  dateArchivage?: Date;
  motifArchivage?: string;
  dureeConservation?: number;
  dateDestructionPrevue?: Date;
  archiveParId?: string;
  estArchive: boolean;

  // NOUVELLE RELATION
  courrierOrigineId?: string;

  // Relations
  courrierOrigine?: Courrier;
  assigneA?: Utilisateur;
  coordination?: Coordination;
  traitePar?: Utilisateur;
  archivePar?: Utilisateur;
  documents?: Document[];
  actionsTraitement?: ActionTraitement[];
}

// src/types/utilisateur.ts
export interface Utilisateur {
  id: string;
  email: string;
  nom: string;
  prenom?: string;
  telephone?: string;
  role:
    | "SUPER_ADMIN"
    | "DIRECTEUR_CABINET"
    | "MINISTRE_FINANCES"
    | "CONSEILLER"
    | "CHARGE_ETUDES"
    | "AGENT_RECEPTION";
  coordinationId?: string;
  estActif: boolean;
  derniereConnexion?: Date;
  dateCreation: Date;
  dateMiseAJour: Date;

  // Relations
  coordination?: Coordination;
  coordinationsResponsable?: Coordination[];
  dossiersAssignes?: Dossier[];
  dossiersTraites?: Dossier[];
  dossiersArchives?: Dossier[];
  courriersEnregistres?: Courrier[];
}

// src/types/coordination.ts
export interface Coordination {
  id: string;
  nom: string;
  description?: string;
  responsableId?: string;
  email?: string;
  telephone?: string;
  couleur?: string;
  ordreAffichage?: number;
  dateCreation: Date;
  dateMiseAJour: Date;

  // Relations
  responsable?: Utilisateur;
  utilisateurs?: Utilisateur[];
  dossiers?: Dossier[];
  courriersProposes?: Courrier[];
  configurationsDelai?: ConfigurationDelai[];
}

// Types supplémentaires existants
export interface ActionTraitement {
  id: string;
  typeAction:
    | "CREATION_DOSSIER"
    | "ATTRIBUTION"
    | "PRISE_EN_CHARGE"
    | "ANALYSE"
    | "RECHERCHE"
    | "REDACTION"
    | "CONSULTATION"
    | "SOUMISSION_VALIDATION"
    | "VALIDATION"
    | "REJET"
    | "MODIFICATION"
    | "CLOTURE"
    | "RELANCE"
    | "TRANSFERT"
    | "ARCHIVAGE"
    | "UPLOAD_DOCUMENT";
  description?: string;
  dossierId?: string;
  courrierId?: string;
  utilisateurId: string;
  dureeTraitement?: number;
  dateDebut?: Date;
  dateFin?: Date;
  dateCreation: Date;
  details?: unknown;
  difficultesRencontrees?: string;
  efficaciteScore?: number;
}

export interface ConfigurationDelai {
  id: string;
  coordinationId: string;
  typeDossier?: string;
  delaiAttributionMax: number;
  delaiTraitementMax: number;
  delaiValidationMax: number;
  actif: boolean;
  dateCreation: Date;
  dateMiseAJour: Date;
}

export interface Document {
  id: string;
  type:
    | "ACCUSE_RECEPTION"
    | "NOTE_TECHNIQUE"
    | "NOTE_INFORMATION"
    | "PROPOSITION_ARRETE"
    | "DECISION_FINALE"
    | "AUTRE"
    | "RAPPORT_ANALYSE"
    | "COURRIER_SORTANT";
  titre: string;
  contenu?: string;
  cheminFichier?: string;
  dossierId: string;
  auteurId: string;
  estValide: boolean;
  validePar?: string;
  dateValidation?: Date;
  dateCreation: Date;
  dateMiseAJour: Date;
  commentairesValidation?: string;
  documentParentId?: string;
  estVersionCourante: boolean;
  formatFichier?: string;
  tailleFichier?: number;
  version: number;
}
// =======================
// TYPES DE RÉPONSES API 
// =======================

export interface ApiResponseCourriers {
  success: boolean;
  data: {
    courriers: Courrier[];
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

export interface ApiResponseCoordinations {
  success: boolean;
  data: {
    coordinations: Coordination[];
  };
}

export interface ApiResponseExport {
  success: boolean;
  data: {
    url: string;
  };
}

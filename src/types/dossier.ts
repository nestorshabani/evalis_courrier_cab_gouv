// src/types/dossier.ts

import {
  StatutDossier,
  PrioriteDossier,
  TypeExpediteur,
  TypeRecommandation,
  StatutArchivage,
} from "@prisma/client";

export interface Dossier {
  id: string;
  numero: string;
  objet: string;
  description?: string;
  typeExpediteur: TypeExpediteur;
  nomExpediteur: string;
  contactExpediteur?: string;
  adresseExpediteur?: string;
  statut: StatutDossier;
  priorite: PrioriteDossier;
  coordinationId: string;
  assigneAId?: string;
  traiteParId?: string;
  dateDepot: string;
  dateEnregistrement: string;
  dateAttribution?: string;
  datePriseEnCharge?: string;
  dateSoumission?: string;
  dateValidation?: string;
  dateCloture?: string;
  recommandation?: TypeRecommandation;
  decisionFinale?: string;
  dateCreation: string;
  dateMiseAJour: string;
  commentairesValidation?: string;
  dateDerniereRelance?: string;
  delaiAttributionMax?: number;
  delaiTraitementMax?: number;
  delaiValidationMax?: number;
  estEnRetard: boolean;
  motifsRetard?: string;
  motsCles: string[];
  nombreRelances: number;

  statutArchivage?: StatutArchivage;
  dateArchivage?: string;
  motifArchivage?: string;
  dureeConservation?: number;
  dateDestructionPrevue?: string;
  archiveParId?: string;
  estArchive: boolean;

  courrierOrigineId?: string;

  courrierOrigine?: Courrier;
  assigneA?: {
    id: string;
    nom: string;
    prenom?: string;
    email?: string;
  };
  coordination?: Coordination;
  traitePar?: {
    id: string;
    nom: string;
    prenom?: string;
    email?: string;
  };
  archivePar?: {
    id: string;
    nom: string;
    prenom?: string;
  };
  documents?: Document[];
  actionsTraitement?: ActionTraitement[];
}

export interface DossierApiResponse {
  id: string;
  numero: string;
  objet: string;
  description?: string;
  typeExpediteur: TypeExpediteur;
  nomExpediteur: string;
  contactExpediteur?: string;
  adresseExpediteur?: string;
  statut: StatutDossier;
  priorite: PrioriteDossier;
  coordinationId: string;
  assigneAId?: string;
  traiteParId?: string;
  dateDepot: string;
  dateEnregistrement: string;
  dateAttribution?: string;
  datePriseEnCharge?: string;
  dateSoumission?: string;
  dateValidation?: string;
  dateCloture?: string;
  recommandation?: TypeRecommandation;
  decisionFinale?: string;
  dateCreation: string;
  dateMiseAJour: string;
  commentairesValidation?: string;
  dateDerniereRelance?: string;
  delaiAttributionMax?: number;
  delaiTraitementMax?: number;
  delaiValidationMax?: number;
  estEnRetard: boolean;
  motifsRetard?: string;
  motsCles: string[];
  nombreRelances: number;

  statutArchivage?: StatutArchivage;
  dateArchivage?: string;
  motifArchivage?: string;
  dureeConservation?: number;
  dateDestructionPrevue?: string;
  archiveParId?: string;
  estArchive: boolean;

  courrierOrigineId?: string;

  courrierOrigine?: {
    id: string;
    numero: string;
    objet: string;
    typeExpediteur: TypeExpediteur;
  };
  assigneA?: {
    id: string;
    nom: string;
    prenom?: string;
    email?: string;
  };
  coordination: {
    id: string;
    nom: string;
    description?: string;
    couleur?: string;
  };
  traitePar?: {
    id: string;
    nom: string;
    prenom?: string;
    email?: string;
  };
  archivePar?: {
    id: string;
    nom: string;
    prenom?: string;
  };
  documents?: DocumentApiResponse[];
  actionsTraitement?: ActionTraitementApiResponse[];
}

export interface DocumentApiResponse {
  id: string;
  type: string;
  titre: string;
  contenu?: string;
  cheminFichier?: string;
  auteurId: string;
  estValide: boolean;
  validePar?: string;
  dateValidation?: string;
  dateCreation: string;
  dateMiseAJour: string;
  version: number;
  estVersionCourante: boolean;
}

export interface ActionTraitementApiResponse {
  id: string;
  typeAction: string;
  description?: string;
  utilisateurId: string;
  dureeTraitement?: number;
  dateDebut?: string;
  dateFin?: string;
  dateCreation: string;
  details?: unknown;
}

export interface CreateDossierData {
  objet: string;
  description?: string;
  typeExpediteur: TypeExpediteur;
  nomExpediteur: string;
  contactExpediteur?: string;
  adresseExpediteur?: string;
  priorite: PrioriteDossier;
  coordinationId: string;
  assigneAId?: string;
  courrierOrigineId?: string;
  delaiTraitementMax?: number;
  motsCles?: string[];
}

export interface UpdateDossierData {
  objet?: string;
  description?: string;
  priorite?: PrioriteDossier;
  coordinationId?: string;
  assigneAId?: string;
  recommandation?: TypeRecommandation;
  decisionFinale?: string;
  commentairesValidation?: string;
  motifsRetard?: string;
  motsCles?: string[];
}

export interface DossierFilters {
  statut?: StatutDossier;
  priorite?: PrioriteDossier;
  coordinationId?: string;
  assigneAId?: string;
  traiteParId?: string;
  dateDebut?: string;
  dateFin?: string;
  estEnRetard?: boolean;
  recommandation?: TypeRecommandation;
  motsCles?: string[];
}

export interface DossiersPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface DossiersApiResponse {
  success: boolean;
  data: {
    dossiers: DossierApiResponse[];
    pagination: DossiersPagination;
  };
}

export interface Courrier {
  id: string;
  numero: string;
  objet: string;
  typeExpediteur: TypeExpediteur;
}

export interface Coordination {
  id: string;
  nom: string;
  description?: string;
  couleur?: string;
}

export interface Document {
  id: string;
  type: string;
  titre: string;
  contenu?: string;
  cheminFichier?: string;
  auteurId: string;
  estValide: boolean;
  validePar?: string;
  dateValidation?: string;
  dateCreation: string;
  dateMiseAJour: string;
  version: number;
  estVersionCourante: boolean;
}

export interface ActionTraitement {
  id: string;
  typeAction: string;
  description?: string;
  utilisateurId: string;
  dureeTraitement?: number;
  dateDebut?: string;
  dateFin?: string;
  dateCreation: string;
  details?: unknown;
}

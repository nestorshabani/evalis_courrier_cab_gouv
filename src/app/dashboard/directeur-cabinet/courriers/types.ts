import {
  StatutCourrier,
  TypeExpediteur,
  PrioriteCourrier,
} from "@prisma/client";

// Types de base communs
export interface Coordination {
  id: string;
  nom: string;
  couleur?: string;
}

export interface Utilisateur {
  nom: string;
  prenom: string | null;
}


export interface CourrierBase {
  id: string;
  numero: string;
  objet: string;
  statut: StatutCourrier;
  dateCreation: string; 
  typeExpediteur: TypeExpediteur;
  priorite: PrioriteCourrier;
  description?: string;
  contactExpediteur?: string;
  adresseExpediteur?: string;
  motsCles: string[];
  commentaires?: string;
}

export interface CourrierEntrant extends CourrierBase {
  type: "ENTRANT";
  nomExpediteur: string;
  dateReception: string; // ← string pour compatibilité
  coordinationProposee?: Coordination;
  enregistrePar: Utilisateur;
  enregistreParId: string;
  coordinationProposeeId?: string;
}

export interface CourrierSortant extends CourrierBase {
  type: "SORTANT";
  nomDestinataire: string;
  contactDestinataire?: string;
  dateEnvoi?: string;
  coordination?: Coordination;
  auteur: Utilisateur;
  coordinationId?: string;
}

export type Courrier = CourrierEntrant | CourrierSortant;

// Types pour les filtres
export interface FiltresCourriersType {
  statut: StatutCourrier | "TOUS";
  typeExpediteur: TypeExpediteur | "TOUS";
  coordination: string;
  dateDebut?: string;
  dateFin?: string;
  recherche: string;
}

// Types pour formulaires
export interface NouveauCourrierSortant {
  objet: string;
  description: string;
  typeExpediteur: TypeExpediteur;
  nomDestinataire: string;
  contactDestinataire?: string;
  adresseDestinataire?: string;
  coordinationId?: string;
  priorite: PrioriteCourrier;
}

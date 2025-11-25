export interface EvenementCalendrier {
  id: string;
  titre: string;
  description: string;
  type:
    | "REUNION"
    | "ECHEANCE"
    | "AUDIT"
    | "RAPPORT"
    | "FORMATION"
    | "VISITE"
    | "AUTRE";
  dateDebut: string;
  dateFin?: string;
  priorite: "HAUTE" | "MOYENNE" | "BASSE";
  coordination?: {
    nom: string;
    couleur?: string;
  };
  assigneA?: {
    nom: string;
    prenom: string;
  };
  lieu?: string;
  dossier?: {
    id: string;
    numero: string;
    objet: string;
  };
  coordinationId?: string;
}

// ✅ TYPE POUR LA CRÉATION (ID OPTIONNEL)
export interface EvenementCalendrierCreate
  extends Omit<EvenementCalendrier, "id"> {
  id?: string;
}

export interface Coordination {
  id: string;
  nom: string;
}

// ✅ PROPS POUR LE FORMULAIRE
export interface FormulaireEvenementProps {
  evenement?: EvenementCalendrier | EvenementCalendrierCreate;
  onSave: (evenement: EvenementCalendrier | EvenementCalendrierCreate) => void;
  onCancel: () => void;
  mode: "create" | "edit";
  coordinations: Coordination[];
}

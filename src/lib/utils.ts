// Utilitaires et fonctions helper pour le Cabinet du Gouverneur

import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
// import { RoleUtilisateur } from "@prisma/client";

/**
 * Combine les classes Tailwind de manière optimisée
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Formate une date pour l'affichage institutionnel
 */
export function formatDate(
  date: string | Date,
  options: Intl.DateTimeFormatOptions = {}
): string {
  const defaultOptions: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "long",
    year: "numeric",
    ...options,
  };

  return new Date(date).toLocaleDateString("fr-FR", defaultOptions);
}

export function formatDateTime(date: string | Date): string {
  return new Date(date).toLocaleString("fr-FR", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Formate une date relative (il y a...)
 */
export function formatRelativeTime(date: string | Date): string {
  const now = new Date();
  const target = new Date(date);
  const diffInMs = now.getTime() - target.getTime();
  const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
  const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

  if (diffInMinutes < 1) return "À l'instant";
  if (diffInMinutes < 60) return `Il y a ${diffInMinutes} min`;
  if (diffInHours < 24) return `Il y a ${diffInHours} h`;
  if (diffInDays === 1) return "Hier";
  if (diffInDays < 7) return `Il y a ${diffInDays} j`;
  if (diffInDays < 30) return `Il y a ${Math.floor(diffInDays / 7)} sem`;

  return formatDate(date);
}

/**
 * Génère une couleur basée sur une chaîne (pour avatars, badges)
 */
export function stringToColor(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }

  const hue = hash % 360;
  return `hsl(${hue}, 70%, 45%)`;
}

/**
 * Tronque un texte avec ellipse
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + "...";
}

/**
 * Formatte les nombres (1000 -> 1K)
 */
export function formatNumber(num: number): string {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + "M";
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + "K";
  }
  return num.toString();
}

/**
 * Génère un token sécurisé pour la réinitialisation de mot de passe
 */
export function generateSecureToken(length: number = 32): string {
  const charset =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let token = "";

  // Utilisation de crypto.getRandomValues pour plus de sécurité
  const randomValues = new Uint8Array(length);
  crypto.getRandomValues(randomValues);

  for (let i = 0; i < length; i++) {
    token += charset[randomValues[i] % charset.length];
  }

  return token;
}

/**
 * Valide un email institutionnel (version plus flexible)
 */
export function isValidInstitutionalEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) return false;

  // Domaines institutionnels acceptés
  const institutionalDomains = [
    "gouv.cd",
    "gouvernement.cd",
    "maniema.cd",
    "province.cd",
    "gouvernorat.cd",
  ];

  const domain = email.split("@")[1].toLowerCase();

  // Accepter aussi les sous-domaines
  return institutionalDomains.some(
    (institutional) =>
      domain === institutional || domain.endsWith(`.${institutional}`)
  );
}

export function formatUserRole(role: string): string {
  const roleLabels: Record<string, string> = {
    SUPER_ADMIN: "Super Administrateur",
    DIRECTEUR_CABINET: "Directeur de Cabinet",
    MINISTRE_FINANCES: "Ministre des Finances",
    CONSEILLER: "Conseiller",
    CHARGE_ETUDES: "Chargé d'Études",
    AGENT_RECEPTION: "Agent de Réception",
  };

  return roleLabels[role] || role.replace(/_/g, " ").toLowerCase();
}

export function formatStatutDossier(statut: string): {
  label: string;
  color: string;
} {
  const statuts: Record<string, { label: string; color: string }> = {
    ENREGISTRE: { label: "Enregistré", color: "bg-gray-100 text-gray-800" },
    ATTENTE_ATTRIBUTION: {
      label: "En attente",
      color: "bg-yellow-100 text-yellow-800",
    },
    ATTRIBUE: { label: "Attribué", color: "bg-blue-100 text-blue-800" },
    EN_TRAITEMENT: {
      label: "En traitement",
      color: "bg-purple-100 text-purple-800",
    },
    EN_VALIDATION: {
      label: "En validation",
      color: "bg-orange-100 text-orange-800",
    },
    VALIDE: { label: "Validé", color: "bg-green-100 text-green-800" },
    CLOTURE: { label: "Clôturé", color: "bg-green-100 text-green-800" },
    REJETE: { label: "Rejeté", color: "bg-red-100 text-red-800" },
    ARCHIVE: { label: "Archivé", color: "bg-gray-100 text-gray-800" },
  };

  return (
    statuts[statut] || { label: statut, color: "bg-gray-100 text-gray-800" }
  );
}

export function calculateDossierProgress(statut: string): number {
  const progressMap: Record<string, number> = {
    ENREGISTRE: 10,
    ATTENTE_ATTRIBUTION: 25,
    ATTRIBUE: 40,
    EN_TRAITEMENT: 60,
    EN_VALIDATION: 80,
    VALIDE: 95,
    CLOTURE: 100,
    REJETE: 100,
    ARCHIVE: 100,
  };

  return progressMap[statut] || 0;
}

export function calculateProcessingTime(
  startDate: Date,
  endDate?: Date
): string {
  const start = new Date(startDate);
  const end = endDate ? new Date(endDate) : new Date();

  const diffInMs = end.getTime() - start.getTime();
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));
  const diffInHours = Math.floor(
    (diffInMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
  );

  if (diffInDays > 0) {
    return `${diffInDays}j ${diffInHours}h`;
  }
  return `${diffInHours}h`;
}

export function formatPriority(
  priority: "URGENT" | "ELEVEE" | "NORMAL" | "BASSE"
): {
  label: string;
  color: string;
} {
  const priorities = {
    URGENT: {
      label: "Urgent",
      color: "bg-red-100 text-red-800 border-red-200",
    },
    ELEVEE: {
      label: "Élevée",
      color: "bg-orange-100 text-orange-800 border-orange-200",
    },
    NORMAL: {
      label: "Normal",
      color: "bg-blue-100 text-blue-800 border-blue-200",
    },
    BASSE: {
      label: "Basse",
      color: "bg-gray-100 text-gray-800 border-gray-200",
    },
  } as const;

  return priorities[priority];
}

export function getInitials(nom: string, prenom?: string | null): string {
  if (prenom) {
    return `${prenom.charAt(0)}${nom.charAt(0)}`.toUpperCase();
  }
  return nom.substring(0, 2).toUpperCase();
}

export function formatPhoneNumber(phone: string): string {
  // Supprime tous les caractères non numériques
  const cleaned = phone.replace(/\D/g, "");

  // Format international pour la RDC
  if (cleaned.startsWith("243")) {
    return `+${cleaned}`;
  }

  // Format local
  if (cleaned.length === 9) {
    return `+243 ${cleaned}`;
  }

  return phone;
}

/**
 * Vérifie si un fichier est une image
 */
export function isImageFile(filename: string): boolean {
  const imageExtensions = [".jpg", ".jpeg", ".png", ".gif", ".bmp", ".webp"];
  return imageExtensions.some((ext) => filename.toLowerCase().endsWith(ext));
}

/**
 * Formate la taille d'un fichier
 */
export function formatFileSize(bytes: number): string {
  const sizes = ["Bytes", "KB", "MB", "GB"];
  if (bytes === 0) return "0 Bytes";

  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return Math.round((bytes / Math.pow(1024, i)) * 100) / 100 + " " + sizes[i];
}

/**
 * Débounce function pour les recherches
 */
export function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;

  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

/**
 * Génère un ID lisible avec année pour les dossiers
 */
export function generateReadableId(prefix: string = "GOV"): string {
  const now = new Date();
  const year = now.getFullYear();
  const timestamp = now.getTime().toString(36);
  const random = Math.random().toString(36).substring(2, 6);

  return `${prefix}-${year}-${timestamp}-${random}`.toUpperCase();
}

/**
 * Capitalise la première lettre d'une phrase
 */
export function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

/**
 * Vérifie si la date est aujourd'hui
 */
export function isToday(date: Date): boolean {
  const today = new Date();
  return date.toDateString() === today.toDateString();
}

/**
 * Vérifie si la date est dans la dernière semaine
 */
export function isLastWeek(date: Date): boolean {
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
  return date >= oneWeekAgo;
}

/**
 * Obtient la couleur de progression basée sur le pourcentage
 */
export function getProgressColor(progress: number): string {
  if (progress < 30) return "bg-red-500";
  if (progress < 70) return "bg-yellow-500";
  return "bg-green-500";
}

/**
 * Valide un numéro de téléphone RDC
 */
export function isValidRDCPhone(phone: string): boolean {
  const phoneRegex = /^(?:\+243|243|0)?[89][0-9]{8}$/;
  const cleaned = phone.replace(/\D/g, "");
  return phoneRegex.test(cleaned);
}

/**
 * Formate une durée en minutes en heures:minutes
 */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  if (hours === 0) return `${mins}min`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h${mins.toString().padStart(2, "0")}`;
}

/**
 * Calcule l'âge à partir de la date de naissance
 */
export function calculateAge(birthDate: Date): number {
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();

  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getDate() < birthDate.getDate())
  ) {
    age--;
  }

  return age;
}

/**
 * Génère une couleur aléatoire pour les badges
 */
export function generateRandomColor(): string {
  const colors = [
    "bg-red-500",
    "bg-blue-500",
    "bg-green-500",
    "bg-yellow-500",
    "bg-purple-500",
    "bg-pink-500",
    "bg-indigo-500",
    "bg-teal-500",
    "bg-orange-500",
    "bg-cyan-500",
  ];
  return colors[Math.floor(Math.random() * colors.length)];
}

/**
 * Convertit un fichier en base64 (pour upload)
 */
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
}

/**
 * Copie du texte dans le presse-papier
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
  } catch (err) {
    // Fallback pour les anciens navigateurs
    const textArea = document.createElement("textarea");
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand("copy");
      return true;
    } catch {
      return false;
    } finally {
      document.body.removeChild(textArea);
    }
  }
}

/**
 * Obtient les jours ouvrés entre deux dates
 */
export function getBusinessDays(startDate: Date, endDate: Date): number {
  let count = 0;
  const current = new Date(startDate);

  while (current <= endDate) {
    const dayOfWeek = current.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      // Exclure samedi et dimanche
      count++;
    }
    current.setDate(current.getDate() + 1);
  }

  return count;
}

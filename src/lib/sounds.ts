// src/lib/sounds.ts
export const playSuccessSound = () => {
  if (typeof window !== "undefined") {
    // Son doux et professionnel pour les succès
    const audio = new Audio("/sounds/success.mp3");
    audio.volume = 0.2;
    audio.play().catch(() => {
      // Fallback silencieux pour les environnements sans audio
    });
  }
};

export const playErrorSound = () => {
  if (typeof window !== "undefined") {
    // Son d'alerte discret pour les erreurs
    const audio = new Audio("/sounds/error.mp3");
    audio.volume = 0.2;
    audio.play().catch(() => {
      // Fallback silencieux
    });
  }
};

export const playWarningSound = () => {
  if (typeof window !== "undefined") {
    // Son d'avertissement professionnel
    const audio = new Audio("/sounds/warning.mp3");
    audio.volume = 0.2;
    audio.play().catch(() => {
      // Fallback silencieux
    });
  }
};

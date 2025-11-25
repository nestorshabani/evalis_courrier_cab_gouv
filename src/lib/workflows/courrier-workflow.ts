// src/lib/workflows/courrier-workflow.ts
export class CourrierWorkflow {
  static async envoyerCourrier(courrierId: string) {
    const validation = await this.validerCourrierAvantEnvoi(courrierId);
    if (!validation.valide) {
      throw new Error(validation.raison);
    }

    await this.mettreAJourStatut(courrierId, "ENVOYE");

    await this.journaliserAction(
      courrierId,
      "ENVOI",
      "Courrier envoyé avec succès"
    );

    await this.notifierEnvoi(courrierId);

    return { success: true, message: "Courrier envoyé avec succès" };
  }

  private static async validerCourrierAvantEnvoi(courrierId: string) {
    const courrier = await this.getCourrier(courrierId);

    if (!courrier.objet) {
      return { valide: false, raison: "L'objet du courrier est obligatoire" };
    }

    if (!courrier.destinataire) {
      return { valide: false, raison: "Le destinataire est obligatoire" };
    }

    if (courrier.statut !== "BROUILLON" && courrier.statut !== "EN_ATTENTE") {
      return {
        valide: false,
        raison: "Le courrier ne peut être envoyé dans son état actuel",
      };
    }

    return { valide: true };
  }

  private static async mettreAJourStatut(
    courrierId: string,
    nouveauStatut: string
  ) {
    console.log(`Mise à jour statut: ${courrierId} -> ${nouveauStatut}`);
  }

  private static async journaliserAction(
    courrierId: string,
    typeAction: string,
    description: string
  ) {
    console.log(
      `Journal: ${typeAction} - ${description} - Courrier: ${courrierId}`
    );
  }

  private static async notifierEnvoi(_courrierId: string) {
    console.log("Notification: Courrier envoyé");
  }

  private static async getCourrier(_courrierId: string) {
    return { objet: "Test", destinataire: "Test", statut: "BROUILLON" };
  }
}

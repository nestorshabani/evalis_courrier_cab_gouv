// scripts/create-first-admin.ts
//npx tsx scripts/create-first-admin.ts
import { PrismaClient, RoleUtilisateur } from "@prisma/client";
import bcrypt from "bcryptjs";
import inquirer from "inquirer";

const prisma = new PrismaClient();

interface AdminAnswers {
  nom: string;
  prenom: string;
  email: string;
  telephone?: string;
  motDePasse: string;
  confirmationMotDePasse: string;
  confirmation: boolean;
}

async function createFirstAdmin() {
  console.log("🎯 CRÉATION DU PREMIER SUPER ADMINISTRATEUR (GOUVERNEUR)");
  console.log("=======================================================\n");

  try {
    const existingAdmin = await prisma.utilisateur.findFirst({
      where: { role: RoleUtilisateur.SUPER_ADMIN },
    });

    if (existingAdmin) {
      console.log("❌ ERREUR : Un Super Administrateur existe déjà !");
      console.log(`📧 Email existant : ${existingAdmin.email}`);
      return;
    }

    console.log("✅ Aucun Super Admin trouvé. Procédons à la création...\n");

    // QUESTIONS SIMPLIFIÉES - SANS ERREUR TYPE
    const questions = [
      {
        type: "input" as const,
        name: "nom" as const,
        message: "👤 Nom de famille :",
      },
      {
        type: "input" as const,
        name: "prenom" as const,
        message: "👤 Prénom :",
      },
      {
        type: "input" as const,
        name: "email" as const,
        message: "📧 Adresse email officielle :",
      },
      {
        type: "input" as const,
        name: "telephone" as const,
        message: "📞 Téléphone (optionnel) :",
      },
      {
        type: "password" as const,
        name: "motDePasse" as const,
        message: "🔑 Mot de passe :",
        mask: "*",
      },
      {
        type: "password" as const,
        name: "confirmationMotDePasse" as const,
        message: "✅ Confirmer le mot de passe :",
        mask: "*",
      },
      {
        type: "confirm" as const,
        name: "confirmation" as const,
        message: "Créer le compte SUPER ADMIN ?",
        default: false,
      },
    ];

    const answers = await inquirer.prompt<AdminAnswers>(questions);

    // VALIDATION MANUELLE
    if (answers.nom.length < 2) {
      console.log("❌ Le nom doit contenir au moins 2 caractères");
      return;
    }
    if (answers.prenom.length < 2) {
      console.log("❌ Le prénom doit contenir au moins 2 caractères");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(answers.email)) {
      console.log("❌ Adresse email invalide");
      return;
    }
    if (answers.motDePasse.length < 8) {
      console.log("❌ Le mot de passe doit contenir au moins 8 caractères");
      return;
    }
    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(answers.motDePasse)) {
      console.log(
        "❌ Le mot de passe doit contenir majuscule, minuscule et chiffre"
      );
      return;
    }
    if (answers.motDePasse !== answers.confirmationMotDePasse) {
      console.log("❌ Les mots de passe ne correspondent pas");
      return;
    }
    if (!answers.confirmation) {
      console.log("❌ Création annulée.");
      return;
    }

    console.log("\n⏳ Création du compte SUPER ADMIN...");

    const hashedPassword = await bcrypt.hash(answers.motDePasse, 12);

    const admin = await prisma.utilisateur.create({
      data: {
        email: answers.email.toLowerCase().trim(),
        motDePasse: hashedPassword,
        nom: answers.nom.trim(),
        prenom: answers.prenom.trim(),
        telephone: answers.telephone?.trim() || null,
        role: RoleUtilisateur.SUPER_ADMIN,
        estActif: true,
      },
    });

    console.log("\n🎉 COMPTE SUPER ADMIN CRÉÉ AVEC SUCCÈS !");
    console.log("=======================================");
    console.log(`👤 Nom complet : ${admin.prenom} ${admin.nom}`);
    console.log(`📧 Email : ${admin.email}`);
    console.log(`👑 Rôle : Super Administrateur (Gouverneur)`);
    console.log(`🆔 ID : ${admin.id}`);

    console.log("\n⚠️  INFORMATIONS DE SÉCURITÉ CRITIQUES :");
    console.log("   • Ces identifiants donnent un accès TOTAL au système");
  } catch (error: unknown) {
    console.error("\n❌ ERREUR :");

    if (error instanceof Error && "code" in error) {
      const err = error as { code?: string };
      if (err.code === "P2002") {
        console.log("   • Cette adresse email est déjà utilisée");
      } else {
        console.log("   • Erreur :", error.message);
      }
    } else {
      console.log("   • Erreur inconnue");
    }
  } finally {
    await prisma.$disconnect();
  }
}

createFirstAdmin().catch(console.error);

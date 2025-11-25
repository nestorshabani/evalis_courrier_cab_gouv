// src/lib/auth-server.ts
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { PrismaClient, RoleUtilisateur } from "@prisma/client";

const prisma = new PrismaClient();
const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET ||
    "votre-cle-secrete-super-longue-pour-la-securite-absolue-du-systeme-gouvernorat-2024"
);

export interface User {
  id: string;
  email: string;
  nom: string;
  prenom?: string | null;
  telephone?: string | null;
  role: RoleUtilisateur;
  coordinationId?: string | null;
  estActif: boolean;
  derniereConnexion?: Date | null;
}

interface TokenPayload extends Record<string, unknown> {
  userId: string;
  email: string;
  nom: string;
  prenom?: string | null;
  role: RoleUtilisateur;
  coordinationId?: string | null;
  iss: string;
  aud: string;
  exp?: number;
  iat?: number;
}

export class AuthServerService {
  static async verifyToken(token: string): Promise<User | null> {
    try {
      const { payload } = await jwtVerify(token, JWT_SECRET);
      const potentialPayload = payload as unknown;

      if (
        typeof potentialPayload === "object" &&
        potentialPayload !== null &&
        "userId" in potentialPayload &&
        "email" in potentialPayload &&
        "nom" in potentialPayload &&
        "role" in potentialPayload
      ) {
        const tokenPayload = potentialPayload as TokenPayload;

        if (
          tokenPayload.iss !== "cabinet-gouverneur" ||
          tokenPayload.aud !== "application-cabinet"
        ) {
          return null;
        }

        const userFromDb = await prisma.utilisateur.findUnique({
          where: { id: tokenPayload.userId },
          select: {
            id: true,
            email: true,
            nom: true,
            prenom: true,
            telephone: true,
            role: true,
            coordinationId: true,
            estActif: true,
            derniereConnexion: true,
          },
        });

        if (!userFromDb || !userFromDb.estActif) {
          return null;
        }

        return userFromDb;
      }

      return null;
    } catch (error) {
      console.error("Erreur vérification token:", error);
      return null;
    }
  }

  static async getCurrentUser(): Promise<User | null> {
    try {
      const cookieStore = await cookies();
      const token = cookieStore.get("auth-token")?.value;

      if (!token) {
        return null;
      }

      return await this.verifyToken(token);
    } catch (error) {
      console.error("AuthServerService - Erreur vérification token:", error);
      return null;
    }
  }

  // ✅ FONCTION CORRIGÉE : Récupération utilisateur depuis header Authorization
  static async getCurrentUserFromHeader(
    request: Request
  ): Promise<User | null> {
    try {
      const authHeader = request.headers.get("authorization");

      if (!authHeader?.startsWith("Bearer ")) {
        return null;
      }

      const token = authHeader.substring(7);
      return await this.verifyToken(token); // ✅ Utilise la fonction centralisée
    } catch (error) {
      console.error(
        "AuthServerService - Erreur vérification token header:",
        error
      );
      return null;
    }
  }

  // ✅ NOUVELLE FONCTION : Récupération depuis request (pour Server Components avec headers)
  static async getCurrentUserFromRequest(
    request?: Request
  ): Promise<User | null> {
    try {
      // Si on a une request avec header Authorization, priorité à ça
      if (request) {
        const authHeader = request.headers.get("authorization");
        if (authHeader?.startsWith("Bearer ")) {
          const token = authHeader.substring(7);
          return await this.verifyToken(token);
        }
      }

      // Sinon, fallback sur les cookies
      return await this.getCurrentUser();
    } catch (error) {
      console.error(
        "AuthServerService - Erreur vérification token request:",
        error
      );
      return null;
    }
  }

  static async requireAuth(requiredRole?: RoleUtilisateur): Promise<User> {
    const user = await this.getCurrentUser();

    if (!user) {
      redirect("/login?error=auth-required");
    }

    if (requiredRole && user.role !== requiredRole) {
      redirect("/non-autorise");
    }

    return user;
  }

  // ✅ FONCTION CORRIGÉE : Vérification auth pour API routes
  static async requireApiAuth(
    request: Request,
    requiredRole?: RoleUtilisateur
  ): Promise<User> {
    const user = await this.getCurrentUserFromHeader(request);

    if (!user) {
      throw new Error("Authentification requise");
    }

    if (requiredRole && user.role !== requiredRole) {
      throw new Error("Accès non autorisé");
    }

    return user;
  }

  static async checkPermission(
    user: User,
    action: "CREATE" | "READ" | "UPDATE" | "DELETE" | "VALIDATE",
    _resource: "DOSSIER" | "UTILISATEUR" | "RAPPORT" | "COORDINATION"
  ): Promise<boolean> {
    const permissions: Record<RoleUtilisateur, string[]> = {
      SUPER_ADMIN: ["CREATE", "READ", "UPDATE", "DELETE", "VALIDATE"],
      DIRECTEUR_CABINET: ["CREATE", "READ", "UPDATE", "VALIDATE"],
      MINISTRE_FINANCES: ["CREATE", "READ", "UPDATE"],
      CONSEILLER: ["CREATE", "READ", "UPDATE"],
      CHARGE_ETUDES: ["CREATE", "READ"],
      AGENT_RECEPTION: ["CREATE", "READ"],
    };

    return permissions[user.role]?.includes(action) || false;
  }

  static async createToken(user: User): Promise<string> {
    const payload = {
      userId: user.id,
      email: user.email,
      nom: user.nom,
      prenom: user.prenom,
      role: user.role,
      coordinationId: user.coordinationId,
      iss: "cabinet-gouverneur-maniema",
      aud: "application-cabinet",
    };

    const token = await new SignJWT(payload)
      .setProtectedHeader({ alg: "HS256" })
      .setExpirationTime("2h")
      .setIssuedAt()
      .setNotBefore(Math.floor(Date.now() / 1000))
      .sign(JWT_SECRET);

    return token;
  }

  static async getUserById(userId: string): Promise<User | null> {
    try {
      const user = await prisma.utilisateur.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          nom: true,
          prenom: true,
          telephone: true,
          role: true,
          coordinationId: true,
          estActif: true,
          derniereConnexion: true,
        },
      });

      return user;
    } catch (error) {
      console.error("Erreur récupération utilisateur:", error);
      return null;
    }
  }

  static async canAccessCoordination(
    user: User,
    coordinationId: string
  ): Promise<boolean> {
    if (user.role === "SUPER_ADMIN") {
      return true;
    }

    return user.coordinationId === coordinationId;
  }

  static async auditSecurityAction(
    action: string,
    entite: string,
    entiteId?: string,
    details?: Record<string, unknown>
  ): Promise<void> {
    try {
      const user = await this.getCurrentUser();

      await prisma.journalAudit.create({
        data: {
          action,
          entite,
          entiteId: entiteId || null,
          utilisateurId: user?.id || "system",
          adresseIP: "server-component",
          agentUtilisateur: "Next.js-Server",
          messageErreur: details ? JSON.stringify(details) : null,
        },
      });
    } catch (error) {
      console.error("Erreur journalisation sécurité:", error);
    }
  }
}

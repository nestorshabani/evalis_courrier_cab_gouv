import { SignJWT, jwtVerify } from "jose";
import { PrismaClient, RoleUtilisateur } from "@prisma/client";
import bcrypt from "bcryptjs";
import { NextRequest } from "next/server";

const prisma = new PrismaClient();

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET ||
    "votre-cle-secrete-super-longue-pour-la-securite-absolue-du-systeme-gouvernorat-2024"
);

const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION = 15 * 60 * 1000;
const TOKEN_EXPIRY = "2h";

const loginAttempts = new Map<
  string,
  { count: number; lockUntil: number; lastAttempt: number }
>();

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

export interface LoginCredentials {
  email: string;
  motDePasse: string;
}

export interface AuthResult {
  success: boolean;
  user?: User;
  error?: string;
  remainingAttempts?: number;
  token?: string;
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
  nbf?: number;
}

export class AuthService {
  static async getCurrentUser(request?: NextRequest): Promise<User | null> {
    try {
      let token: string | null = null;

      if (request) {
        const authHeader = request.headers.get("authorization");
        if (authHeader?.startsWith("Bearer ")) {
          token = authHeader.substring(7);
        }
      } else {
        try {
          const { cookies } = await import("next/headers");
          const cookieStore = await cookies();
          token = cookieStore.get("auth-token")?.value || null;
        } catch (_error) {
          return null;
        }
      }

      if (!token) return null;
      return await AuthService.verifyToken(token);
    } catch (_error) {
      return null;
    }
  }

  static async getCurrentUserFromRequest(
    request: NextRequest
  ): Promise<User | null> {
    try {
      const authHeader = request.headers.get("authorization");
      if (!authHeader?.startsWith("Bearer ")) return null;
      const token = authHeader.substring(7);
      return await AuthService.verifyToken(token);
    } catch (_error) {
      return null;
    }
  }

  private static checkLoginAttempts(email: string): {
    allowed: boolean;
    remainingAttempts: number;
  } {
    const now = Date.now();
    const attempt = loginAttempts.get(email);

    if (!attempt)
      return { allowed: true, remainingAttempts: MAX_LOGIN_ATTEMPTS };

    if (attempt.lockUntil && now < attempt.lockUntil)
      return { allowed: false, remainingAttempts: 0 };

    if (attempt.lockUntil && now >= attempt.lockUntil) {
      loginAttempts.delete(email);
      return { allowed: true, remainingAttempts: MAX_LOGIN_ATTEMPTS };
    }

    const remaining = Math.max(0, MAX_LOGIN_ATTEMPTS - attempt.count);
    return {
      allowed: attempt.count < MAX_LOGIN_ATTEMPTS,
      remainingAttempts: remaining,
    };
  }

  private static recordFailedAttempt(email: string): number {
    const existing = loginAttempts.get(email);
    const attempt = existing || { count: 0, lockUntil: 0, lastAttempt: 0 };

    attempt.count++;
    attempt.lastAttempt = Date.now();

    if (attempt.count >= MAX_LOGIN_ATTEMPTS) {
      attempt.lockUntil = Date.now() + LOCKOUT_DURATION;
    }

    loginAttempts.set(email, attempt);
    return Math.max(0, MAX_LOGIN_ATTEMPTS - attempt.count);
  }

  private static resetAttempts(email: string): void {
    loginAttempts.delete(email);
  }

  static async verifyCredentials(
    credentials: LoginCredentials
  ): Promise<AuthResult> {
    const { email, motDePasse } = credentials;

    try {
      if (!email?.trim() || !motDePasse) {
        return {
          success: false,
          error: "L'email et le mot de passe sont requis",
        };
      }

      const cleanEmail = email.toLowerCase().trim();
      const attemptCheck = this.checkLoginAttempts(cleanEmail);
      if (!attemptCheck.allowed) {
        return {
          success: false,
          error: "Compte temporairement verrouillé. Réessayez plus tard.",
          remainingAttempts: 0,
        };
      }

      const user = await prisma.utilisateur.findUnique({
        where: { email: cleanEmail },
        select: {
          id: true,
          email: true,
          motDePasse: true,
          nom: true,
          prenom: true,
          telephone: true,
          role: true,
          coordinationId: true,
          estActif: true,
          derniereConnexion: true,
        },
      });

      const fakeHash = "$2a$12$fakeHashForTimingProtection.fake";
      await bcrypt.compare("dummy-password-for-timing", fakeHash);

      if (!user) {
        const remaining = this.recordFailedAttempt(cleanEmail);
        return {
          success: false,
          error: "Identifiants invalides",
          remainingAttempts: remaining,
        };
      }

      if (!user.estActif) {
        return {
          success: false,
          error: "Compte désactivé. Contactez l'administrateur.",
        };
      }

      const isPasswordValid = await bcrypt.compare(motDePasse, user.motDePasse);
      if (!isPasswordValid) {
        const remaining = this.recordFailedAttempt(cleanEmail);
        return {
          success: false,
          error: "Identifiants invalides",
          remainingAttempts: remaining,
        };
      }

      this.resetAttempts(cleanEmail);

      await prisma.utilisateur.update({
        where: { id: user.id },
        data: { derniereConnexion: new Date() },
      });

      await this.auditLogin(user);

      const { motDePasse: _, ...userResult } = user;
      const token = await this.createToken(userResult);

      return { success: true, user: userResult, token };
    } catch (_error) {
      console.error("Erreur lors de la vérification des identifiants:", _error);
      return { success: false, error: "Erreur technique. Veuillez réessayer." };
    }
  }

  static async createToken(user: User): Promise<string> {
    const payload: TokenPayload = {
      userId: user.id,
      email: user.email,
      nom: user.nom,
      prenom: user.prenom,
      role: user.role,
      coordinationId: user.coordinationId,
      iss: "cabinet-gouverneur",
      aud: "application-cabinet",
    };

    return await new SignJWT(payload)
      .setProtectedHeader({ alg: "HS256" })
      .setExpirationTime(TOKEN_EXPIRY)
      .setIssuedAt()
      .setNotBefore(Math.floor(Date.now() / 1000))
      .sign(JWT_SECRET);
  }

  static async verifyToken(token: string): Promise<User | null> {
    try {
      const { payload } = await jwtVerify(token, JWT_SECRET);
      const data = payload as TokenPayload;

      if (
        data.iss !== "cabinet-gouverneur" ||
        data.aud !== "application-cabinet"
      )
        return null;

      if (!Object.values(RoleUtilisateur).includes(data.role)) return null;

      return {
        id: data.userId,
        email: data.email,
        nom: data.nom,
        prenom: data.prenom || null,
        telephone: null,
        role: data.role,
        coordinationId: data.coordinationId || null,
        estActif: true,
      };
    } catch {
      return null;
    }
  }

  private static async auditLogin(user: User): Promise<void> {
    try {
      await prisma.journalAudit.create({
        data: {
          action: "CONNEXION_REUSSIE",
          entite: "Utilisateur",
          entiteId: user.id,
          utilisateurId: user.id,
          adresseIP: "client-component",
          agentUtilisateur: "Next.js-Client",
        },
      });
    } catch (_error) {}
  }

  static async auditLogout(user: User): Promise<void> {
    try {
      await prisma.journalAudit.create({
        data: {
          action: "DECONNEXION",
          entite: "Utilisateur",
          entiteId: user.id,
          utilisateurId: user.id,
          adresseIP: "client-component",
          agentUtilisateur: "Next.js-Client",
        },
      });
    } catch (_error) {}
  }

  static async logout(): Promise<void> {
    try {
      console.log(
        "Déconnexion effectuée avec succès (Server-side placeholder)"
      );
    } catch (_error) {
      console.error("Erreur lors du processus de déconnexion:", _error);
      throw _error;
    }
  }

  static async clientLogin(credentials: LoginCredentials): Promise<AuthResult> {
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const result: AuthResult = await response.json();

      if (result.success && result.token) {
        if (typeof window !== "undefined") {
          localStorage.setItem("auth-token", result.token);
          console.log("✅ Token stocké dans localStorage");
        }
      }

      return result;
    } catch (_error) {
      console.error("Erreur clientLogin:", _error);
      return {
        success: false,
        error: "Erreur de connexion au serveur",
      };
    }
  }

  static async clientLogout(): Promise<void> {
    try {
      if (typeof window !== "undefined") {
        localStorage.removeItem("auth-token");
        console.log("✅ Token supprimé de localStorage");
      }

      const response = await fetch("/api/auth/logout", {
        method: "POST",
      });

      if (!response.ok) {
        console.warn(`Logout API call failed with HTTP ${response.status}`);
      }
    } catch (_error) {
      console.error("Erreur déconnexion API:", _error);
    }
  }

  static async clientGetCurrentUser(): Promise<User | null> {
    try {
      let token: string | null = null;
      if (typeof window !== "undefined") {
        token = localStorage.getItem("auth-token");
      }

      if (!token) {
        console.log("🔐 Aucun token trouvé dans localStorage");
        return null;
      }

      const res = await fetch("/api/auth/me", {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!res.ok) {
        if (typeof window !== "undefined") {
          localStorage.removeItem("auth-token");
        }
        return null;
      }

      const data = await res.json();
      return data.user || null;
    } catch (_error) {
      console.error("Erreur clientGetCurrentUser:", _error);
      return null;
    }
  }

  static cleanupExpiredAttempts(): void {
    const now = Date.now();
    for (const [email, attempt] of loginAttempts.entries()) {
      if (now - attempt.lastAttempt > 60 * 60 * 1000)
        loginAttempts.delete(email);
    }
  }
}

setInterval(() => AuthService.cleanupExpiredAttempts(), 60 * 60 * 1000);

// src/middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { peutAccederRoute, type RoleUtilisateur } from "./lib/permissions";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET ||
    "votre-cle-secrete-super-longue-pour-la-securite-absolue-du-systeme-gouvernorat-2025"
);

interface JwtPayload {
  userId: string;
  email: string;
  nom: string;
  prenom?: string;
  role: RoleUtilisateur;
  coordinationId?: string;
  exp?: number;
}

async function verifyToken(
  token: string
): Promise<{ isValid: boolean; payload?: JwtPayload; error?: string }> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);

    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now) {
      return { isValid: false, error: "Token expiré" };
    }

    const potentialPayload = payload as unknown;

    if (
      typeof potentialPayload === "object" &&
      potentialPayload !== null &&
      "userId" in potentialPayload &&
      "email" in potentialPayload &&
      "nom" in potentialPayload &&
      "role" in potentialPayload
    ) {
      const jwtPayload = potentialPayload as JwtPayload;

      const validRoles = [
        "SUPER_ADMIN",
        "DIRECTEUR_CABINET",
        "MINISTRE_FINANCES",
        "CONSEILLER",
        "CHARGE_ETUDES",
        "AGENT_RECEPTION",
      ];

      if (!validRoles.includes(jwtPayload.role)) {
        return { isValid: false, error: "Rôle utilisateur invalide" };
      }

      return { isValid: true, payload: jwtPayload };
    }

    return { isValid: false, error: "Structure de token invalide" };
  } catch (error) {
    console.error("Erreur vérification token:", error);
    return { isValid: false, error: "Token corrompu ou invalide" };
  }
}

function redirectToLogin(
  request: NextRequest,
  originalPath: string,
  errorType?: string
): NextResponse {
  const loginUrl = new URL("/login", request.url);

  if (originalPath !== "/") {
    loginUrl.searchParams.set("redirect", originalPath);
  }

  if (errorType) {
    loginUrl.searchParams.set("error", errorType);
  }

  const response = NextResponse.redirect(loginUrl);
  response.cookies.delete("auth-token");

  response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
  response.headers.set("X-Auth-Status", "redirected");

  return response;
}

function hasRouteAccess(role: RoleUtilisateur, pathname: string): boolean {
  return peutAccederRoute(role, pathname);
}

export async function middleware(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;

  console.log("🔍 Middleware - Route:", pathname);

  const isCompilationRequest =
    pathname.includes("_next/") ||
    pathname.includes("__next") ||
    request.headers.get("x-middleware-subrequest") === "1" ||
    request.headers.get("x-nextjs-data") === "1";

  if (isCompilationRequest) {
    return NextResponse.next();
  }

  const response = NextResponse.next();

  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-XSS-Protection", "1; mode=block");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");

  if (pathname.startsWith("/dashboard") || pathname.startsWith("/admin")) {
    response.headers.set(
      "Cache-Control",
      "no-store, no-cache, must-revalidate, private"
    );
    response.headers.set("Pragma", "no-cache");
    response.headers.set("Expires", "0");
  }

  const publicRoutes = [
    "/login",
    "/mot-de-passe-oublie",
    "/reinitialiser-mot-de-passe",
    "/api/auth",
  ];

  const isPublicRoute = publicRoutes.some((route) =>
    pathname.startsWith(route)
  );
  const isApiRoute = pathname.startsWith("/api");
  const isAppRoute =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/admin") ||
    pathname === "/" ||
    pathname.startsWith("/mes-dossiers");

  if ((isAppRoute || isApiRoute) && !isPublicRoute) {
    let token = request.cookies.get("auth-token")?.value;

    if (!token && isApiRoute) {
      const authHeader = request.headers.get("authorization");
      if (authHeader?.startsWith("Bearer ")) {
        token = authHeader.substring(7);
      }
    }

    if (!token) {
      if (isApiRoute) {
        return NextResponse.json(
          { success: false, error: "Authentification requise" },
          { status: 401 }
        );
      }
      return redirectToLogin(request, pathname, "auth-required");
    }

    const { isValid, payload } = await verifyToken(token);

    if (!isValid || !payload) {
      if (isApiRoute) {
        return NextResponse.json(
          { success: false, error: "Token invalide ou expiré" },
          { status: 401 }
        );
      }
      return redirectToLogin(request, pathname, "session-expired");
    }

    // EXCEPTION POUR LES NOTIFICATIONS
    if (pathname.startsWith("/api/notifications/")) {
      console.log(
        "✅ Middleware - Route notifications, laisser passer SANS authorizeApiRequest"
      );
      return NextResponse.next();
    }

    // Appliquer authorizeApiRequest pour les autres routes API
    if (pathname.startsWith("/api/") && payload) {
      const { authorizeApiRequest } = await import(
        "./middleware/authorization"
      );
      const authResult = await authorizeApiRequest(request);

      if (authResult) {
        return authResult;
      }

      console.log("✅ Middleware - Transmission headers utilisateur à l'API");
      const apiResponse = NextResponse.next();
      apiResponse.headers.set("X-User-ID", payload.userId);
      apiResponse.headers.set("X-User-Role", payload.role);
      apiResponse.headers.set("X-User-Email", payload.email);
      if (payload.coordinationId) {
        apiResponse.headers.set("X-User-Coordination", payload.coordinationId);
      }

      return apiResponse;
    }

    // DEBUG: Vérifier l'accès pour la route spécifique
    if (pathname === "/dashboard/personnel/nouveau") {
      console.log(
        "🚨 Accès à /dashboard/personnel/nouveau - Role:",
        payload.role
      );
      console.log("🔑 Accès autorisé:", hasRouteAccess(payload.role, pathname));
    }

    if (pathname.startsWith("/admin") && payload.role !== "SUPER_ADMIN") {
      if (isApiRoute) {
        return NextResponse.json(
          { success: false, error: "Permissions insuffisantes" },
          { status: 403 }
        );
      }
      return redirectToLogin(request, pathname, "invalid-role");
    }

    if (
      payload.role !== "SUPER_ADMIN" &&
      !hasRouteAccess(payload.role, pathname) &&
      !pathname.startsWith("/api/")
    ) {
      console.log("🚨 Accès refusé pour:", pathname, "Role:", payload.role);

      if (
        payload.role === "AGENT_RECEPTION" &&
        pathname.startsWith("/dashboard/agent-reception")
      ) {
        console.log(
          "✅ Autorisation spéciale pour agent réception sur son dashboard"
        );
        // Laisser passer - c'est son dashboard spécifique
      } else {
        if (isApiRoute) {
          return NextResponse.json(
            { success: false, error: "Accès non autorisé à cette ressource" },
            { status: 403 }
          );
        }
        return NextResponse.redirect(new URL("/unauthorized", request.url));
      }
    }

    response.headers.set("X-User-ID", payload.userId);
    response.headers.set("X-User-Role", payload.role);
    response.headers.set("X-User-Email", payload.email);
  }

  if (pathname === "/") {
    const token = request.cookies.get("auth-token")?.value;

    if (token) {
      const { isValid, payload } = await verifyToken(token);
      if (isValid && payload) {
        return NextResponse.redirect(new URL("/dashboard", request.url));
      }
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (pathname === "/login") {
    const token = request.cookies.get("auth-token")?.value;

    if (token) {
      const { isValid, payload } = await verifyToken(token);
      if (isValid && payload) {
        const response = NextResponse.redirect(
          new URL("/dashboard", request.url)
        );
        response.headers.set(
          "Cache-Control",
          "no-store, no-cache, must-revalidate"
        );
        return response;
      }
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|images/|public/|_next/webpack-hmr|$).*)",
  ],
};

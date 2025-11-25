// src/hooks/useApi.ts
import { useCallback } from "react";

interface ApiOptions extends RequestInit {
  requireAuth?: boolean;
}

interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

interface ErrorResponse {
  error: string;
  message?: string;
}

function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;

  const localToken = localStorage.getItem("auth-token");
  if (localToken) return localToken;

  const cookieToken = document.cookie
    .split("; ")
    .find((row) => row.startsWith("auth-token="))
    ?.split("=")[1];

  if (cookieToken) {
    localStorage.setItem("auth-token", cookieToken);
    return cookieToken;
  }

  const sessionToken = sessionStorage.getItem("auth-token");
  return sessionToken;
}

export function useApi() {
  const apiCall = useCallback(
    async <T = unknown>(
      url: string,
      options: ApiOptions = {}
    ): Promise<ApiResponse<T>> => {
      const { requireAuth = true, ...fetchOptions } = options;

      // Création sécurisée des headers
      const baseHeaders: Record<string, string> = {
        "Content-Type": "application/json",
      };

      // Fusion des headers existants
      const existingHeaders = fetchOptions.headers as
        | Record<string, string>
        | undefined;
      const headers: Record<string, string> = {
        ...baseHeaders,
        ...existingHeaders,
      };

      if (requireAuth) {
        const token = getAuthToken();
        if (token) {
          headers["Authorization"] = `Bearer ${token}`;
        } else {
          console.warn("Token manquant pour l'API:", url);
          return {
            success: false,
            error: "Token d'authentification manquant",
          };
        }
      }

      try {
        const response = await fetch(url, {
          ...fetchOptions,
          headers,
        });

        if (response.status === 401) {
          console.error("Erreur 401 - Token invalide ou expiré");
          localStorage.removeItem("auth-token");
          sessionStorage.removeItem("auth-token");

          return {
            success: false,
            error: "Authentification requise - Session expirée",
          };
        }

        if (!response.ok) {
          const errorText = await response.text();
          let errorMessage = `Erreur ${response.status}`;

          try {
            const errorData: ErrorResponse = JSON.parse(errorText);
            errorMessage = errorData.error || errorMessage;
          } catch {
            errorMessage = errorText || errorMessage;
          }

          return {
            success: false,
            error: errorMessage,
          };
        }

        const result: ApiResponse<T> | T = await response.json();

        if (typeof (result as ApiResponse<T>).success === "boolean") {
          return result as ApiResponse<T>;
        } else {
          return {
            success: true,
            data: result as T,
          };
        }
      } catch (error) {
        console.error("API call error:", error);
        return {
          success: false,
          error: error instanceof Error ? error.message : "Erreur réseau",
        };
      }
    },
    []
  );

  const get = useCallback(
    <T = unknown>(url: string, options?: ApiOptions) =>
      apiCall<T>(url, { ...options, method: "GET" }),
    [apiCall]
  );

  const post = useCallback(
    <T = unknown>(url: string, data?: unknown, options?: ApiOptions) =>
      apiCall<T>(url, {
        ...options,
        method: "POST",
        body: data ? JSON.stringify(data) : undefined,
      }),
    [apiCall]
  );

  const put = useCallback(
    <T = unknown>(url: string, data?: unknown, options?: ApiOptions) =>
      apiCall<T>(url, {
        ...options,
        method: "PUT",
        body: data ? JSON.stringify(data) : undefined,
      }),
    [apiCall]
  );

  const delete_ = useCallback(
    <T = unknown>(url: string, options?: ApiOptions) =>
      apiCall<T>(url, { ...options, method: "DELETE" }),
    [apiCall]
  );

  return {
    apiCall,
    get,
    post,
    put,
    delete: delete_,
    checkAuth: () => !!getAuthToken(),
    saveToken: (token: string) => {
      localStorage.setItem("auth-token", token);
    },
  };
}

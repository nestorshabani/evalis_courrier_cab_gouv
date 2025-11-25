"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { Eye, EyeOff, Lock, Mail, Shield, User, Building2 } from "lucide-react";
import { toast } from "sonner";
import { AuthService } from "@/lib/auth";
import { Suspense } from "react";

function getDashboardPathByRole(role: string): string {
  const dashboardPaths: Record<string, string> = {
    SUPER_ADMIN: "/dashboard",
    DIRECTEUR_CABINET: "/dashboard/directeur-cabinet",
    MINISTRE_FINANCES: "/dashboard/ministre-finances",
    CONSEILLER: "/dashboard/conseiller",
    CHARGE_ETUDES: "/dashboard/charge-etudes",
    AGENT_RECEPTION: "/dashboard/agent-reception",
  };

  return dashboardPaths[role] || "/dashboard";
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = "/dashboard";
  const errorParam = searchParams.get("error");

  const [credentials, setCredentials] = useState({
    email: "",
    motDePasse: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastLoginAttempt, setLastLoginAttempt] = useState(0);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  useEffect(() => {
    const checkExistingAuth = async () => {
      try {
        console.log("🔐 Login - Vérification authentification existante...");

        const response = await fetch("/api/auth/me", {
          credentials: "include",
        });

        if (response.ok) {
          const user = await response.json();
          if (user) {
            const dashboardPath = getDashboardPathByRole(user.role);
            console.log(
              "✅ Login - Déjà connecté, redirection vers:",
              dashboardPath
            );
            toast.info("Redirection...", {
              description: "Vous êtes déjà connecté",
              duration: 1000,
            });
            router.replace(dashboardPath);
            return;
          }
        }

        console.log("🔐 Login - Non connecté, afficher formulaire");
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
      } catch (error) {
        console.log(
          "🔐 Login - Vérification auth échouée, afficher formulaire"
        );
      } finally {
        setIsCheckingAuth(false);
      }
    };

    checkExistingAuth();
  }, [router, redirect]);

  useEffect(() => {
    if (errorParam === "auth-required") {
      toast.error("Authentification requise", {
        description: "Veuillez vous connecter pour accéder à cette page.",
        duration: 5000,
      });
    } else if (errorParam === "session-expired") {
      toast.info("Session expirée", {
        description: "Veuillez vous reconnecter pour continuer.",
        duration: 4000,
      });
    }
  }, [errorParam]);

  const canAttemptLogin = () => {
    const now = Date.now();
    const timeSinceLastAttempt = now - lastLoginAttempt;
    return timeSinceLastAttempt > 2000;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!canAttemptLogin()) {
      toast.warning("Veuillez patienter", {
        description: "Trop de tentatives rapides. Attendez 2 secondes.",
      });
      return;
    }

    setIsLoading(true);
    setError("");
    setLastLoginAttempt(Date.now());

    if (!credentials.email.trim() || !credentials.motDePasse) {
      setError("Veuillez remplir tous les champs");
      setIsLoading(false);
      toast.error("Champs manquants", {
        description: "L'email et le mot de passe sont requis",
      });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(credentials.email)) {
      setError("Format d'email invalide");
      setIsLoading(false);
      toast.error("Email invalide", {
        description: "Veuillez entrer une adresse email valide",
      });
      return;
    }

    try {
      console.log("🔄 Login - Tentative de connexion...");

      const data = await AuthService.clientLogin({
        email: credentials.email.trim().toLowerCase(),
        motDePasse: credentials.motDePasse,
      });

      if (data.success && data.user) {
        console.log("✅ Login - Connexion réussie:", data.user.email);

        const userName = data.user.prenom || data.user.nom;
        localStorage.setItem("lastSuccessfulLogin", new Date().toISOString());
        localStorage.setItem("userName", userName);

        if (data.token) {
          localStorage.setItem("auth-token", data.token);
          console.log("✅ Token stocké dans localStorage");
        }

        toast.success("Connexion réussie", {
          description: `Bienvenue, ${userName} !`,
          duration: 3000,
          icon: <User className="w-5 h-5" />,
        });

        setTimeout(async () => {
          try {
            const token = localStorage.getItem("auth-token");
            const verifyResponse = await fetch("/api/auth/me", {
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
              },
            });

            if (verifyResponse.ok) {
              console.log("✅ Login - Synchronisation serveur réussie");
              const userData = await verifyResponse.json();
              const dashboardPath = getDashboardPathByRole(userData.role);
              console.log(`🎯 Redirection vers: ${dashboardPath}`);
              router.push(dashboardPath);
            } else {
              console.log("ℹ️ Login - Redirection standard");

              const dashboardPath = getDashboardPathByRole(
                data.user?.role || "AGENT_RECEPTION"
              );
              router.push(dashboardPath);
            }
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
          } catch (error) {
            console.log("ℹ️ Login - Redirection après erreur");

            const dashboardPath = getDashboardPathByRole(
              data.user?.role || "AGENT_RECEPTION"
            );
            router.push(dashboardPath);
          }
        }, 1000);
      } else {
        const errorMessage = data.error || "Identifiants incorrects";
        setError(errorMessage);
        console.error("❌ Login - Échec connexion:", errorMessage);

        if (
          data.remainingAttempts !== undefined &&
          data.remainingAttempts <= 2
        ) {
          toast.error("Attention - Sécurité", {
            description: `Plus que ${data.remainingAttempts} tentative(s) avant blocage`,
            duration: 6000,
          });
        } else if (errorMessage.includes("inactif")) {
          toast.warning("Compte désactivé", {
            description: "Contactez l'administrateur système",
            duration: 5000,
          });
        } else {
          toast.error("Échec de connexion", {
            description: errorMessage,
          });
        }
      }
    } catch (err) {
      const errorMessage = "Erreur réseau. Vérifiez votre connexion internet.";
      setError(errorMessage);
      console.error("❌ Login - Erreur réseau:", err);
      toast.error("Problème de connexion", {
        description: errorMessage,
        duration: 5000,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setCredentials((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (error) setError("");
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === "k") {
        e.preventDefault();
        setCredentials({
          email: "demo@gouv.cd",
          motDePasse: "Demo123!",
        });
        toast.info("Remplissage automatique", {
          description: "Identifiants de démo chargés",
        });
      }
    };

    window.addEventListener("keydown", handleKeyPress);
    return () => window.removeEventListener("keydown", handleKeyPress);
  }, []);

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-600">Vérification de l'authentification...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 relative overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center p-12">
          <div className="text-center text-white space-y-8 z-10 animate-fade-in">
            <div className="relative w-32 h-32 mx-auto transform hover:scale-105 transition-transform duration-300">
              <div className="w-full h-full rounded-full bg-white/10 backdrop-blur-sm border border-white/20 shadow-2xl flex items-center justify-center p-4">
                <Image
                  src="/images/logo.png"
                  alt="Logo Cabinet du Gouverneur"
                  width={80}
                  height={80}
                  className="object-contain drop-shadow-lg"
                  priority
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              </div>
            </div>

            <div className="space-y-6">
              <div className="space-y-2">
                <Building2 className="w-12 h-12 mx-auto text-blue-200" />
                <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-white to-blue-100 bg-clip-text text-transparent">
                  Cabinet du Gouverneur
                </h1>
                <p className="text-xl text-blue-100 opacity-90 font-light">
                  Province du Maniema
                </p>
                <p className="text-lg text-blue-200 opacity-80 max-w-md mx-auto leading-relaxed font-medium">
                  Système sécurisé de gestion administrative
                </p>
              </div>
            </div>

            <div className="pt-8 border-t border-blue-500/30 space-y-4">
              <div className="grid grid-cols-1 gap-3 text-sm">
                <div className="flex items-center justify-center space-x-2 text-blue-200 bg-blue-800/30 py-2 px-4 rounded-lg">
                  <Shield className="w-4 h-4" />
                  <span>Système certifié ISO 27001</span>
                </div>
                <div className="flex items-center justify-center space-x-2 text-blue-200 bg-blue-800/30 py-2 px-4 rounded-lg">
                  <Lock className="w-4 h-4" />
                  <span>Chiffrement AES-256</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
        <div className="absolute top-0 left-0 w-72 h-72 bg-blue-600 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse"></div>
        <div className="absolute bottom-0 right-0 w-72 h-72 bg-indigo-600 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse delay-1000"></div>
      </div>

      <div className="flex-1 flex items-center justify-center px-4 py-8 sm:px-6 lg:px-8">
        <div className="w-full max-w-md space-y-8 animate-slide-in">
          <div className="lg:hidden text-center mb-8 space-y-4">
            <div className="w-16 h-16 mx-auto mb-4 relative transform hover:scale-105 transition-transform">
              <div className="w-full h-full rounded-full bg-blue-100 border border-blue-200 shadow-md flex items-center justify-center p-2">
                <Image
                  src="/images/logo.png"
                  alt="Logo"
                  width={40}
                  height={40}
                  className="object-contain"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Building2 className="w-8 h-8 mx-auto text-blue-600" />
              <h2 className="text-2xl font-bold text-gray-900">
                Cabinet du Gouverneur
              </h2>
              <p className="text-gray-600 text-sm">Maniema • RDC</p>
            </div>
          </div>

          <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-200/50 p-8 transform hover:shadow-2xl transition-all duration-300">
            <div className="text-center mb-8">
              <div className="flex items-center justify-center space-x-3 mb-4">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Lock className="w-6 h-6 text-blue-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">
                  Connexion sécurisée
                </h2>
              </div>
              <p className="text-gray-600 text-sm">
                Accédez à votre espace professionnel
              </p>
            </div>

            <form className="space-y-6" onSubmit={handleSubmit}>
              <div className="space-y-5">
                <div className="relative group">
                  <label
                    htmlFor="email"
                    className="block text-sm font-semibold text-gray-700 mb-2"
                  >
                    Email professionnel
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-blue-500 transition-colors" />
                    <input
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={credentials.email}
                      onChange={handleChange}
                      className="block w-full pl-11 pr-4 py-3.5 border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 placeholder-gray-400 bg-white/50 backdrop-blur-sm"
                      placeholder="ex: votre.nom@gouv.cd"
                      disabled={isLoading}
                      autoFocus
                    />
                  </div>
                </div>

                <div className="relative group">
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="motDePasse"
                      className="block text-sm font-semibold text-gray-700"
                    >
                      Mot de passe
                    </label>
                    <a
                      href="/mot-de-passe-oublie"
                      className="text-xs text-blue-600 hover:text-blue-500 transition-colors font-medium"
                    >
                      Mot de passe oublié ?
                    </a>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-blue-500 transition-colors" />
                    <input
                      id="motDePasse"
                      name="motDePasse"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={credentials.motDePasse}
                      onChange={handleChange}
                      className="block w-full pl-11 pr-12 py-3.5 border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 placeholder-gray-400 bg-white/50 backdrop-blur-sm"
                      placeholder="Votre mot de passe sécurisé"
                      disabled={isLoading}
                    />
                    <button
                      type="button"
                      onClick={togglePasswordVisibility}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-lg hover:bg-gray-100"
                      disabled={isLoading}
                    >
                      {showPassword ? (
                        <EyeOff className="w-5 h-5" />
                      ) : (
                        <Eye className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {error && (
                <div className="animate-shake rounded-xl bg-red-50 p-4 border border-red-200">
                  <div className="flex items-center space-x-3 text-red-800 text-sm">
                    <Shield className="w-4 h-4 flex-shrink-0" />
                    <span className="font-medium">{error}</span>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="group relative w-full flex justify-center items-center py-4 px-6 border border-transparent rounded-xl shadow-lg text-white bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 font-semibold text-base transform hover:scale-[1.02] active:scale-[0.98]"
              >
                {isLoading ? (
                  <div className="flex items-center space-x-3">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span className="flex items-center">
                      Connexion en cours
                      <span className="flex ml-1">
                        <span className="animate-bounce">.</span>
                        <span
                          className="animate-bounce"
                          style={{ animationDelay: "0.1s" }}
                        >
                          .
                        </span>
                        <span
                          className="animate-bounce"
                          style={{ animationDelay: "0.2s" }}
                        >
                          .
                        </span>
                      </span>
                    </span>
                  </div>
                ) : (
                  <>
                    <Lock className="w-5 h-5 mr-3 group-hover:scale-110 transition-transform" />
                    <span>Se connecter</span>
                  </>
                )}
              </button>
            </form>

            <div className="mt-8 p-4 bg-blue-50 rounded-xl border border-blue-200">
              <div className="flex items-start space-x-3">
                <Shield className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <div className="text-sm text-blue-800">
                  <p className="font-semibold">Environnement sécurisé</p>
                  <p className="mt-1 opacity-90">
                    Toutes les connexions sont chiffrées, journalisées et
                    surveillées 24h/24.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="text-center">
            <p className="text-xs text-gray-500">
              © {new Date().getFullYear()} Cabinet du Gouverneur - Maniema
              <br />
              <span className="opacity-70">Version 1.0 • Système certifié</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-gray-600">Chargement...</p>
          </div>
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}

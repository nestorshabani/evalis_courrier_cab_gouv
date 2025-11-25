"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Mail, Shield, Lock, Building2 } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation côté client
    if (!email.trim()) {
      toast.error("Email requis", {
        description: "Veuillez entrer votre adresse email professionnelle",
      });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast.error("Format d'email invalide", {
        description: "Veuillez entrer une adresse email valide",
      });
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });

      const data = await response.json();

      if (data.success) {
        setIsSubmitted(true);
        toast.success("Demande envoyée avec succès", {
          description:
            "Si cet email existe, vous recevrez un lien de réinitialisation",
          duration: 5000,
        });

        // Redirection différée pour laisser voir le message
        setTimeout(() => router.push("/login"), 3000);
      } else {
        toast.error("Erreur lors de la demande", {
          description:
            data.error || "Une erreur est survenue, veuillez réessayer",
          duration: 4000,
        });
      }
    } catch (error) {
      console.error("Erreur réseau:", error);
      toast.error("Erreur de connexion", {
        description: "Veuillez vérifier votre connexion et réessayer",
        duration: 4000,
      });
    } finally {
      setIsLoading(false);
    }
  };

  // État de succès
  if (isSubmitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
          <div className="text-center">
            <div className="mx-auto w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6">
              <Mail className="w-10 h-10 text-green-600" />
            </div>

            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Email envoyé !
            </h2>

            <p className="text-lg text-gray-600 mb-6">
              Si l'adresse <strong>{email}</strong> existe dans notre système,
              vous recevrez un lien de réinitialisation sous peu.
            </p>

            <div className="space-y-4">
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-yellow-800 text-center">
                  ⏱️ <strong>Le lien expire dans 1 heure</strong>
                </p>
              </div>

              <button
                onClick={() => router.push("/login")}
                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors font-medium"
              >
                Retour à la connexion
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        {/* En-tête */}
        <div className="text-center">
          <Link
            href="/login"
            className="inline-flex items-center text-sm text-blue-600 hover:text-blue-500 mb-8 transition-colors group"
          >
            <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
            Retour à la connexion
          </Link>

          <div className="flex items-center justify-center space-x-3 mb-6">
            <div className="p-3 bg-blue-600 rounded-xl shadow-lg">
              <Lock className="w-8 h-8 text-white" />
            </div>
            <Building2 className="w-8 h-8 text-blue-600" />
          </div>

          <h2 className="text-3xl font-bold text-gray-900 mb-3">
            Réinitialisation du mot de passe
          </h2>
          <p className="text-gray-600 text-lg leading-relaxed">
            Entrez votre adresse email professionnelle pour recevoir un lien de
            réinitialisation sécurisé.
          </p>
        </div>

        {/* Formulaire */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-200/50 p-8">
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <label
                htmlFor="email"
                className="block text-sm font-semibold text-gray-700"
              >
                Email professionnel
              </label>
              <div className="relative group">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-blue-500 transition-colors" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-11 pr-4 py-3.5 border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 placeholder-gray-400 bg-white/50 backdrop-blur-sm"
                  placeholder="ex: prenom.nom@gouv.cd"
                  disabled={isLoading}
                  autoFocus
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Utilisez votre adresse email officielle du gouvernorat
              </p>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="group relative w-full flex justify-center items-center py-3.5 px-6 border border-transparent rounded-xl shadow-lg text-white bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 font-semibold transform hover:scale-[1.02] active:scale-[0.98]"
            >
              {isLoading ? (
                <div className="flex items-center space-x-3">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Vérification en cours...</span>
                </div>
              ) : (
                <>
                  <Mail className="w-5 h-5 mr-3 group-hover:scale-110 transition-transform" />
                  Envoyer le lien sécurisé
                </>
              )}
            </button>
          </form>
        </div>

        {/* Informations de sécurité */}
        <div className="bg-blue-50/80 backdrop-blur-sm rounded-xl border border-blue-200 p-6">
          <div className="flex items-start space-x-4">
            <Shield className="w-6 h-6 text-blue-600 mt-0.5 flex-shrink-0" />
            <div className="space-y-2">
              <h3 className="font-semibold text-blue-900 text-sm">
                Procédure sécurisée
              </h3>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• 🔒 Lien chiffré et unique</li>
                <li>• ⏱️ Expiration automatique après 1 heure</li>
                <li>• 📧 Envoi sur votre email professionnel uniquement</li>
                <li>• 📊 Journalisation de toutes les actions</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Footer institutionnel */}
        <div className="text-center pt-6 border-t border-gray-200/50">
          <p className="text-xs text-gray-500">
            © {new Date().getFullYear()} Cabinet du Gouverneur
            <br />
            <span className="opacity-70">
              Système sécurisé de gestion administrative
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}

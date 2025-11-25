//src/dashboard/calendrier/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import CalendrierComplet from "@/app/dashboard/components/calendrier-complet";
import { AuthService } from "@/lib/auth";

export default function CalendrierPage() {
  const [user, setUser] = useState<unknown>(null);
  const router = useRouter();

  useEffect(() => {
    const loadUser = async () => {
      const currentUser = await AuthService.clientGetCurrentUser();
      if (!currentUser) {
        router.push("/login");
        return;
      }
      setUser(currentUser);
    };
    loadUser();
  }, [router]);

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Calendrier</h1>
          <p className="text-gray-600 mt-2">
            Gérez vos événements, réunions et échéances
          </p>
        </div>

        <CalendrierComplet />
      </div>
    </div>
  );
}

// src/app/dashboard/charge-etudes/layout.tsx

"use client";

import { useState } from "react";
import ChargeEtudesHeader from "./components/header";
import ChargeEtudesSidebar from "./components/sidebar";
import { Toaster } from "sonner";

export default function ChargeEtudesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? "block" : "hidden"} lg:block`}>
        <ChargeEtudesSidebar onClose={() => setSidebarOpen(false)} />
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        <ChargeEtudesHeader onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
        <main className="flex-1 overflow-auto">{children}</main>
      </div>

      <Toaster
        position="top-right"
        duration={4000}
        expand={true}
        closeButton
        richColors
      />
    </div>
  );
}

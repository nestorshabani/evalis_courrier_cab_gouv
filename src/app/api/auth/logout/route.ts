import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST() {
  try {
    const cookieStore = await cookies();
    cookieStore.delete("auth-token");

    cookieStore.getAll().forEach((cookie) => {
      if (cookie.name.includes("auth") || cookie.name.includes("token")) {
        cookieStore.delete(cookie.name);
      }
    });

    return NextResponse.json({
      success: true,
      message: "Déconnexion réussie",
    });
  } catch (error) {
    console.error("Erreur déconnexion:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Erreur lors de la déconnexion",
      },
      { status: 500 }
    );
  }
}

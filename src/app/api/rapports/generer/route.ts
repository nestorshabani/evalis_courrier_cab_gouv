//src/app/api/rapports/generer/route.ts
import { NextRequest, NextResponse } from "next/server";
import { RapportGenerator } from "@/lib/rapport-generator";
import { RapportInstantaneData } from "@/types/rapports";

export async function POST(request: NextRequest) {
  try {
    console.log("🔧 API Generer - Début");
    const { searchParams } = new URL(request.url);
    const format = searchParams.get("format") as "excel" | "pdf";

    console.log("📋 Format demandé:", format);

    if (!format || !["excel", "pdf"].includes(format)) {
      console.log("❌ Format non supporté:", format);
      return NextResponse.json(
        { success: false, error: "Format non supporté" },
        { status: 400 }
      );
    }

    console.log("🔄 Récupération données...");
    const rapportData: RapportInstantaneData = await request.json();
    console.log("✅ Données reçues, structure:", Object.keys(rapportData));

    let fileBuffer: Buffer;
    let contentType: string;
    let filename: string;

    if (format === "excel") {
      console.log("📊 Génération Excel...");
      try {
        fileBuffer = await RapportGenerator.generateExcel(rapportData);
        contentType =
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
        filename = "rapport-instantane.xlsx";
        console.log("✅ Excel généré, taille:", fileBuffer.length);
      } catch (excelError) {
        console.error("❌ Erreur génération Excel:", excelError);
        throw excelError;
      }
    } else {
      console.log("📄 Génération PDF...");
      try {
        fileBuffer = await RapportGenerator.generatePDF(rapportData);
        contentType = "application/pdf";
        filename = "rapport-instantane.pdf";
        console.log("✅ PDF généré, taille:", fileBuffer.length);
      } catch (pdfError) {
        console.error("❌ Erreur génération PDF:", pdfError);
        throw pdfError;
      }
    }

    // ✅ CORRECTION : Convertir Buffer en Uint8Array
    const fileUint8Array = new Uint8Array(fileBuffer);
    console.log("🎉 Fichier prêt, envoi...");

    // Retourner le fichier
    return new Response(fileUint8Array, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-cache",
      },
    });
  } catch (error) {
    console.error("💥 ERREUR API Generer:", error);
    console.error(
      "💥 Stack:",
      error instanceof Error ? error.stack : "No stack"
    );
    return NextResponse.json(
      {
        success: false,
        error: "Erreur lors de la génération du rapport",
        details: error instanceof Error ? error.message : "Erreur inconnue",
      },
      { status: 500 }
    );
  }
}

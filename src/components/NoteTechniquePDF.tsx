// src/components/NoteTechniquePDF.tsx
import {
  Page,
  Text,
  View,
  Document,
  StyleSheet,
  Font,
} from "@react-pdf/renderer";
import { ReactElement } from "react";

// Enregistrer une police (optionnel)
Font.register({
  family: "Helvetica",
  fonts: [
    { src: "/fonts/Helvetica.ttf" },
    { src: "/fonts/Helvetica-Bold.ttf", fontWeight: "bold" },
  ],
});

const styles = StyleSheet.create({
  page: {
    flexDirection: "column",
    backgroundColor: "#FFFFFF",
    padding: 30,
    fontFamily: "Helvetica",
  },
  header: {
    marginBottom: 20,
    borderBottom: "2pt solid #1e40af",
    paddingBottom: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1e40af",
    marginBottom: 10,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 5,
    color: "#374151",
  },
  text: {
    fontSize: 12,
    marginBottom: 8,
    lineHeight: 1.4,
    color: "#4b5563",
  },
  metadata: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 15,
    padding: 10,
    backgroundColor: "#f3f4f6",
    borderRadius: 5,
  },
  metadataColumn: {
    flex: 1,
  },
  content: {
    marginTop: 20,
    padding: 15,
    border: "1pt solid #e5e7eb",
    borderRadius: 5,
  },
  footer: {
    position: "absolute",
    bottom: 30,
    left: 30,
    right: 30,
    textAlign: "center",
    fontSize: 10,
    color: "#6b7280",
    borderTop: "1pt solid #e5e7eb",
    paddingTop: 10,
  },
});

interface NoteTechniquePDFProps {
  note: {
    titre: string;
    contenu: string;
    dossier: {
      numero: string;
      objet: string;
    };
    auteur: {
      nom: string;
      prenom?: string;
    };
    dateCreation: Date;
  };
}

export function NoteTechniquePDF({
  note,
}: NoteTechniquePDFProps): ReactElement {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* En-tête */}
        <View style={styles.header}>
          <Text style={styles.title}>NOTE TECHNIQUE</Text>
          <Text style={styles.subtitle}>Gouvernorat du Maniema</Text>
        </View>

        {/* Métadonnées */}
        <View style={styles.metadata}>
          <View style={styles.metadataColumn}>
            <Text style={styles.subtitle}>Dossier</Text>
            <Text style={styles.text}>N°: {note.dossier.numero}</Text>
            <Text style={styles.text}>Objet: {note.dossier.objet}</Text>
          </View>
          <View style={styles.metadataColumn}>
            <Text style={styles.subtitle}>Informations</Text>
            <Text style={styles.text}>
              Auteur: {note.auteur.prenom || ""} {note.auteur.nom}
            </Text>
            <Text style={styles.text}>
              Date: {note.dateCreation.toLocaleDateString("fr-FR")}
            </Text>
          </View>
        </View>

        {/* Titre principal */}
        <View style={{ marginBottom: 15 }}>
          <Text style={styles.subtitle}>Titre de l'analyse</Text>
          <Text style={styles.text}>{note.titre}</Text>
        </View>

        {/* Contenu */}
        <View style={styles.content}>
          <Text style={[styles.subtitle, { marginBottom: 10 }]}>
            Analyse Technique
          </Text>
          <Text style={styles.text}>
            {note.contenu || "Aucun contenu rédigé."}
          </Text>
        </View>

        {/* Pied de page */}
        <View style={styles.footer}>
          <Text>
            Document généré le {new Date().toLocaleDateString("fr-FR")} -
            Système de Gestion du Cabinet du Gouverneur
          </Text>
        </View>
      </Page>
    </Document>
  );
}

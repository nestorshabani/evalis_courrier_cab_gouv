import nodemailer from "nodemailer";

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

// Configuration du transporteur Gmail
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: parseInt(process.env.SMTP_PORT || "587"),
  secure: false, // true pour le port 465, false pour 587
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

/**
 * Envoi d'email sécurisé
 */
export async function sendEmail(
  options: EmailOptions
): Promise<{ success: boolean; error?: string }> {
  try {
    const mailOptions = {
      from:
        process.env.EMAIL_FROM ||
        "Cabinet du Gouverneur <noreply@gouverneur.cd>",
      to: options.to,
      subject: `[Cabinet Gouverneur] ${options.subject}`,
      html: options.html,
      text: options.text || options.html.replace(/<[^>]*>/g, ""),
    };

    const info = await transporter.sendMail(mailOptions);

    console.log("📧 Email envoyé avec succès:", {
      to: options.to,
      subject: options.subject,
      messageId: info.messageId,
    });

    return { success: true };
  } catch (error) {
    console.error("❌ Erreur envoi email:", error);
    return {
      success: false,
      error: "Erreur lors de l'envoi de l'email",
    };
  }
}

/**
 * Email de réinitialisation de mot de passe
 */
export async function sendPasswordResetEmail(
  email: string,
  resetToken: string
): Promise<{ success: boolean; error?: string }> {
  const resetUrl = `${process.env.NEXTAUTH_URL}/reinitialiser-mot-de-passe?token=${resetToken}`;

  const html = `
    <!DOCTYPE html>
    <html lang="fr">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Réinitialisation de mot de passe</title>
        <style>
          body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
            line-height: 1.6; 
            color: #333; 
            margin: 0; 
            padding: 0; 
            background-color: #f9f9f9;
          }
          .container { 
            max-width: 600px; 
            margin: 0 auto; 
            background: white;
            border-radius: 10px;
            overflow: hidden;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
          }
          .header { 
            background: linear-gradient(135deg, #007FFF 0%, #0055AA 100%);
            color: white; 
            padding: 30px 20px; 
            text-align: center; 
          }
          .header h1 { 
            margin: 0; 
            font-size: 24px; 
            font-weight: 600;
          }
          .content { 
            padding: 40px 30px; 
            background: white;
          }
          .button { 
            background: #007FFF; 
            color: white; 
            padding: 14px 28px; 
            text-decoration: none; 
            border-radius: 6px; 
            display: inline-block; 
            font-weight: 500;
            font-size: 16px;
            margin: 20px 0;
            transition: background-color 0.3s;
          }
          .button:hover {
            background: #0055AA;
          }
          .footer { 
            text-align: center; 
            margin-top: 30px; 
            color: #666; 
            font-size: 12px; 
            padding: 20px;
            background: #f5f5f5;
            border-top: 1px solid #eaeaea;
          }
          .security-note {
            background: #fff3cd;
            border: 1px solid #ffeaa7;
            border-radius: 6px;
            padding: 15px;
            margin: 20px 0;
            color: #856404;
          }
          .code-block {
            background: #f8f9fa;
            border: 1px solid #e9ecef;
            border-radius: 4px;
            padding: 15px;
            margin: 15px 0;
            font-family: monospace;
            word-break: break-all;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Cabinet du Gouverneur</h1>
            <p>Nord-Maniema • République Démocratique du Congo</p>
          </div>
          
          <div class="content">
            <h2 style="margin-top: 0; color: #007FFF;">Réinitialisation de mot de passe</h2>
            
            <p>Bonjour,</p>
            
            <p>Vous avez demandé la réinitialisation de votre mot de passe pour accéder au système de gestion du Cabinet du Gouverneur.</p>
            
            <p style="text-align: center;">
              <a href="${resetUrl}" class="button" style="color: white;">
                Réinitialiser mon mot de passe
              </a>
            </p>
            
            <p>Si le bouton ne fonctionne pas, copiez et collez le lien suivant dans votre navigateur :</p>
            
            <div class="code-block">
              ${resetUrl}
            </div>
            
            <div class="security-note">
              <strong>⚠️ Important :</strong> Ce lien de réinitialisation expirera automatiquement dans <strong>1 heure</strong> pour des raisons de sécurité.
            </div>
            
            <p>Si vous n'êtes pas à l'origine de cette demande, veuillez ignorer cet email et contacter immédiatement l'administrateur système.</p>
            
            <p>Cordialement,<br>
            <strong>L'équipe technique</strong><br>
            Cabinet du Gouverneur du Maniema</p>
          </div>
          
          <div class="footer">
            <p>Cet email a été envoyé automatiquement. Merci de ne pas y répondre.</p>
            <p>Cabinet du Gouverneur du Maniema • Système sécurisé de gestion</p>
            <p>© ${new Date().getFullYear()} Tous droits réservés</p>
          </div>
        </div>
      </body>
    </html>
  `;

  return await sendEmail({
    to: email,
    subject: "Réinitialisation de votre mot de passe",
    html,
  });
}

/**
 * Email de confirmation de réinitialisation
 */
export async function sendPasswordResetConfirmation(
  email: string,
  nom: string
): Promise<{ success: boolean; error?: string }> {
  const html = `
    <!DOCTYPE html>
    <html lang="fr">
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #007FFF; color: white; padding: 20px; text-align: center; }
          .content { background: #f9f9f9; padding: 30px; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Cabinet du Gouverneur</h1>
          </div>
          <div class="content">
            <h2>Mot de passe réinitialisé avec succès</h2>
            <p>Bonjour ${nom},</p>
            <p>Votre mot de passe a été réinitialisé avec succès.</p>
            <p>Si vous n'êtes pas à l'origine de cette modification, veuillez contacter immédiatement l'administrateur système.</p>
          </div>
          <div class="footer">
            <p>Cabinet du Gouverneur du Maniema • Sécurité</p>
          </div>
        </div>
      </body>
    </html>
  `;

  return await sendEmail({
    to: email,
    subject: "Confirmation de réinitialisation de mot de passe",
    html,
  });
}

/**
 * Vérification de la configuration email
 */
export async function verifyEmailConfig(): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    await transporter.verify();
    console.log("✅ Configuration email vérifiée avec succès");
    return { success: true };
  } catch (error) {
    console.error("❌ Erreur configuration email:", error);
    return {
      success: false,
      error: "Impossible de se connecter au service email",
    };
  }
}

/**
 * Test d'envoi d'email
 */
export async function sendTestEmail(
  to: string
): Promise<{ success: boolean; error?: string }> {
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>Test d'envoi d'email</h1>
          <p>Ceci est un email de test du système du Cabinet du Gouverneur.</p>
          <p>Si vous recevez cet email, la configuration est correcte.</p>
        </div>
      </body>
    </html>
  `;

  return await sendEmail({
    to,
    subject: "Test de configuration email",
    html,
  });
}

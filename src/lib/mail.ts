const API_KEY = process.env.AKEE_RESEND_API_KEY;
const FROM = process.env.AKEE_MAIL_FROM ?? "Akeemarket <no-reply@akeemarket.com>";
const BASE_URL = (process.env.AKEE_NEXT_PUBLIC_URL ?? "http://localhost:3000").replace(/\/$/, "");

type Mail = { to: string; subject: string; text: string; html: string };
export type MailResult = { sent: boolean; demo: boolean };

function layout(title: string, body: string) {
  return `<!doctype html><html lang="fr"><body style="margin:0;background:#f5f7fa;padding:24px;font-family:Inter,Segoe UI,Arial,sans-serif;color:#1a1a1a">
  <div style="max-width:520px;margin:0 auto;background:#fff;border-radius:14px;padding:28px">
    <p style="margin:0 0 6px;font-size:13px;letter-spacing:.16em;text-transform:uppercase;color:#64748b">Akeemarket</p>
    <h1 style="margin:0 0 16px;font-size:20px">${title}</h1>
    ${body}
    <p style="margin:24px 0 0;font-size:12px;color:#94a3b8">Achetez malin, vendez librement.</p>
  </div>
</body></html>`;
}

function button(label: string, href: string) {
  return `<p style="margin:18px 0"><a href="${href}" style="display:inline-block;background:#0F4C81;color:#fff;text-decoration:none;padding:12px 18px;border-radius:10px;font-weight:600">${label}</a></p>`;
}

function greeting(name: string): string {
  return `<p style="margin:0 0 12px">Bonjour ${name},</p>`;
}

/**
 * Send one email with Resend when AKEE_RESEND_API_KEY is set.
 * Without a key nothing leaves the server: the message goes to the log with a
 * `[mail:demo]` tag, and the caller can still show the link on screen.
 */
export async function sendMail(mail: Mail): Promise<MailResult> {
  if (!API_KEY) {
    console.log(`[mail:demo] to=${mail.to} subject="${mail.subject}"\n${mail.text}`);
    return { sent: false, demo: true };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: [mail.to], subject: mail.subject, text: mail.text, html: mail.html }),
    });
    if (!res.ok) {
      console.error(`[mail] Resend a refusé l'envoi (${res.status}) : ${await res.text()}`);
      return { sent: false, demo: false };
    }
    return { sent: true, demo: false };
  } catch (error) {
    console.error("[mail] envoi impossible :", error);
    return { sent: false, demo: false };
  }
}

export async function sendVerificationEmail(to: string, name: string, token: string) {
  const link = `${BASE_URL}/verify-email?token=${token}`;
  return sendMail({
    to,
    subject: "Confirmez votre adresse email",
    text: `Bonjour ${name},\n\nConfirmez votre adresse pour activer votre compte : ${link}\n\nCe lien reste valable tant que votre adresse n'est pas confirmée.`,
    html: layout(
      "Confirmez votre adresse",
      `${greeting(name)}<p style="margin:0">Cliquez sur le bouton pour activer votre compte Akeemarket.</p>${button("Confirmer mon adresse", link)}<p style="margin:0;font-size:12px;color:#64748b">Si vous n'avez pas créé de compte, ignorez cet email.</p>`
    ),
  });
}

export async function sendPasswordResetEmail(to: string, name: string, token: string) {
  const link = `${BASE_URL}/reset-password?token=${token}`;
  return sendMail({
    to,
    subject: "Réinitialisation de votre mot de passe",
    text: `Bonjour ${name},\n\nChoisissez un nouveau mot de passe ici : ${link}\n\nCe lien expire dans 1 heure.`,
    html: layout(
      "Nouveau mot de passe",
      `${greeting(name)}<p style="margin:0">Vous avez demandé à changer votre mot de passe.</p>${button("Choisir un nouveau mot de passe", link)}<p style="margin:0;font-size:12px;color:#64748b">Le lien expire dans 1 heure. Si vous n'êtes pas à l'origine de la demande, ignorez cet email.</p>`
    ),
  });
}

export async function sendOrderPaidEmail(to: string, name: string, orderNumber: string, total: string) {
  return sendMail({
    to,
    subject: `Commande ${orderNumber} payée`,
    text: `Bonjour ${name},\n\nVotre paiement de ${total} pour la commande ${orderNumber} est confirmé. Le vendeur prépare l'expédition.\n\nSuivez votre commande depuis votre compte.`,
    html: layout(
      `Commande ${orderNumber} payée`,
      `${greeting(name)}<p style="margin:0">Votre paiement de <strong>${total}</strong> est confirmé. Le vendeur prépare votre colis.</p>${button("Suivre ma commande", `${BASE_URL}/account/orders`)}`
    ),
  });
}

export async function sendOrderShippedEmail(to: string, name: string, orderNumber: string, carrier: string | null, tracking: string | null) {
  const suivi = tracking ? ` Transporteur : ${carrier ?? "non précisé"} · numéro : ${tracking}.` : "";
  return sendMail({
    to,
    subject: `Commande ${orderNumber} expédiée`,
    text: `Bonjour ${name},\n\nVotre commande ${orderNumber} est en route.${suivi}\n\nSuivez votre commande depuis votre compte.`,
    html: layout(
      `Commande ${orderNumber} expédiée`,
      `${greeting(name)}<p style="margin:0">Votre commande est en route.${suivi}</p>${button("Suivre ma commande", `${BASE_URL}/account/orders`)}`
    ),
  });
}

export async function sendOrderRefundedEmail(to: string, name: string, orderNumber: string, total: string) {
  return sendMail({
    to,
    subject: `Remboursement de ${total} — ${orderNumber}`,
    text: `Bonjour ${name},\n\nLa commande ${orderNumber} est remboursée : ${total} vous seront rendus sur votre moyen de paiement.\n\nLe vendeur a été prévenu.`,
    html: layout(
      "Commande remboursée",
      `${greeting(name)}<p style="margin:0">La commande <strong>${orderNumber}</strong> est remboursée : <strong>${total}</strong> vous seront rendus sur votre moyen de paiement.</p>${button("Voir ma commande", `${BASE_URL}/account/orders`)}`
    ),
  });
}

// Sends the verification code. Provider is chosen from your .env:
//   0. Gmail API (GMAIL_REFRESH_TOKEN + GMAIL_USER + GOOGLE_CLIENT_ID/SECRET) -> your own Gmail over HTTPS, works on Render free
//   1. Brevo (BREVO_API_KEY + BREVO_SENDER_EMAIL) -> HTTPS API, use this when deployed
//   2. Gmail (GMAIL_USER + GMAIL_APP_PASSWORD)    -> SMTP, fine locally, blocked on Render free
//   3. Resend (RESEND_API_KEY)                    -> HTTPS API, needs a verified domain
//   4. none of them                               -> the code is printed in the server terminal (dev)
import nodemailer from "nodemailer";
import { OAuth2Client } from "google-auth-library";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

let gmail; // created once, on first use
const gmailTransport = () =>
  (gmail ||= nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD.replace(/\s+/g, "") }, // app passwords are shown with spaces
  }));

// Gmail API over HTTPS (not SMTP), so hosts that block SMTP ports still work.
let oauth;
async function sendViaGmailApi({ to, subject, text, html }) {
  oauth ||= new OAuth2Client(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET);
  oauth.setCredentials({ refresh_token: process.env.GMAIL_REFRESH_TOKEN });
  const { token } = await oauth.getAccessToken();
  // Let nodemailer build the MIME message; Gmail wants it base64url-encoded.
  const composer = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: "unix" });
  const info = await composer.sendMail({ from: `Folio <${process.env.GMAIL_USER}>`, to, subject, text, html });
  const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ raw: info.message.toString("base64url") }),
  });
  if (!res.ok) throw new Error(`Gmail API ${res.status}: ${await res.text()}`);
}

export async function sendOtpEmail(to, name, code) {
  const subject = `${code} is your Folio verification code`;
  const text = `Your Folio verification code is ${code}. It expires in 10 minutes.`;
  const html = `<div style="font-family:Georgia,serif;background:#faf9f5;padding:36px;color:#293f33">
    <h2 style="font-weight:500;margin:0 0 14px">Welcome to folio<span style="color:#a18644">.</span></h2>
    <p>Hi ${esc(name)}, here is your verification code:</p>
    <p style="font-size:34px;letter-spacing:8px;margin:18px 0;color:#243e30"><strong>${code}</strong></p>
    <p style="color:#485541">It expires in 10 minutes. If you didn't create an account, you can ignore this email.</p></div>`;

  if (process.env.GMAIL_REFRESH_TOKEN && process.env.GMAIL_USER && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    await sendViaGmailApi({ to, subject, text, html });
    return;
  }
  // Brevo over HTTPS: works on hosts that block SMTP (e.g. Render's free plan). Needs a verified sender address.
  if (process.env.BREVO_API_KEY) {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": process.env.BREVO_API_KEY, "Content-Type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        sender: { name: "Folio", email: process.env.BREVO_SENDER_EMAIL },
        to: [{ email: to, name }],
        subject,
        htmlContent: html,
        textContent: text,
      }),
    });
    if (!res.ok) throw new Error(`Brevo ${res.status}: ${await res.text()}`);
    return;
  }
  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
    await gmailTransport().sendMail({ from: `Folio <${process.env.GMAIL_USER}>`, to, subject, text, html });
    return;
  }
  if (process.env.RESEND_API_KEY) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.MAIL_FROM || "Folio <onboarding@resend.dev>", to: [to], subject, html, text }),
    });
    if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
    return;
  }
  console.log(`\n[DEV] Verification code for ${to}: ${code}\n`);
}

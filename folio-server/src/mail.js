// Sends the verification code. Provider is chosen from your .env:
//   1. Gmail (GMAIL_USER + GMAIL_APP_PASSWORD)  -> SMTP via your own Gmail account
//   2. Resend (RESEND_API_KEY)                  -> HTTPS API
//   3. neither                                  -> the code is printed in the server terminal (dev)
import nodemailer from "nodemailer";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

let gmail; // created once, on first use
const gmailTransport = () =>
  (gmail ||= nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD.replace(/\s+/g, "") }, // app passwords are shown with spaces
  }));

export async function sendOtpEmail(to, name, code) {
  const subject = `${code} is your Folio verification code`;
  const text = `Your Folio verification code is ${code}. It expires in 10 minutes.`;
  const html = `<div style="font-family:Georgia,serif;background:#faf9f5;padding:36px;color:#293f33">
    <h2 style="font-weight:500;margin:0 0 14px">Welcome to folio<span style="color:#a18644">.</span></h2>
    <p>Hi ${esc(name)}, here is your verification code:</p>
    <p style="font-size:34px;letter-spacing:8px;margin:18px 0;color:#243e30"><strong>${code}</strong></p>
    <p style="color:#485541">It expires in 10 minutes. If you didn't create an account, you can ignore this email.</p></div>`;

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

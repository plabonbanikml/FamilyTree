import "server-only";
import nodemailer from "nodemailer";

export function emailDeliveryConfigured() {
  return Boolean(process.env.AUTH_SMTP_HOST && process.env.AUTH_SMTP_FROM);
}

export async function sendAuthCode({ email, otp, type }) {
  if (!emailDeliveryConfigured()) throw new Error("Authentication email delivery is not configured");
  const port = Number(process.env.AUTH_SMTP_PORT || 587);
  const transport = nodemailer.createTransport({
    host: process.env.AUTH_SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: port !== 465 && Boolean(process.env.AUTH_SMTP_USER && process.env.AUTH_SMTP_PASSWORD),
    auth: process.env.AUTH_SMTP_USER && process.env.AUTH_SMTP_PASSWORD
      ? { user: process.env.AUTH_SMTP_USER, pass: process.env.AUTH_SMTP_PASSWORD }
      : undefined,
  });
  const subject = type === "forget-password"
    ? "FamilyTree password reset code / পাসওয়ার্ড পরিবর্তনের কোড"
    : "FamilyTree email verification code / ইমেইল যাচাইয়ের কোড";
  await transport.sendMail({
    from: process.env.AUTH_SMTP_FROM,
    to: email,
    subject,
    text: `Your FamilyTree code is ${otp}. It expires in 5 minutes.\nআপনার FamilyTree কোড ${otp}। এর মেয়াদ ৫ মিনিট।\n\nIf you did not request this, ignore this message.\nআপনি অনুরোধ না করলে বার্তাটি উপেক্ষা করুন।`,
  });
}

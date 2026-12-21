/**
 * EmailJS identifiers. These are public by design (they ship to the browser either way).
 * Protect the account by enabling "Allowed origins" (domain allowlist) in the EmailJS dashboard.
 * Override per environment with VITE_EMAILJS_* variables in a .env file (see .env.example).
 */
export const EMAILJS = {
  serviceId: import.meta.env.VITE_EMAILJS_SERVICE_ID || "service_79xgi4g",
  templateId: import.meta.env.VITE_EMAILJS_TEMPLATE_ID || "template_ndpym8n",
  publicKey: import.meta.env.VITE_EMAILJS_PUBLIC_KEY || "ExW80OORVvMA2fXy0",
};

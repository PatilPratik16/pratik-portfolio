/** Contact form rules, shared by the form (sections/Contact.jsx) and the server (netlify/lib/contactHandler.js). */
export const EMAIL_RE = /^[^\s@,;<>()"]+@[^\s@,;<>()"]+\.[^\s@,;<>()"]{2,}$/;
export const SUBJECTS = ["Job opportunity", "Freelance project", "Collaboration", "Just saying hi"];
export const LIMITS = { name: 100, email: 254, message: 5000 };

const text = (v) => (typeof v === "string" ? v.trim() : "");

/** Trimmed copy of the submitted fields; anything that isn't a string becomes "". */
export function cleanContact(v) {
  return {
    // One line only: the name ends up in the email's subject
    name: text(v?.name).replace(/\s+/g, " "),
    email: text(v?.email),
    subject: text(v?.subject),
    message: text(v?.message),
  };
}

/** Error message per invalid field; empty when everything is fine. */
export function validateContact(values) {
  const v = cleanContact(values);
  const e = {};
  if (v.name.length < 2) e.name = "Please enter your name.";
  else if (v.name.length > LIMITS.name) e.name = `Please keep your name under ${LIMITS.name} characters.`;
  if (!EMAIL_RE.test(v.email) || v.email.length > LIMITS.email) e.email = "Please enter a valid email.";
  if (!SUBJECTS.includes(v.subject)) e.subject = "Please pick a subject.";
  if (v.message.length < 10) e.message = "A few more words, please (10+ characters).";
  else if (v.message.length > LIMITS.message) e.message = `Please keep it under ${LIMITS.message} characters.`;
  return e;
}

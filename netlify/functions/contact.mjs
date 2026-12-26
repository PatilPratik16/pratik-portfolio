import { handleContact } from "../lib/contactHandler.js";
import { createDb } from "../lib/db.js";
import { sendEmail } from "../lib/emailjs.js";

export default (req, context) =>
  handleContact(req, { ip: context.ip, getDb: createDb, sendEmail, env: process.env });

export const config = {
  path: "/api/contact",
  // Second line of defence, for when the database (which counts attempts per IP) is down
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ["ip", "domain"] },
};

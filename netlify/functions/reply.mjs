import { createDb } from "../lib/db.js";
import { sendEmail } from "../lib/emailjs.js";
import { handleReply } from "../lib/replyHandler.js";

export default (req) => handleReply(req, { getDb: createDb, sendEmail, env: process.env });

export const config = {
  path: "/api/reply",
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] },
};

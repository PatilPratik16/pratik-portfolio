import { loadEnv } from "vite";

const ROUTES = {
  "/api/contact": "/netlify/functions/contact.mjs",
  "/api/reply": "/netlify/functions/reply.mjs",
};

/** Runs the Netlify Functions inside `npm run dev`, with the variables from .env. Not used in production. */
export default function devFunctions() {
  return {
    name: "dev-netlify-functions",
    apply: "serve",
    configureServer(server) {
      const env = loadEnv(server.config.mode, server.config.envDir, "");
      for (const [key, value] of Object.entries(env)) process.env[key] ??= value;

      server.middlewares.use(async (req, res, next) => {
        const file = ROUTES[req.url.split("?")[0]];
        if (!file) return next();
        try {
          const chunks = [];
          for await (const chunk of req) chunks.push(chunk);
          const request = new Request(new URL(req.url, "http://localhost"), {
            method: req.method,
            headers: Object.entries(req.headers).filter(([, v]) => typeof v === "string"),
            body: chunks.length && !["GET", "HEAD"].includes(req.method) ? Buffer.concat(chunks) : undefined,
          });
          const { default: handler } = await server.ssrLoadModule(file);
          const response = await handler(request, { ip: req.socket.remoteAddress });
          res.statusCode = response.status;
          response.headers.forEach((value, key) => res.setHeader(key, value));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (err) {
          next(err);
        }
      });
    },
  };
}

// Production server (Railway): serves the built app and forwards /api to the backend,
// so the browser sees one origin and the session cookie stays first-party.
import express from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const backend = process.env.BACKEND_URL;
if (!backend) throw new Error("Set BACKEND_URL to the API service URL");

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use("/api", createProxyMiddleware({ target: backend, changeOrigin: true, pathRewrite: (p) => `/api${p}`, xfwd: true }));
app.use(express.static(path.join(dir, "dist"), { maxAge: "1h", index: false }));
app.get("*", (_req, res) => res.sendFile(path.join(dir, "dist", "index.html")));
app.listen(Number(process.env.PORT ?? 8080), () => console.log("Matchline web on", process.env.PORT ?? 8080));

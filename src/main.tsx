
  import { createRoot } from "react-dom/client";
  import App from "./app/App.tsx";
  import "./styles/index.css";
  import { bootstrapApi } from "./app/api/sync";

  // After a new release, an open tab may ask for a file that no longer exists: reload to get the new
  // version, at most once a minute so a real outage can't cause a reload loop.
  window.addEventListener("vite:preloadError", (e) => {
    try { const last = Number(sessionStorage.getItem("ml-reloaded-at") ?? 0); if (Date.now() - last < 60_000) return; sessionStorage.setItem("ml-reloaded-at", String(Date.now())); } catch { return; }
    e.preventDefault(); window.location.reload();
  });

  // In API mode, restore the session and load the user's data before the first render.
  bootstrapApi().finally(() => createRoot(document.getElementById("root")!).render(<App />));
  
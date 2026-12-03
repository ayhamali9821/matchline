
  import { createRoot } from "react-dom/client";
  import App from "./app/App.tsx";
  import "./styles/index.css";
  import { bootstrapApi } from "./app/api/sync";

  // In API mode, restore the session and load the user's data before the first render.
  bootstrapApi().finally(() => createRoot(document.getElementById("root")!).render(<App />));
  

  import { createRoot } from "react-dom/client";
  import App from "./app/App.tsx";
  import "./styles/index.css";
  import { bootstrapApi } from "./app/api/sync";

  void bootstrapApi();

  createRoot(document.getElementById("root")!).render(<App />);
  
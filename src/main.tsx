import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import AppErrorBoundary from "./components/AppErrorBoundary.tsx";
import { initializeGlobalErrorLogging } from "./lib/logger";
import { removeStaticSeoDefaults } from "./lib/seoDefaults";

initializeGlobalErrorLogging();
removeStaticSeoDefaults();

createRoot(document.getElementById("root")!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>,
);

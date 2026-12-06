import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import "./services/installPrompt.js";
import { registerServiceWorker } from "./services/registerServiceWorker.js";

registerServiceWorker();

createRoot(document.getElementById("root")!).render(<App />);

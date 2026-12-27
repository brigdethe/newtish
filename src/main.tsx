import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { App } from "./App";
import "./styles/base.css";
import "./styles/type.css";

const root = document.getElementById("root")!;
const app = <StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>;

// Built pages arrive already filled in (see scripts/prerender.mjs); in development the page starts empty.
if (root.hasChildNodes()) hydrateRoot(root, app);
else createRoot(root).render(app);

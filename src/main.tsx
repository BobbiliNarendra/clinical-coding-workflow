import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";

// Printing: expand every collapsed section so nothing is left off the page,
// then put them back as they were (print styles are in index.css).
let expanded: HTMLDetailsElement[] = [];
window.addEventListener("beforeprint", () => {
  expanded = [...document.querySelectorAll<HTMLDetailsElement>("details:not([open])")];
  expanded.forEach((d) => (d.open = true));
});
window.addEventListener("afterprint", () => {
  expanded.forEach((d) => (d.open = false));
  expanded = [];
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

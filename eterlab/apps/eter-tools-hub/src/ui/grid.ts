// Renderizado de la grilla de apps
import { APPS } from "../core/apps";

export function renderGrid(showLabs: boolean) {
  const grid = document.getElementById("grid");
  if (!grid) return;
  grid.innerHTML = "";
  APPS.forEach((app) => {
    if (!showLabs && app.type === "lab") return;
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      ${app.type === "lab" ? `<div class="beta">LAB</div>` : ""}
      <div class="head">
        <div class="title">${app.title}</div>
        <div class="tag">${app.tag}</div>
      </div>
      <div class="body">
        <div class="desc">${app.desc}</div>
        <div class="meta">
          ${app.meta.map((m) => `<span>${m}</span>`).join("")}
        </div>
      </div>
      <div class="actions">
        <a class="btn primary" href="${app.href}">Open</a>
        <a class="btn" href="${app.href}" target="_blank">New tab</a>
      </div>
    `;
    grid.appendChild(card);
  });
}

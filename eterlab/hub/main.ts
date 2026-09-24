import "./hub.css";
import { el } from "@shared/dom/el";
import { APPS, type AppEntry } from "./apps";

function appCard({ slug, title, description, tags }: AppEntry): HTMLElement {
  return el(
    "article",
    { class: "card" },
    el("h2", { class: "card-title" }, `ETER • ${title}`),
    el("p", { class: "card-desc" }, description),
    el("div", { class: "tags" }, ...tags.map((tag) => el("span", { class: "tag" }, tag))),
    el("a", { class: "btn", href: `apps/${slug}/index.html` }, "Abrir"),
  );
}

document.getElementById("grid")?.append(...APPS.map(appCard));

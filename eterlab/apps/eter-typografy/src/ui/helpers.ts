// ── Helpers UI ──

export function addSlider(
  container: HTMLElement,
  cfg: {
    label: string;
    min: number;
    max: number;
    step: number;
    get: () => number;
    set: (v: number) => void;
    fmt?: (v: number) => string;
  },
): void {
  const { label, min, max, step, get, set, fmt = (v) => v.toFixed(2) } = cfg;
  const wrap = document.createElement("div");
  wrap.className = "slider";

  const meta = document.createElement("div");
  meta.className = "meta";

  const k = document.createElement("div");
  k.className = "k";
  k.textContent = label;

  const v = document.createElement("div");
  v.className = "v";
  v.textContent = fmt(get());

  meta.append(k, v);

  const r = document.createElement("input");
  r.type = "range";
  r.min = String(min);
  r.max = String(max);
  r.step = String(step);
  r.value = String(get());
  r.oninput = () => {
    set(parseFloat(r.value));
    v.textContent = fmt(get());
  };

  wrap.append(meta, r);
  container.appendChild(wrap);
}

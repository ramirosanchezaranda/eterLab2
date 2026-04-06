// ── Helpers de UI ──

export interface SliderConfig<T> {
  label: string;
  tip?: string;
  min: number;
  max: number;
  step: number;
  get: () => T;
  set: (v: T) => void;
  fmt?: (v: T) => string;
}

export function addSlider(container: HTMLElement, cfg: SliderConfig<number>): void {
  const { label, tip, min, max, step, get, set, fmt = (v) => v.toFixed(3) } = cfg;

  const wrap = document.createElement("div");
  wrap.className = "slider";

  const meta = document.createElement("div");
  meta.className = "meta";

  const k = document.createElement("div");
  k.className = "k";
  k.textContent = label;
  k.title = tip || "";

  const v = document.createElement("div");
  v.className = "v";
  v.textContent = fmt(get());
  v.title = tip || "";

  meta.append(k, v);

  const r = document.createElement("input");
  r.type = "range";
  r.min = String(min);
  r.max = String(max);
  r.step = String(step);
  r.value = String(get());
  r.title = tip || "";
  r.oninput = () => {
    set(parseFloat(r.value));
    v.textContent = fmt(get());
  };

  wrap.append(meta, r);
  container.appendChild(wrap);
}

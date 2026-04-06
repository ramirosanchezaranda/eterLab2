// ── Text sprite utility ──

import * as THREE from "three";
import { renderer } from "./scene";

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.max(0, Math.min(r, Math.min(w, h) * 0.5));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function createTextSprite(
  opts?: Partial<{
    text: string;
    color: string;
    fontPx: number;
    padding: number;
    radius: number;
    bgAlpha: number;
  }>,
) {
  const o = {
    text: opts?.text ?? "Liquid Glass",
    color: opts?.color ?? "#ffffff",
    fontPx: opts?.fontPx ?? 64,
    padding: opts?.padding ?? 36,
    radius: opts?.radius ?? 44,
    bgAlpha: opts?.bgAlpha ?? 0.0,
  };

  const cnv = document.createElement("canvas");
  const ctx = cnv.getContext("2d")!;

  function redraw(): void {
    const font = `600 ${o.fontPx}px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial`;
    ctx.font = font;
    const metrics = ctx.measureText(o.text);
    const textW = Math.ceil(metrics.width);
    const textH = Math.ceil(o.fontPx * 1.2);

    cnv.width = textW + o.padding * 2;
    cnv.height = textH + o.padding * 2;

    ctx.clearRect(0, 0, cnv.width, cnv.height);
    ctx.font = font;
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";

    if (o.bgAlpha > 0) {
      ctx.save();
      ctx.globalAlpha = o.bgAlpha;
      ctx.fillStyle = "#000000";
      drawRoundedRect(ctx, 0, 0, cnv.width, cnv.height, o.radius);
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = o.color;
    ctx.fillText(o.text, cnv.width / 2, cnv.height / 2);
    texture.needsUpdate = true;

    const aspect = cnv.width / cnv.height;
    sprite.scale.set(1.6 * aspect, 1.6, 1);
  }

  const texture = new THREE.CanvasTexture(cnv);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const mat = new THREE.SpriteMaterial({ map: texture, transparent: true });
  const sprite = new THREE.Sprite(mat);

  sprite.name = "Text";
  sprite.userData._rootSelectable = true;
  sprite.userData.visible = true;
  sprite.userData.locked = false;
  sprite.userData._isTextSprite = true;

  sprite.userData._textState = o;
  sprite.userData._redraw = redraw;

  redraw();
  return sprite;
}

// @ts-nocheck — TODO: remove (needs Three.js type guards)
// eter-2design — Render loop (setTogglesAndParams + frame)
// ---------------------------------------------------------

import { state } from "../state/defaults";
import { canvas, fpsEl, statusEl } from "../ui/dom";
import { lastW, lastH, resetResizeCache } from "../ui/buttons";
import {
  gl,
  bindQuad,
  set1f,
  U,
  progFX,
  progBlit,
  progBloomExtract,
  progDown2x,
  progKawase,
  progFinal,
  progTAA,
  progPresent,
  uTexFX,
  uPrevFX,
  uResFX,
  uTimeFX,
  uMouseFX,
  uImgAspectFX,
  uViewAspectFX,
  uTexBlit,
  uBloomSrc,
  uBloomRes,
  uBloomThr,
  uBloomKnee,
  uDownSrc,
  uDownResSrc,
  uBlurSrc,
  uBlurRes,
  uBlurOffset,
  uFinalSim,
  uFinalB0,
  uFinalB1,
  uFinalB2,
  uFinalB3,
  uFinalB4,
  uFinalRes,
  uFinalTime,
  uFinalFrame,
  MAX_RT,
} from "../core/renderer";
import {
  texSrc,
  texPing,
  texPong,
  fbo,
  BLOOM_MIPS,
  bloomA,
  bloomB,
  bloomSizes,
  fboBloom,
  texFinalA,
  texFinalB,
  fboFinal,
  texTaaA,
  texTaaB,
  pingIsA,
  finalIsA,
  taaIsA,
  requestHistoryClear,
  srcW,
  srcH,
  lockRenderToImage,
  fitToMax,
  allocRT,
  allocBloomTargets,
  clearHistory,
  swapPing,
  swapFinal,
  swapTaa,
  resetHistoryClearFlag,
} from "../core/textures";

// ---- Resize cache (synced from buttons module) ----
let _lastW = 0;
let _lastH = 0;

// ---- setTogglesAndParams ----
function setTogglesAndParams() {
  // toggles base
  set1f(progFX, "fx_stippling", state.toggles.stippling ? 1.0 : 0.0);
  set1f(progFX, "fx_dots", state.toggles.dots ? 1.0 : 0.0);
  set1f(progFX, "fx_patterns", state.toggles.patterns ? 1.0 : 0.0);
  set1f(progFX, "fx_edge", state.toggles.edge ? 1.0 : 0.0);
  set1f(progFX, "fx_distort", state.toggles.distort ? 1.0 : 0.0);
  set1f(progFX, "fx_displace", state.toggles.displace ? 1.0 : 0.0);
  set1f(progFX, "fx_dither", state.toggles.dither ? 1.0 : 0.0);
  set1f(progFX, "fx_recolor", state.toggles.recolor ? 1.0 : 0.0);
  set1f(progFX, "fx_crt", state.toggles.crt ? 1.0 : 0.0);
  set1f(progFX, "fx_ascii", state.toggles.ascii ? 1.0 : 0.0);

  // toggles advanced
  set1f(progFX, "fx_feedback", state.toggles.feedback ? 1.0 : 0.0);
  set1f(progFX, "fx_curl", state.toggles.curl ? 1.0 : 0.0);
  set1f(progFX, "fx_advect", state.toggles.advect ? 1.0 : 0.0);
  set1f(progFX, "fx_halftone", state.toggles.halftone ? 1.0 : 0.0);
  set1f(progFX, "fx_film", state.toggles.film ? 1.0 : 0.0);
  set1f(progFX, "fx_ca", state.toggles.ca ? 1.0 : 0.0);
  set1f(progFX, "fx_bloom", state.toggles.bloom ? 1.0 : 0.0);
  set1f(progFX, "fx_portal", state.toggles.portal ? 1.0 : 0.0);
  set1f(progFX, "fx_refract", state.toggles.refract ? 1.0 : 0.0);
  set1f(progFX, "fx_glitch", state.toggles.glitch ? 1.0 : 0.0);
  set1f(progFX, "fx_analog", state.toggles.analog ? 1.0 : 0.0);

  // params global
  set1f(progFX, "p_quality", state.params.quality);
  set1f(progFX, "p_intensity", state.params.intensity);
  set1f(progFX, "p_scale", state.params.scale);

  // base shared
  set1f(progFX, "p_threshold", state.params.threshold);
  set1f(progFX, "p_noise", state.params.noise);
  set1f(progFX, "p_warp", state.params.warp);
  set1f(progFX, "p_dotSize", state.params.dotSize);
  set1f(progFX, "p_palette", state.params.palette);
  set1f(progFX, "p_scan", state.params.scan);
  set1f(progFX, "p_pixel", state.params.pixel);

  // advanced params
  set1f(progFX, "fb_decay", state.params.fb_decay);
  set1f(progFX, "fb_mix", state.params.fb_mix);
  set1f(progFX, "fb_smear", state.params.fb_smear);

  set1f(progFX, "curl_strength", state.params.curl_strength);
  set1f(progFX, "curl_scale", state.params.curl_scale);
  set1f(progFX, "curl_speed", state.params.curl_speed);

  set1f(progFX, "adv_strength", state.params.adv_strength);
  set1f(progFX, "adv_detail", state.params.adv_detail);

  set1f(progFX, "ht_size", state.params.ht_size);
  set1f(progFX, "ht_amount", state.params.ht_amount);
  set1f(progFX, "ht_temporal", state.params.ht_temporal);

  set1f(progFX, "film_grain", state.params.film_grain);
  set1f(progFX, "film_vignette", state.params.film_vignette);
  set1f(progFX, "film_gate", state.params.film_gate);

  set1f(progFX, "double_amount", state.params.double_amount);
  set1f(progFX, "motion_x", state.params.motion_x);
  set1f(progFX, "motion_y", state.params.motion_y);

  set1f(progFX, "ca_amount", state.params.ca_amount);
  set1f(progFX, "soft_amount", state.params.soft_amount);

  set1f(progFX, "bloom_thr", state.params.bloom_thr);
  set1f(progFX, "bloom_int", state.params.bloom_int);
  set1f(progFX, "bloom_rad", state.params.bloom_rad);

  set1f(progFX, "portal_int", state.params.portal_int);
  set1f(progFX, "portal_scale", state.params.portal_scale);

  set1f(progFX, "refr_strength", state.params.refr_strength);
  set1f(progFX, "refr_blur", state.params.refr_blur);

  set1f(progFX, "glitch_amt", state.params.glitch_amt);
  set1f(progFX, "glitch_rate", state.params.glitch_rate);
}

// ---- Timeline ----
let simTime = 0;
let frameCount = 0;
let lastNow = performance.now();
let fpsAcc = 0;
let fpsN = 0;
let fpsLast = performance.now();

// ---- Resize ----
export function resize() {
  let w: number, h: number;
  if (lockRenderToImage && srcW > 0 && srcH > 0) {
    const fit = fitToMax(srcW, srcH, MAX_RT);
    w = fit.w;
    h = fit.h;
  } else {
    const q = state.params.quality || 1.0;
    const dpr = Math.max(0.5, Math.min(3.0, (window.devicePixelRatio || 1) * q));
    w = Math.floor(canvas.clientWidth * dpr);
    h = Math.floor(canvas.clientHeight * dpr);
  }

  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  if (w !== _lastW || h !== _lastH) {
    _lastW = w;
    _lastH = h;
    gl.viewport(0, 0, w, h);
    allocRT(texPing, w, h);
    allocRT(texPong, w, h);
    allocRT(texFinalA, w, h);
    allocRT(texFinalB, w, h);
    allocRT(texTaaA, w, h);
    allocRT(texTaaB, w, h);
    allocBloomTargets(w, h);

    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.clearColor(0, 0, 0, 1);
    for (const tex of [texPing, texPong, texFinalA, texFinalB, texTaaA, texTaaB]) {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  if (statusEl) statusEl.textContent = `WebGL: OK | ${canvas.width}×${canvas.height}`;
}

// ---- Frame ----
function frame(_t: number) {
  resize();
  if (requestHistoryClear) {
    clearHistory();
    resetHistoryClearFlag();
  }

  const now = performance.now();
  let dt = (now - lastNow) / 1000;
  dt = Math.max(1.0 / 240.0, Math.min(0.05, dt));
  lastNow = now;

  if (!state.paused) simTime += dt;

  fpsAcc += 1 / dt;
  fpsN++;
  if (now - fpsLast > 350) {
    if (fpsEl) fpsEl.textContent = `${Math.round(fpsAcc / fpsN)} fps`;
    fpsAcc = 0;
    fpsN = 0;
    fpsLast = now;
  }

  const time = simTime;
  frameCount++;

  const texOut = pingIsA ? texPing : texPong;
  const texPrev = pingIsA ? texPong : texPing;

  // PASS 1: FX → texOut
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texOut, 0);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);

  bindQuad(progFX);

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texSrc);
  gl.uniform1i(uTexFX, 0);

  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, texPrev);
  gl.uniform1i(uPrevFX, 1);

  gl.uniform2f(uResFX, canvas.width, canvas.height);
  gl.uniform1f(uImgAspectFX, srcW / srcH);
  gl.uniform1f(uViewAspectFX, canvas.width / canvas.height);
  gl.uniform1f(uTimeFX, time);
  gl.uniform2f(uMouseFX, state.mouse[0], state.mouse[1]);

  setTogglesAndParams();
  gl.drawArrays(gl.TRIANGLES, 0, 6);

  // PASS 2+: Bloom pipeline
  const bloomOn = !!state.toggles.bloom;
  const filmOn = !!state.toggles.film;
  const caOn = !!state.toggles.ca;

  if (bloomOn) {
    // 2.1 Extract → bloomA[0]
    gl.bindFramebuffer(gl.FRAMEBUFFER, fboBloom);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, bloomA[0], 0);
    gl.viewport(0, 0, bloomSizes[0].w, bloomSizes[0].h);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);

    bindQuad(progBloomExtract);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texOut);
    gl.uniform1i(uBloomSrc, 0);
    gl.uniform2f(uBloomRes, bloomSizes[0].w, bloomSizes[0].h);

    const knee = 0.35 + state.params.intensity * 0.2;
    gl.uniform1f(uBloomThr, state.params.bloom_thr);
    gl.uniform1f(uBloomKnee, knee);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // 2.2 Downsample chain
    for (let i = 1; i < BLOOM_MIPS; i++) {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, bloomA[i], 0);
      gl.viewport(0, 0, bloomSizes[i].w, bloomSizes[i].h);
      gl.clear(gl.COLOR_BUFFER_BIT);

      bindQuad(progDown2x);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, bloomA[i - 1]);
      gl.uniform1i(uDownSrc, 0);
      gl.uniform2f(uDownResSrc, bloomSizes[i - 1].w, bloomSizes[i - 1].h);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    // 2.3 Kawase blur (2 iterations per mip)
    for (let i = 0; i < BLOOM_MIPS; i++) {
      // A → B
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, bloomB[i], 0);
      gl.viewport(0, 0, bloomSizes[i].w, bloomSizes[i].h);
      gl.clear(gl.COLOR_BUFFER_BIT);

      bindQuad(progKawase);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, bloomA[i]);
      gl.uniform1i(uBlurSrc, 0);
      gl.uniform2f(uBlurRes, bloomSizes[i].w, bloomSizes[i].h);
      const off1 = state.params.bloom_rad * (1.0 + i * 0.85);
      gl.uniform1f(uBlurOffset, off1);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      // B → A
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, bloomA[i], 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, bloomB[i]);
      const off2 = state.params.bloom_rad * (2.0 + i * 1.1);
      gl.uniform1f(uBlurOffset, off2);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
  }

  // 2.4 FINAL → curFinal
  const curFinal = finalIsA ? texFinalA : texFinalB;

  gl.bindFramebuffer(gl.FRAMEBUFFER, fboFinal);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, curFinal, 0);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clear(gl.COLOR_BUFFER_BIT);

  bindQuad(progFinal);

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texOut);
  gl.uniform1i(uFinalSim, 0);

  const fallbackTex = texOut;
  for (let i = 0; i < 5; i++) {
    gl.activeTexture(gl.TEXTURE1 + i);
    gl.bindTexture(gl.TEXTURE_2D, bloomOn ? bloomA[i] : fallbackTex);
    gl.uniform1i([uFinalB0, uFinalB1, uFinalB2, uFinalB3, uFinalB4][i], 1 + i);
  }

  gl.uniform2f(uFinalRes, canvas.width, canvas.height);
  gl.uniform1f(uFinalTime, time);
  gl.uniform1f(uFinalFrame, frameCount);

  // Final toggles
  gl.uniform1f(U(progFinal, "fx_ca"), caOn ? 1.0 : 0.0);
  gl.uniform1f(U(progFinal, "fx_film"), filmOn ? 1.0 : 0.0);
  gl.uniform1f(U(progFinal, "fx_bloom"), bloomOn ? 1.0 : 0.0);
  gl.uniform1f(U(progFinal, "fx_fog"), state.toggles.fog ? 1.0 : 0.0);
  gl.uniform1f(U(progFinal, "fx_lut"), state.toggles.lut ? 1.0 : 0.0);
  gl.uniform1f(U(progFinal, "fx_dof"), state.toggles.dof ? 1.0 : 0.0);
  gl.uniform1f(U(progFinal, "fx_disp"), state.toggles.disp ? 1.0 : 0.0);
  gl.uniform1f(U(progFinal, "fx_analog"), state.toggles.analog ? 1.0 : 0.0);
  gl.uniform1f(U(progFinal, "view_editorial"), state.viewMode === "editorial" ? 1.0 : 0.0);

  gl.uniform1f(U(progFinal, "fx_gw"), state.toggles.glassWet ? 1.0 : 0.0);
  gl.uniform1f(U(progFinal, "fx_gf"), state.toggles.glassFrost ? 1.0 : 0.0);
  gl.uniform1f(U(progFinal, "fx_gp"), state.toggles.glassPattern ? 1.0 : 0.0);
  gl.uniform1f(U(progFinal, "fx_gl"), state.toggles.glassLens ? 1.0 : 0.0);
  gl.uniform1f(U(progFinal, "fx_gm"), state.toggles.glassMelt ? 1.0 : 0.0);

  // Glass params
  gl.uniform1f(U(progFinal, "gw_amount"), state.params.gw_amount);
  gl.uniform1f(U(progFinal, "gw_size"), state.params.gw_size);
  gl.uniform1f(U(progFinal, "gw_density"), state.params.gw_density);
  gl.uniform1f(U(progFinal, "gw_refract"), state.params.gw_refract);
  gl.uniform1f(U(progFinal, "gw_blur"), state.params.gw_blur);

  gl.uniform1f(U(progFinal, "gf_amount"), state.params.gf_amount);
  gl.uniform1f(U(progFinal, "gf_scale"), state.params.gf_scale);
  gl.uniform1f(U(progFinal, "gf_blur"), state.params.gf_blur);
  gl.uniform1f(U(progFinal, "gf_edge"), state.params.gf_edge);

  gl.uniform1f(U(progFinal, "gp_amount"), state.params.gp_amount);
  gl.uniform1f(U(progFinal, "gp_scale"), state.params.gp_scale);
  gl.uniform1f(U(progFinal, "gp_depth"), state.params.gp_depth);
  gl.uniform1f(U(progFinal, "gp_rot"), state.params.gp_rot);

  gl.uniform1f(U(progFinal, "lens_amount"), state.params.lens_amount);
  gl.uniform1f(U(progFinal, "lens_power"), state.params.lens_power);
  gl.uniform1f(U(progFinal, "lens_thick"), state.params.lens_thick);
  gl.uniform1f(U(progFinal, "lens_disp"), state.params.lens_disp);

  gl.uniform1f(U(progFinal, "gm_amount"), state.params.gm_amount);
  gl.uniform1f(U(progFinal, "gm_flow"), state.params.gm_flow);
  gl.uniform1f(U(progFinal, "gm_chaos"), state.params.gm_chaos);
  gl.uniform1f(U(progFinal, "gm_blur"), state.params.gm_blur);

  // Pins (max 32)
  const pc = Math.min(32, state.pins.length);
  gl.uniform1i(U(progFinal, "uPinCount"), pc);
  if (pc > 0) {
    const arr = new Float32Array(64);
    for (let i = 0; i < pc; i++) {
      arr[i * 2 + 0] = state.pins[i].x;
      arr[i * 2 + 1] = state.pins[i].y;
    }
    gl.uniform2fv(U(progFinal, "uPins"), arr);
  }

  // Grade + film + misc final params
  gl.uniform1f(U(progFinal, "p_intensity"), state.params.intensity);
  gl.uniform1f(U(progFinal, "grade_lift"), state.params.grade_lift);
  gl.uniform1f(U(progFinal, "grade_gamma"), state.params.grade_gamma);
  gl.uniform1f(U(progFinal, "grade_gain"), state.params.grade_gain);

  gl.uniform1f(U(progFinal, "film_grain"), state.params.film_grain);
  gl.uniform1f(U(progFinal, "film_vignette"), state.params.film_vignette);

  gl.uniform1f(U(progFinal, "ca_amount"), state.params.ca_amount);
  gl.uniform1f(U(progFinal, "soft_amount"), state.params.soft_amount);

  gl.uniform1f(U(progFinal, "bloom_int"), state.params.bloom_int);
  gl.uniform1f(U(progFinal, "bloom_rad"), state.params.bloom_rad);

  gl.uniform1f(U(progFinal, "fog_amount"), state.params.fog_amount);
  gl.uniform1f(U(progFinal, "fog_depth"), state.params.fog_depth);
  gl.uniform1f(U(progFinal, "fog_tint"), state.params.fog_tint);

  gl.uniform1f(U(progFinal, "lut_amount"), state.params.lut_amount);
  gl.uniform1f(U(progFinal, "lut_style"), state.params.lut_style);

  gl.uniform1f(U(progFinal, "solar_amount"), state.params.solar_amount);
  gl.uniform1f(U(progFinal, "solar_threshold"), state.params.solar_threshold);
  gl.uniform1f(U(progFinal, "solar_soft"), state.params.solar_soft);
  gl.uniform1f(U(progFinal, "analog_amount"), state.params.analog_amount);
  gl.uniform1f(U(progFinal, "dust_amount"), state.params.dust_amount);

  gl.uniform1f(U(progFinal, "dof_amount"), state.params.dof_amount);
  gl.uniform1f(U(progFinal, "dof_radius"), state.params.dof_radius);
  gl.uniform1f(U(progFinal, "disp_amount"), state.params.disp_amount);

  gl.uniform2f(U(progFinal, "uMouse"), state.mouse[0], state.mouse[1]);

  gl.drawArrays(gl.TRIANGLES, 0, 6);

  // TAA accumulation
  let presentTex = curFinal;
  const taaCur = taaIsA ? texTaaA : texTaaB;
  const taaPrev = taaIsA ? texTaaB : texTaaA;

  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, taaCur, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);

  if (state.toggles.taa) {
    bindQuad(progTAA);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, curFinal);
    gl.uniform1i(U(progTAA, "uCur"), 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, taaPrev);
    gl.uniform1i(U(progTAA, "uPrev"), 1);

    gl.uniform2f(U(progTAA, "uRes"), canvas.width, canvas.height);
    gl.uniform1f(U(progTAA, "taa_amount"), state.params.taa_amount);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
    presentTex = taaCur;
  } else {
    bindQuad(progPresent);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, curFinal);
    gl.uniform1i(U(progPresent, "uTex"), 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    presentTex = taaCur;
  }

  swapTaa();

  // PRESENT to screen
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, canvas.width, canvas.height);

  bindQuad(progPresent);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, presentTex);
  gl.uniform1i(U(progPresent, "uTex"), 0);
  gl.drawArrays(gl.TRIANGLES, 0, 6);

  // Swap ping-pong
  swapPing();

  requestAnimationFrame(frame);
}

// ---- Start loop ----
export function startLoop() {
  resize();
  requestAnimationFrame(frame);
}

// Reset resize cache on window resize (also wired in buttons.ts)
window.addEventListener("resize", () => {
  _lastW = _lastH = 0;
});

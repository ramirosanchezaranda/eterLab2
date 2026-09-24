# Copilot Instructions for eterLab2 / ETER Web3D Editor

## Scope and Structure
- Main apps live under `eterlab/apps/`; the primary editor is `eterlab/apps/eter-web3d-editor/`.
- Feature folders inside the editor: `src/core/` (rendering, quality, assets, materials), `src/ui/` (controls and panels), `src/shaders/` (GLSL), `src/state/` (presets).
- Rendering quality is centralized in `src/core/quality.ts` and referenced by geometry and post FX modules.

## Architecture Highlights
- Entry point is `eterlab/apps/eter-web3d-editor/src/main.ts`: bootstrap only (creates the core, wires `tools/`, `panels/`, `io/`, runs the loop). Canvas interaction lives in `tools/`, sidebar panels in `panels/`, import/export in `io/`.
- Code shared across apps lives in `eterlab/shared/` and is imported as `@shared/...`.
- Renderer and post stack are configured via `src/core/renderer.ts` and `src/core/fx.ts`.
- Primitives and asset imports flow through `src/core/primitives.ts` and `src/core/assets.ts`; imported materials are patched for glass/chrome/iridescent effects via `src/core/materials.ts`.
- Selection and transform behavior is centralized in `src/core/selection.ts` and related UI in `src/ui/`.

## Quality System (Project-Specific)
- App starts in **HIGH** quality; quality is switched with `Ctrl+1..4` (low, medium, high, ultra).
- Geometry changes (e.g., sphere segments, metaball resolution) only affect **new objects**; existing meshes keep their resolution.
- Debug console helpers (dev only): `__ETER_DEBUG__.getQualityInfo()`, `__ETER_DEBUG__.quality`, `.renderer`, `.composer`, `.scene`, `.camera`.

## Developer Workflows
- Run from `eterlab/`: `npm run dev`, `npm run build`, `npm run preview`, `npm run typecheck`.
- Use Vite config in `eterlab/vite.config.ts` and TS config in `eterlab/tsconfig.json`.

## Conventions and Patterns
- Keep rendering logic in `src/core/`; wire UI controls in `src/ui/` (e.g., quality UI lives in `src/ui/render.ts`).
- Add new post-processing passes via `src/core/fx.ts` for consistency.
- Keep Spanish documentation style when extending existing commented sections.

## External Dependencies
- Three.js is the core render stack; Vite + TypeScript are the build toolchain.

---
If any section is unclear or incomplete, tell me what to expand or correct.

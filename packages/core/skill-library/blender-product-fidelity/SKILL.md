---
name: blender-product-fidelity
description: Build, reconstruct, refine, or review product-focused 3D assets in Blender with high geometric, material, camera, lighting, and render fidelity from photos, drawings, dimensions, scans, or a written brief. Use for product visualization, hard-surface modeling, packaging, furniture, appliances, electronics, cosmetics, studio renders, turntables, and reference-matching; do not use for character or environment work unless the product is the primary subject.
---

# Blender Product Fidelity

Create product assets that remain convincing in silhouette, close-up shading, and reference-matched renders. Treat fidelity as a measurable reconstruction problem, not merely as attractive modeling.

## Establish the target

Before changing Blender, inventory the available evidence:

- reference images and which faces, focal lengths, or variants they show;
- known dimensions, units, tolerances, moving parts, and manufacturing seams;
- required deliverables, Blender version, renderer, resolution, views, animation, and export formats;
- what must match exactly versus what may be inferred.

State consequential assumptions. Do not invent logos, ports, mechanisms, hidden surfaces, dimensions, or material properties as facts. When references conflict, prioritize measured dimensions and orthographic drawings, then minimally distorted views, then perspective photos. Preserve the user's requested product variant.

For reference reconstruction, read [reference-analysis.md](references/reference-analysis.md). For a geometry build or repair, read [modeling.md](references/modeling.md). For look development or rendering, read [lookdev-rendering.md](references/lookdev-rendering.md). For review or final delivery, read [validation-delivery.md](references/validation-delivery.md).

## Plan before adding detail

Define a compact fidelity brief containing:

1. canonical unit and one trusted real-world dimension;
2. primary proportions, silhouette landmarks, axes, symmetry, and part hierarchy;
3. intended hero views and minimum visible feature size;
4. material families and reference cues;
5. camera and lighting conditions needed for comparison;
6. uncertain regions and a validation plan.

Choose the least complex representation that survives the required views. Use actual geometry for silhouette, parallax, contact shadows, functional gaps, and close-up features. Use bevels and weighted/controlled normals for manufactured edge response. Use shaders or normal/displacement maps only when their lack of geometric depth will not be exposed.

## Build in fidelity passes

Work coarse-to-fine and validate after every pass:

- **Frame:** units, origin, axes, reference alignment, bounding dimensions, and camera.
- **Primary form:** silhouette, mass distribution, dominant radii, tapers, and major negative spaces.
- **Assembly:** separate real parts, panel breaks, interfaces, fasteners, hinges, seals, and clearances.
- **Edge language:** bevel widths, fillets, chamfers, creases, and transition continuity appropriate to scale and manufacturing method.
- **Surface detail:** labels, embossing, vents, knurling, stitching, microtexture, and controlled imperfections.
- **Look:** physically plausible materials, color management, lighting, lens, exposure, and background.
- **Proof:** reference overlays, dimension checks, turntable inspection, close-ups, and clean final outputs.

Do not polish a local detail while silhouette or proportion errors remain. Prefer reusable, non-destructive construction where it improves iteration, but apply or simplify modifiers when stability, export, or performance requires it.

## Operate Blender safely

Inspect the existing `.blend`, scene structure, render settings, linked data, and user changes before editing. Preserve unrelated collections and assets. Save checkpoints or versioned copies before broad or destructive transformations.

Use the most reliable available interaction method: direct Blender operations for small edits; Blender Python (`bpy`) for repeated, parameterized, or auditable construction. Scripts must be deterministic, idempotent where practical, and explicit about scene targets, units, object names, and output paths. Avoid clearing the entire scene unless the task is explicitly a new isolated asset.

Keep a legible hierarchy and naming scheme. Set transforms, origins, normals, smoothing, UVs, and material assignments intentionally. Avoid hidden dependencies on viewport state, selection, active mode, or an unsaved external file.

## Fidelity rules

- Match silhouette before topology elegance.
- Match proportions before surface detail.
- Match camera before judging a perspective overlay.
- Match roughness and highlight width before chasing base color.
- Model edge radii at real scale; perfectly sharp manufactured edges are rarely credible.
- Use anisotropy, transmission, subsurface, clearcoat, thin-film, or volume only when the reference and physical construction justify them.
- Keep texture density and microdetail consistent with viewing distance and render resolution.
- Separate lighting artifacts from material properties by testing with neutral studio light.
- Treat render beauty and product truth as separate goals; deliver both when needed.

## Finish with evidence

Do not call the asset complete because a single beauty view looks good. Verify dimensions, silhouettes from multiple angles, shading under moving light, part intersections, UVs, texture paths, render reproducibility, and requested exports. Report residual uncertainty and any inferred detail.

Deliver the `.blend` plus only the requested outputs. Prefer packed or clearly collected dependencies when portability matters. Include a concise manifest of versions, render engine, color management, dimensions, outputs, assumptions, and known limitations.

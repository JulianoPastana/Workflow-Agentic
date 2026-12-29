# Validation and Delivery

Use this guide for review, QA, optimization, export, or final handoff.

## Fidelity validation

Review at the final output resolution and at close zoom. Validate:

- bounding dimensions and unit scale;
- silhouette against each reliable reference;
- landmark positions and ratios;
- camera alignment before evaluating overlays;
- edge radii and highlight continuity;
- assembly gaps, intersections, floating parts, and contact shadows;
- normals, smoothing, subdivision, and displacement under moving light;
- material identity under neutral and final lighting;
- label scale, spelling, orientation, and texture sharpness;
- transparency, refraction, thickness, and interior visibility;
- frame composition, exposure, clipping, noise, fireflies, and alpha edges.

For image matching, create same-resolution overlays and difference views. Interpret them carefully: global double edges usually indicate camera or pose mismatch; local double edges suggest geometry mismatch; broad tonal differences point to lighting, exposure, or material response.

## Scene health

- Open or reload the saved file and reproduce a representative render.
- Confirm the intended active camera, frame range, render engine, and output path.
- Check missing or absolute external paths, linked libraries, caches, fonts, and color profiles.
- Remove or disable accidental render objects, obsolete duplicates, and heavy helpers.
- Inspect non-manifold geometry only where watertightness is required; do not confuse a manufacturing/export constraint with a universal modeling rule.
- Test memory, render time, and viewport performance against the delivery context.

## Export validation

Before exporting, confirm target coordinate system, forward/up axes, unit conversion, transform application, triangulation policy, material support, texture embedding, animation range, naming limits, and instance behavior. Re-import the exported file into a clean scene or target viewer and compare scale, hierarchy, normals, UVs, materials, and animation.

## Completion gates

Use severity rather than perfectionism:

- **Blocker:** wrong product variant, scale, silhouette, missing requested output, broken file, missing dependencies, or unreproducible render.
- **Major:** visible proportion, shading, material, label, or assembly error in an intended view.
- **Minor:** issue visible only in non-delivered views or at magnification beyond the brief.

Resolve blockers and majors. Disclose accepted minors and uncertain inferred regions.

## Handoff manifest

Provide a concise manifest with:

- asset name and variant;
- Blender version and render engine;
- dimensions and units;
- master `.blend` and export paths;
- texture/dependency packaging status;
- delivered views, resolution, format, and color settings;
- assumptions and inferred details;
- known limitations;
- instructions needed to reproduce renders or adjust variants.

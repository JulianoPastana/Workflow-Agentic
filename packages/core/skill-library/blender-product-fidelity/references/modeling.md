# Product Modeling

Use this guide for geometry construction, topology repair, hard-surface work, packaging, and manufactured assemblies.

## Representation choice

- **Subdivision surfaces:** smooth consumer products, controlled curvature, close-ups, and animation deformations of soft components.
- **Boolean plus bevel:** hard-surface bodies, cutouts, vents, and fast iteration when modifier order remains stable.
- **Curves:** cables, piping, trims, seams, profiles, and sweep-based parts.
- **Geometry Nodes:** repeated, parameterized, or variant-driven features such as perforations, knurling, arrays, fibers, and packaging layouts.
- **CAD-derived mesh:** dimension-critical product data; clean tessellation, normals, hierarchy, and material IDs without erasing design intent.
- **Sculpt or displacement:** soft goods and irregular surfaces, followed by retopology or controlled baking as required.

Mix methods by part. Do not force the entire product into one topology philosophy.

## Manufactured form

Block the product using explicit dimensions and primary primitives. Preserve design continuity across adjoining surfaces. For hard-surface forms:

- use bevel width and segment count based on real scale and pixel coverage;
- keep planar faces planar and circular features circular;
- prevent boolean slivers, coincident faces, pinching, and micro-polygons;
- control shading with suitable topology, auto smooth/sharp edges, weighted normals, or custom normals;
- verify modifier order, especially mirror, boolean, subdivision, bevel, normal, solidify, and array operations;
- apply scale before operations whose width or thickness depends on object transforms.

Topology must support the required outcome. Quads are useful for subdivision and deformation, not a universal delivery requirement. For static hard-surface assets, clean triangulation and stable shading can be preferable to forced all-quad topology.

## Part logic and tolerances

Model actual assembly boundaries when they affect highlights or shadows. Include plausible gaps, seals, wall thickness, offsets, and contact points without exaggerating them for the render. Distinguish molded seams, functional clearances, decorative grooves, decals, and shadow lines.

Use instances for repeated hardware. Keep movable parts in separate objects with meaningful origins and local axes. Parent logically and test hinges, drawers, caps, switches, lids, and cables through their intended ranges.

## Detail budget

Evaluate every detail by:

1. silhouette contribution;
2. parallax or shadow contribution;
3. expected screen size in the closest shot;
4. reuse across variants;
5. cost to model, shade, render, and maintain.

Prefer geometry for logos or text only when embossed, debossed, cut through, or seen in macro. Otherwise use a decal or texture with sufficient resolution. Avoid details below one or two output pixels unless they affect aggregate roughness or silhouette.

## UVs and baking

Create UVs appropriate to the deliverable: non-overlapping for unique bakes, deliberate overlaps for mirrored/repeated parts, and sufficient padding for mipmapping. Keep texel density consistent unless hero regions intentionally receive more detail. Test tangent-space normal orientation in the target renderer/exporter. Bake from the final evaluated geometry and verify cages, skewing, seams, and color space.

## Scene organization

Use collections for references, product, studio, cameras, lights, and validation. Name parts by function rather than primitive history. Mark helper objects and exclude them from final renders. Avoid unexplained duplicate meshes, orphaned materials, and modifiers that depend on missing objects.

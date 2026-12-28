# Reference Analysis and Reconstruction

Use this guide when reconstructing a product from imagery, drawings, scans, or mixed evidence.

## Evidence hierarchy

1. Verified physical measurements and manufacturer drawings.
2. Orthographic or calibrated imagery with known scale.
3. Multiple consistent photographs with EXIF or lens information.
4. Single photographs and marketing renders.
5. Written descriptions and analog products.

Record contradictions rather than silently averaging them. Marketing imagery may depict different revisions, retouching, or nonphysical geometry.

## Image preparation

- Identify front, side, top, rear, three-quarter, detail, and underside evidence.
- Detect cropping, perspective convergence, lens distortion, rolling shutter, reflections, and retouching.
- Use repeated landmarks to determine whether images show the same product variant.
- Crop and align orthographic references around stable landmarks, not soft shadows.
- Preserve original files and record any undistortion or scaling applied.

## Scale and proportion

Choose one trusted dimension as the scale anchor. Express other measurements as ratios until a second dimension can confirm them. Use bounding boxes, centerlines, contact planes, circular features, repeated spacing, and symmetry as constraints.

For perspective photos, do not force image planes to behave as orthographic drawings. Estimate camera pose and focal length first. Use long-lens or orthographic views to judge proportions; use the matched perspective camera to judge the final overlay.

## Camera matching

- Set render aspect and image crop before matching.
- Align the horizon and verticals, then camera rotation, then focal length/distance, then product pose.
- Use stable parallel edges and known vanishing directions.
- Lock the matched camera once satisfactory; create a duplicate for creative renders.
- Compare with an alpha overlay or difference image at identical resolution.

## Photogrammetry and scans

Use scans as evidence, not automatically as final topology. Check unit scale, accumulated drift, holes, noise, symmetry bias, texture lighting, and decimation damage. Retopologize or rebuild manufactured surfaces when scans cannot preserve planar, cylindrical, or filleted intent. Keep the raw scan in a separate, disabled collection for comparison.

## Uncertainty map

Classify regions:

- **Observed:** directly visible and consistent across sources.
- **Constrained:** not fully visible but determined by dimensions, symmetry, or assembly logic.
- **Inferred:** plausible but not proven.
- **Unknown:** insufficient evidence.

Spend detail effort in proportion to visual importance and confidence. Surface inferred choices in the final manifest.

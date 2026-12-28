# Materials, Lighting, Camera, and Rendering

Use this guide for physically plausible product materials, reference matching, studio lighting, and final images.

## Material reconstruction

Classify the surface before tuning parameters: coated metal, bare metal, molded plastic, rubber, glass, liquid, paper, ceramic, fabric, leather, wood, paint, or layered finish. Separate physical layers when needed: substrate, coating, print, varnish, dust, wear, and fingerprints.

Tune by observed cues:

- highlight width and falloff indicate roughness and surface microstructure;
- reflection color and electrical behavior distinguish metallic from dielectric response;
- edge tint, internal absorption, and thickness affect transparent materials;
- anisotropic highlight direction reveals brushing or machining;
- normal and displacement amplitude must be plausible at real scale.

Use measured or manufacturer values when available. Treat sampled photo colors as lighting-contaminated evidence, not direct base color. Set texture nodes to the correct color space: color textures generally use a display-referred color interpretation; scalar data such as roughness, normal, masks, and displacement must remain non-color data.

## Labels and graphics

Preserve typography, spacing, alignment, print finish, opacity, and wrap distortion. Use alpha-edged decals or layered shaders for printed graphics; add geometry only for actual relief. Avoid inventing trademarked graphics when source art is unavailable. Flag substitutions.

## Neutral look development

Build a neutral studio setup before creative lighting:

- broad area lights for readable highlight gradients;
- a neutral background and controlled world contribution;
- a grazing or moving light to reveal waviness, pinching, and normal errors;
- exposure chosen without clipping critical highlights;
- a neutral reference material or gray card when color accuracy matters.

Rotate the light around the product or run a turntable. A static flattering setup can hide geometry defects.

## Camera

Use real-world focal length, sensor fit, depth of field, and camera height intentionally. Product renders often benefit from restrained perspective, but reproduce reference distortion when matching an image. Set focus distance explicitly and keep enough depth of field to support the communication goal. Do not use depth of field to hide poor geometry.

## Renderer and color management

Honor the requested renderer. Choose the engine based on required realism, transparency, displacement, speed, and delivery constraints. Keep samples, denoising, bounces, shadow settings, caustics, and light paths proportional to visible benefit.

Record Blender version, render engine, view transform, look, exposure, resolution, output encoding, and alpha behavior. Use sufficient bit depth for compositing. Avoid baking a display look into data passes.

## Output set

When the user does not specify views, propose a compact proof set:

- reference-matched hero view;
- front or orthographic dimensional view;
- rear or secondary three-quarter view;
- macro material/detail view;
- turntable or contact sheet if form comprehension matters.

Include useful passes only when they serve the downstream workflow, such as beauty, alpha, shadow catcher, diffuse/specular separation, normal, depth, object IDs, or cryptomatte.

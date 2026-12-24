# Rendering and navigation

## Scenes

React owns the entrance, orbit, free-flight and landing scenes. A native dialog hosts the portfolio and the searchable map. Project content is independent of the renderer. The hash URL points to a shareable destination or section. A shared timer list cancels journeys when a visitor opens a project mid-animation.

## Rendering paths

The entry image loads first. The 3D library, glTF loader and space controls load in separate chunks. Moth is a jointed Blender model with expression keys on both eyebrows and the mouth. WebGL 2 animates the model. The alternate path uses transparent renders from the same model and crossfades expressions.

Spherical planets use a Three.js sphere and a custom day/night shader on WebGL 2. The CPU path projects the same equirectangular maps onto a visible hemisphere. This path also handles irregular and multiple bodies on all devices. A depth buffer determines where each tilted ring is visible. Dragging vertically updates texture coordinates, while longitudinal spin uses a wrapping offset. The position of paired bodies and ring planes stays fixed during spin.

The C++ module writes an elevation field into one shared 512 KiB buffer. Width must be even and at most 1024. Copy or finish reading the field before the next call. Projection uses power-of-two widths for wrapping. A JavaScript fallback covers missing WebAssembly.

Free flight projects a moving 3D camera onto a 2D canvas. A 7 × 7 × 7 neighbourhood of seeded sectors follows the camera. A bounded cache stores up to 52 rendered planet thumbnails. Each newly entered sector reuses the same catalogue IDs, so visited worlds remain recognizable. Motion stops when a dialog opens.

## Authoring

Keep search labels and technical claims in sync with the project data. A new world family needs a shape specification, a palette, a display label and at least one landing environment. The same geometry controls orbit, flight thumbnails and the character path. Run the geometry tests after changing radius or tilt. Solar maps, the star field, music and the model ship locally. No visitor accounts, cookies or external analytics are required.

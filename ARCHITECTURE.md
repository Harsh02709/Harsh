# Rendering and navigation

## Scenes

React owns the entrance, orbit, free-flight and landing scenes. A native dialog hosts the portfolio and the searchable map. Project content is independent of the renderer. The hash URL points to a shareable destination or section. A shared timer list cancels journeys when a visitor opens a project mid-animation.

The hash codec in `routes.js` restores Classic view, destinations and individual case studies. A panel stores its parent scene in browser history. Switching tabs updates that entry so closing the panel returns to the original scene. Direct links also work on subdirectory static hosts.

## Homepage and projects

The inscription uses the same original vector outlines for its initial paint, reduced-motion view and beveled WebGL geometry. The graphics layer uses a moving specular band and edge particles. `enhance.js` defers optional contexts and respects data saver. Classic view mounts no 3D scene. The gallery reserves cover dimensions and requests media on approach.

`Exhibit.jsx` draws the interactive sky and the scrollable project gallery. `radiance.js` projects a seeded point cloud between a sphere and a three-armed spiral. The black hole pairs a C++ render with an animated foreground disc. The canvas pauses offscreen and renders single frames for visitors who prefer reduced motion.

`Projects.jsx` shares the same cover component between the gallery and dialog. Art IDs belong in `data-cover` attributes. Using them as classes would apply full-scene rules such as `.moth` to a thumbnail. The list and story share one selection. At widths up to 760 pixels the story replaces the list and the back button restores focus to the active row.

## Rendering paths

The entry image loads first. The 3D library, glTF loader and space controls load in separate chunks. Moth is a jointed Blender model with expression keys on both eyebrows and the mouth. WebGL 2 animates the model. The alternate path uses transparent renders from the same model, crossfades expressions, and cycles a twelve-pose flight atlas.

All eight shape families share a layout from `geometry.js`. On WebGL 2, `system.js` builds meshes for each body, its atmosphere and its rings. It uses an orthographic camera in orbit and a perspective camera in flight. Storm maps are baked by advecting the Jupiter texture through zonal winds and elliptical vortices. The second member of a pair can use a separate satellite or storm map. The software path projects the same materials onto ellipsoids with a silhouette function for irregular bodies. A depth buffer determines where each tilted ring is visible. Dragging vertically updates texture coordinates, while longitudinal spin uses a wrapping offset. The position of paired bodies and ring planes stays fixed during spin.

The C++ module writes an elevation field into one shared 512 KiB buffer. Width must be even and at most 1024. Copy or finish reading the field before the next call. Projection uses power-of-two widths for wrapping. A JavaScript fallback covers missing WebAssembly.

Free flight composites a sky and distant objects with a transparent WebGL layer for the closest planets. A 7 × 7 × 7 neighbourhood of seeded sectors follows the camera. A local 16-column atlas supplies the initial images for every world in flight and on the map. Only close approaches request a more detailed texture. A module worker prepares maps using OffscreenCanvas and transfers ImageBitmaps. The main thread can generate them when workers are unavailable. At most two requests run at a time. The cache holds six mesh systems or eight software images and releases evicted resources. The map uses the same cell IDs. The optional Node generator renders every miniature with the actual terrain engine and rejects identical tiles. Each newly entered sector reuses the same catalogue IDs, so visited worlds remain recognizable. Flight controls pause during dialogs and wormhole jumps. Nearby labels use a screen-space overlap check and show at most two names on a phone or five on a desktop.

The orbital shader in `lighting.js` reads slopes, roughness and cloud opacity from a packed material map. Slopes are derived from the source imagery and approximate relief. Clouds have a separate phase and shadow sample. Ring occlusion uses a ray-plane intersection in local space. Optical path length and RGB extinction approximate atmospheric scattering. Flight resolution responds to sustained frame pressure with a slower recovery threshold.

## Motion

Launch, wormhole transit and atmospheric entry last 3.75, 3.85 and 3.82 seconds. All three have a skip control. Reduced motion takes visitors directly to the destination. The destination mounts during the transition to warm its textures. The flight canvas continues to draw while steering is locked.

The lens first bends the local sky logarithmically. The C++ `lens` function precomputes cylindrical ray intersections. `traverse` samples the star map with different linear and angular speeds and writes RGBA pixels directly into WebAssembly memory. Both the 1024 × 512 input and the output of up to 655,360 pixels are separate from the terrain scratch buffer. Projected particles follow curved paths along the tunnel. An additive layer scatters light from the brightest filaments. The JavaScript lens and trails can run without WebAssembly.

## Landing views

`field.js` assigns terrain, coordinates, weather, wind and sky events deterministically. `Range.jsx` copies a 256 × 128 C++ elevation map before the next use of the shared WASM arena. A per-column horizon rejects hidden samples. Serein, Cinderfall and Cyra I have dedicated art in addition to the general landing families. Missing key art falls back to the shared terrain renderer.

The offline C++ renderer walks a height field from the camera to the horizon and evaluates shadows, reflected sky and atmospheric haze. Each view has a 1920 × 1080 colour image and a 480 × 270 companion image containing inverse distance in red and a liquid or gas mask in green. On WebGL 2 a displaced grid responds to pointer movement. The fallback uses the colour view alone. Only the selected scene loads. Landing families map to the twelve shared views in `ecology.js`. Earthrise and Eclipse keep the original artwork. Wildlife and notes are limited to six fictional sites.

## Authoring

Keep search labels and technical claims in sync with the project data. A new world family needs a shape specification, a palette, a display label and at least one landing environment. The same geometry controls orbit, flight thumbnails and the character path. Run the geometry tests after changing radius or tilt. Solar maps, the star field, music and the model ship locally. No visitor accounts, cookies or external analytics are required.

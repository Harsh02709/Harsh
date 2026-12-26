# Rendering and navigation

## Scenes

React owns the entrance, orbit, free-flight and landing scenes. A native dialog hosts the portfolio and the searchable map. Project content is independent of the renderer. The hash URL points to a shareable destination or section. A shared timer list cancels journeys when a visitor opens a project mid-animation.

The hash codec in `routes.js` restores Classic view, destinations and individual case studies. A panel stores its parent scene in browser history. Switching tabs updates that entry so closing the panel returns to the original scene. Direct links also work on subdirectory static hosts.

## Homepage and projects

The inscription uses the same original vector outlines for its initial paint, reduced-motion view and beveled WebGL geometry. The graphics layer uses a moving specular band and edge particles. `enhance.js` defers optional contexts and respects data saver. Classic view mounts no 3D scene. The gallery reserves cover dimensions and requests media on approach.

`Exhibit.jsx` draws the interactive sky and the scrollable project gallery. `radiance.js` projects a seeded point cloud between a sphere and a three-armed spiral. The black hole pairs a C++ render with an animated foreground disc. The canvas pauses offscreen and renders single frames for visitors who prefer reduced motion.

`Projects.jsx` shares the same cover component between the gallery and dialog. Art IDs belong in `data-cover` attributes. Using them as classes would apply full-scene rules such as `.moth` to a thumbnail. The list and story share one selection. At widths up to 760 pixels the story replaces the list and the back button restores focus to the active row.

The project drawer imports `exhibits.js` on demand. Each of the four studies has four camera marks keyed to the case study's steps. Closing or changing studies tears down the scene. Reduced motion draws the requested stage directly.

## Rendering paths

The entry image loads first. The 3D library, glTF loader and space controls load in separate chunks. Moth is a jointed Blender model with expression keys on both eyebrows and the mouth. WebGL 2 animates the model. The alternate path uses transparent renders from the same model, crossfades expressions, and cycles a twelve-pose flight atlas.

All eight shape families share a layout from `geometry.js`. On WebGL 2, `system.js` builds meshes for each body, its atmosphere and its rings. In flight the camera projects world positions and angular radii in JavaScript. An orthographic WebGL layer then draws the nearby meshes at those exact screen coordinates. This applies perspective once and keeps picking and the software path aligned. Storm maps are baked by advecting the Jupiter texture through zonal winds and elliptical vortices. The second member of a pair can use a separate satellite or storm map. The software path projects the same materials onto ellipsoids with a silhouette function for irregular bodies. A depth buffer determines where each tilted ring is visible. Dragging vertically updates texture coordinates, while longitudinal spin uses a wrapping offset. The position of paired bodies and ring planes stays fixed during spin.

The C++ module writes an elevation field into one shared 512 KiB buffer. The original single-call interface requires an even width up to 1024. The worker assembles a 2048 × 1024 map with four consecutive 256-row calls to terrainBand. Global coordinates ensure matching elevations at every shared sample. Copy or finish reading the field before the next call. Projection uses power-of-two widths for wrapping. A JavaScript fallback covers missing WebAssembly.

Free flight composites a sky and distant objects with a transparent WebGL layer for the closest planets. A 7 × 7 × 7 neighbourhood of seeded sectors follows the camera. A local 16-column atlas supplies the initial images for every world in flight and on the map. Only close approaches request a more detailed texture. Both flight and orbit refine a 512-pixel-wide material to 1024 or 2048 depending on its projected radius. The surface, secondary body, night lights, normals, clouds and their shadows blend together for 420 ms without replacing the scene graph. Reduced motion swaps directly. Data Saver retains the preview. The main-thread fallback caps refinements at 1024. The inspector shows the largest visible map width independently of canvas resolution. A module worker prepares maps using OffscreenCanvas and transfers ImageBitmaps. The main thread can generate them when workers are unavailable. At most two requests run at a time. The cache holds six mesh systems or six software images and releases evicted resources. The map uses the same cell IDs. Each frame reserves space for near bodies first, including both ring systems. A margin fades distant objects before they meet another silhouette. The projected objects supply hit tests and labels. Close software renders use progressive 384, 720, 896 or 1152 pixel tiles. WebGL uses one key vector rotated into the camera frame and the ring planes. Software stamps use the reference light orientation. The optional Node generator renders every miniature with the actual terrain engine and rejects identical tiles. Each newly entered sector reuses the same catalogue IDs, so visited worlds remain recognizable. The stick measures displacement from first contact and owns a single pointer ID. Boost can use a second finger. `pilot.js` applies a radial dead zone and limits the combined velocity vector. `flight.js` integrates the damped commands on camera axes and shares bank, pitch and thrust with the traveller. Flight controls pause during dialogs and wormhole jumps. Nearby labels use a screen-space overlap check and show at most two names on a phone or five on a desktop.

The orbital shader in `lighting.js` reads slopes, roughness and cloud opacity from a packed material map. Slopes are derived from the source imagery and approximate relief. Clouds have a separate phase and shadow sample. Ring occlusion uses a ray-plane intersection in local space. Optical path length and RGB extinction approximate atmospheric scattering. Flight resolution responds to sustained frame pressure with a slower recovery threshold.

## Motion

Launch, wormhole transit, orbital capture and atmospheric entry last 4.92, 3.85, 2.1 and 5.12 seconds. Each has a skip control. The camera in `dive.js` follows the live disc from its measured screen position. Capture measures the primary body’s upper limb, including the surface of a tilted or irregular world. The camera follows this point to the horizon. Before unmounting, the flight renderer hands its final colour image to the transition so the incoming orbital scene can resolve underneath it. A low-resolution atlas tile stays at a distance until detailed maps are ready. The tunnel bake runs on demand. Entry warms the destination without advancing the sky clock or logging a sighting. During entry a perspective height-field pass uses the landing seed and occludes distant samples behind nearer ridges. Reduced motion takes visitors directly to the destination. The destination mounts during the transition to warm its textures. The flight canvas continues to draw while steering is locked.

The lens first bends the local sky logarithmically. The C++ `lens` function precomputes cylindrical ray intersections. `traverse` samples the star map with different linear and angular speeds and writes RGBA pixels directly into WebAssembly memory. Both the 1024 × 512 input and the output of up to 655,360 pixels are separate from the terrain scratch buffer. Projected particles follow curved paths along the tunnel. An additive layer scatters light from the brightest filaments. The JavaScript lens and trails can run without WebAssembly.

## Ring flight and diagnostics

`belt.js` puts a perspective camera in the primary ring's local frame. The disc and its particles use the same density profile and gaps. Angular velocities follow the inverse three-halves power of radius in artistic units. A camera constrained to the annulus controls orbital angle, radius and signed height. `#rings/5` opens Saturn. Bookmarks for bodies without rings resolve to orbit.

`Inspector.jsx` reads intervals between renderer submissions on the active canvas. The 700 ms sample windows reset when the canvas changes or a frame has been absent for 1.5 seconds. The values include scheduling delay. Draw counts exclude the separate character and DOM. The Canvas fallback exposes source and timing. WebGL also supports changing the mesh and lighting layers. The cloud shell samples the same opacity phase used to project the surface shadows.

`audio.js` creates the score, effects, filter and stereo panning nodes after opt-in. A 40-second crossfaded score runs beneath the existing ambience. The mix changes with scene, bank, thrust and transit. Backgrounding the page pauses playback.

The summit places instanced fragments on the rendered relief triangles. The directional light projects Moth’s rig into a separate orthographic target that the shelf samples for penumbra and boot contact. The shadow map updates more slowly on software graphics. Cloth, hair, eyes and the fittings share a light tint with the surrounding sky.

## Homepage star globe

`constellations.js` keeps positions for both a sphere and a three-arm galaxy on the GPU. A perspective camera projects the points around a graticule and three orbital tracks. The canvas overlay projects the same numbered points with matching rotation, perspective and tilt so text stays readable. WebGL loss keeps the interactive canvas path. A drag turns the field without also switching layouts.

## Star map

The catalogue works independently of WebGL. On wide displays it shares a dialog with a perspective chart. Phones can switch to that chart on demand. `cartography.js` keeps world addresses stable through searches. The spiral and the three real system diagrams use schematic distances and inclinations. `chart.js` draws instanced spheres, orbital guides and stellar dust only on invalidation. A tap picks the nearest projected destination. Keyboard users can step with arrow keys and travel with Enter. On context loss, the existing list retains the query and category.

## Landing views

`field.js` assigns terrain, coordinates, weather, wind and sky events deterministically. Earth, Gemini Drift, Vesper Tide, Cinderfall, Serein, Iris Gate and Cyra I select individual landscape plates. Missing plates fall back to the shared terrain renderer. `Veil.jsx` draws independent fog banks and wave highlights. Weather and wildlife sit between the horizon and the foreground. The foreground shelf moves with the camera. Its upper and lower steps correspond to the seated coat and boots. The moving height-field pass ends as the final plate resolves. The ambient schedule comes from `phenomena.js`. On supported devices `SkyWatch.jsx` also draws the live landscape behind the landing menu. Opening Watch Sky adds four orbital sequences to the local weather programme. WebGL unlocks nine further passes from `deepSky.js`. Particle positions derive from seeded attributes and the absolute playhead so scrubbing can reverse motion. A pointer tap casts a ray into the lake plane to place a travelling ripple. Multi-touch gestures suppress the tap. `observation.js` separates the 22-second playback clock from visible observation time. Both clocks stop behind an open menu or dialog. A paused or scrubbed frame still counts as time spent observing. `skyShow.js` lazily builds one perspective scene at a time. `valley.js` puts the celestial bodies behind a seeded mountain mesh, uses a second camera to refresh the reflected sky and mountains, and moves fog through the pass. `lookout.js` shares the traveller model and its cloth solver. `horizon.js` supplies terrain heights for placement and for the software projection. The shot selector interpolates camera altitude and distance, with instant cuts under reduced motion. It releases geometry and materials on each change and keeps a small map cache for the session. `skyOptics.js` supplies the optics and probe meshes. A canvas view remains available with data saving enabled, on missing maps or after WebGL context loss. Observation records are scoped to world and event in browser storage. Reduced motion leaves sky changes under manual control.

The offline C++ renderer walks a height field from the camera to the horizon and evaluates shadows, reflected sky and atmospheric haze. Each view has a 1920 × 1080 colour image and a 480 × 270 companion image containing inverse distance in red and a liquid or gas mask in green. On WebGL 2 a displaced grid responds to pointer movement. The fallback uses the colour view alone. Only the selected scene loads. Landing families map to the twelve shared views in `ecology.js`. Earthrise and Eclipse keep the original artwork. Wildlife and notes are limited to six fictional sites. In the live valley, `grove.js` builds layered windblown tree crowns, floating islands and instanced wildlife. The animals respond to the projected pointer after camera movement. Illustrated landings keep the canvas flock. The low terrain grid and shorter draw list reduce work on software GL while preserving the foreground and moving relay.

## Character and exposure

`art/expedition.py` models the individual hair bundles, garment seams, face and articulated rig, bakes vertex occlusion and exports the GLB. Cycles also renders transparent images under neutral, cold, volcanic and twilight lights. On WebGL, the head tracks the pointer, morph targets animate the brows and mouth, and each scarf tail uses nine constrained links. The material shaders add the weave, fibre highlights, skin wrap and horizon reflections. Small projected stitches fade to avoid aliasing.

`art/horizon.cpp` integrates a procedural disc and a lensed star map with a logarithmic deflection approximation near the critical radius. Exposure compresses hot values. `radiance.js` adds separate time-dependent orbits and thin arcs. This is an artistic approximation of a black hole.

## Authoring

Keep search labels and technical claims in sync with the project data. A new world family needs a shape specification, a palette, a display label and at least one landing environment. The same geometry controls orbit, flight thumbnails and the character path. Run the geometry tests after changing radius or tilt. Solar maps, the star field, music and the model ship locally. No visitor accounts, cookies or external analytics are required.

## Frame budgets

An isolated stall does not change resolution. Two consecutive frames over 150 ms reduce it immediately. Four or more slow frames can trigger a drop after 320 ms. Recovery still needs three fast windows. Software WebGL starts with a smaller buffer and a lighter mesh budget. The observatory refreshes the lake reflection at a lower rate and skips subpixel trees in that pass.

The distance rig retains the facial morphs, articulated joints, vertex colours and cloth. Blender reduces the fibre count and radial segments at authoring time before baking occlusion. Regenerate it after editing Moth with `MOTH_DISTANCE=1 npm run expedition`. Small canvases, mobile or software summits and the lookout use it. The full model remains the fallback if loading the smaller file fails.

## Flight camera

The WebGL flight sky uses a world-space ray for the panorama, a spherical catalogue of 12,200 stars and an instanced volume of nearby grains. The pilot, sky and planets share the same yaw and pitch axes. While turning, the sky renders directly. After 185 ms at a stable bearing, an offscreen render target stores only infinitely distant light. Planets and local grains retain their live positions and depth tests. A change in projection, bearing or resolution immediately invalidates the stored sky. Projected atlas cells, labels and hit testing stay on the transparent Canvas layer above the meshes. On a lost flight context the Canvas layer takes over the panorama and objects. The guided camera follows an arc about the chosen sector position with eased radial motion. Surface longitude, pitch and the incident light respond to the changing vantage point. Ring fragments occupy the same density bands and use the same angular velocities as the fine ice grains.

## Material ownership across cameras

The flight cache trims offscreen entries in least-recently-viewed order above an estimated 112 MiB on narrow or software-rendered views and 192 MiB elsewhere. These are targets for decoded maps, uploads and mipmaps. Visible bodies and active crossfades can exceed them, and the totals exclude geometry, framebuffers, workers and browser overhead.

When a flight ends in orbital capture, the outgoing renderer releases its GPU resources and passes the primary system’s decoded maps, orientation, light direction and weather phase to the orbit renderer. An unclaimed transfer expires after 3.5 seconds. A matching destination takes ownership once. If a 2K material is already available, no new worker or low-resolution placeholder upload is needed. A lost orbit context remounts a fresh canvas for CPU projection.

## Atmospheric and ring motion

The shader computes periodic longitude derivatives before sampling the texture pyramid. Slopes follow the tilted geographic axis. On gas giants a latitude-dependent velocity field advects the bands, and the inspector can disable that pass. The ring camera uses the same material promotion as orbital capture. The distant panorama rotates with the camera without translating. The oblate planet’s shadow is evaluated in the ring plane for both the dust and the tumbling fragments. The annulus is a single two-sided draw.

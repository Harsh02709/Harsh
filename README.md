# Hollow · Harsh Khatri

An interactive portfolio with a Three.js space explorer. Choose **View projects** to browse the work or **Play Hollow** to start flying. The header links to the one-page resume.

## Browse the portfolio

Particles assemble into a silver pocket watch. It ticks for a minimum loading window of 4.5 seconds and waits for the homepage to finish rendering. It opens automatically within 15 seconds, including when a download stalls. Direct project, section and Hollow links, history returns, reduced motion, forced colors and data saving bypass the loading screen.

Scroll to unwind the planet’s rings. The threads carry through Work and gather into a blue butterfly. Drag across the wings to turn them. Below About, the same points form a bud that opens over Contact. Scrolling up runs the sequence in reverse. Press and hold open sky to draw the small butterfly toward you. Reduced motion and data saving start on stills.

Drag anywhere from the planet to Contact to draw three colour-changing strands of light. Scroll by touch or wheel to send streaks of starlight along both edges. Taps leave the page clear, including the email address. The H and flight surfaces stay clear.

Hold still on a word to send a ripple through its letters. Dragging and scrolling cancel the effect. Email addresses remain selectable. **Break** sits below the copyright line. It scrolls to the top, shatters the page, shows the novel cover and plays a short horror scene at the left edge. Escape exits early. Reduced motion uses fades.

**Work** lists ZERO: The Mystic Town (previously known as Intergalacto-1), Emptyness of the Darkness, YutiOS, CheckIT, Hollow and PlanIT. Each opens its own page in a new tab. Use **Expand artwork**, then Escape or **Close** to return.

Engraved covers sit in graphite frames. The animated red eye marks the novel at `?work=book`.

**Project Archive** (`?play#lab`) lists Orvyn, CareOBrain and Life4.54B. Select a row for details, use the arrows to switch projects and choose **All projects** to return.

**Text portfolio** (`?play#classic`) presents the same projects, education, skills and contact links in a reading view.

In Hollow, the **H** returns home. Switch between Realistic, Earthrise and Eclipse during flight and landing. Use the visual style menu to show or hide the traveller.

The game, Hollow and Orvyn have an optional **Enter scene** button. The arrows step through four views. Project descriptions and links also work without WebGL.

### Backend case study

Open `?play#lab/orvyn` for an access-history design. The browser demo uses simulated data. The [Node.js and SQLite study](studies/orvyn/README.md) runs separately and includes five database tests. The shipped portfolio needs no database, account or backend service.

## Run locally

Use Node.js 22.12 or newer and npm.

```sh
npm ci
npm run dev
```

Run `npm run verify` for the tests and production build. Serve the contents of `dist/` on a static host. Relative URLs support a repository subdirectory. There is no paid service, API key, database or login in the application.

### GitHub Pages

Run `npm run pages` to test, build and update `docs/`. Commit the updated source and the complete generated directory together. In Settings → Pages choose **Deploy from a branch**, **main**, **/docs** and Save. The site lives at https://harsh02709.github.io/Harsh/ after deployment. The repository root contains the Vite source.

Treat `docs/` as generated output. Edit the source or `public/` and rebuild. The script checks the WebAssembly file, relative imports, assets and copied files. It replaces previous output including obsolete hashed bundles.

### Private browser checks

After `npm run verify`, install Playwright separately. Use `ORBIT_CHROMIUM` to point to an existing Chromium executable or install one with Playwright.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tools/browser-check.mjs
node tools/profile.mjs dist
```

Both scripts serve a production directory on loopback in temporary browser contexts. The browser check covers recruiter navigation, history, reduced motion, all 18 Earth events, Survey, simulated WebGL loss and nine fallback events. It also exercises the mobile project list, two-finger flight controls, 3D map, pinch zoom, ring controls, a skippable landing and the live Night Bloom sculpture. Set `ORBIT_SCREENSHOTS` to a local output directory to save event and mobile screenshots.

The profiler accepts a build directory and optional routes, for example `node tools/profile.mjs dist fly/2 rings/5`. See the [software rendering measurements](ROADMAP.md#software-rendering-measurements) for the test conditions and interpretation.

## Make it yours

| Change | Edit |
| --- | --- |
| Resume | Edit [art/resume.py](art/resume.py) or replace [public/Harsh-Khatri.pdf](public/Harsh-Khatri.pdf). |
| Work and archive | Append a record to `projects` or `experiments` in [src/showcase.js](src/showcase.js). Use unique `id` and `art` values, plus `name`, `category`, `kind`, `cover`, `alt`, `summary` and `tech`. Add `link` and `action` for public URLs. [src/collection.js](src/collection.js) derives the individual pages. |
| Contact, bio and skills | Edit [src/showcase.js](src/showcase.js), [src/Profile.jsx](src/Profile.jsx) and the fallback in [index.html](index.html). |
| Flight guide | [src/puppet.js](src/puppet.js) animates the traveller and scarf. [src/lookout.js](src/lookout.js) anchors the traveller to the terrain. |
| Multiverse, landing families and names | [src/worlds.js](src/worlds.js) and [src/geometry.js](src/geometry.js). Keep existing numeric IDs stable so bookmarks survive. |
| Landing artwork | [art/landforms.cpp](art/landforms.cpp) renders the default landscapes. [src/basin.js](src/basin.js), [src/overlook.js](src/overlook.js) and [src/umbra.js](src/umbra.js) build and light the other two landscapes. |
| Habitat notes and wildlife | [src/ecology.js](src/ecology.js) and [src/Wildlife.jsx](src/Wildlife.jsx) |
| Portal and atmospheric particles | [src/Journey.jsx](src/Journey.jsx), [engine/transit.h](engine/transit.h), [src/optics.js](src/optics.js) and [src/Transit.jsx](src/Transit.jsx) |
| Portfolio and explorer layout | [src/folio.js](src/folio.js), [src/folio.css](src/folio.css), [src/helm.css](src/helm.css) |

Run `python3 art/resume.py` from the project root with ReportLab installed. Set `LIBERATION_SANS_DIR` to the folder containing the regular and bold Liberation Sans TTFs.

## Travel

- Drag a planet to turn it. Use the wheel, a pinch, or the zoom buttons. The left and right arrow keys change worlds.
- Open **Star map**. The multiverse contains 256 fictional destinations. **Real systems** contains eight Solar System planets and eight known exoplanets. Use **Random world** to jump through a wormhole to a different fictional destination. Choosing a specific list entry takes you straight there. Choose **3D map** for the interactive chart. Drag to rotate, scroll or pinch to zoom, then select a point and tap its name. Keyboard users can focus the map and use left and right arrows, Enter and Home.
- Try Gemini Drift for crossed rings, The Hollow for a contact binary and Vesper Tide for a flattened ice giant. Open **Living worlds** and land on Serein to watch glasswings above the forest. Six fictional destinations have wildlife and field notes.
- In free flight, swipe up to look up and down to look down. Tap **…** for Star map, Wormhole and Reset flight. Touch anywhere on the stick to start at rest. Slide forward or back for thrust and sideways to steer. Hold **Boost** with your other thumb. On a keyboard use W, A, S, D. Arrow keys turn the camera. Space and C change altitude. Hold Shift while moving or press and hold **Boost** to accelerate. Tap a planet or approach it head-on to enter orbit. **Wormhole** brings you into free flight near a random fictional world. **Skip** completes the jump immediately. Escape cancels it before arrival. The system reduced-motion setting skips the tunnel and floating particles.
- On Saturn or another ringed world choose **Fly rings**. Drag to steer and cross the plane. Use the slider or W/S to change radius. Arrow keys steer and adjust altitude. Choose **Back to space** to return. Inactive flight controls reappear on input.
- Use the scan icon or **I** in space or free flight. Inspect the active render passes or compare the measured draw count and frame times as you change layers. Close the inspector to restore the original settings.
- Land to see the terrain and local weather. Select **Watch sky** and use the arrows beside the event name to switch sightings, or open **Sky log** to choose a pass. On Earth, follow a comet into the valley, watch the light return after a lunar eclipse or catch the Kilonova and Star flock. The comet strikes at 12 seconds and fades through black into the next event at 14 seconds. Other events last 22 seconds. Earth has 18 sightings with WebGL 2 and 10 without it. Tap the sky to aim. Tap the water while playing to send out a ripple. Drag to pan. Use the arrow keys to change sightings and Space to pause motion. The camera button cycles through Lookout, Waterline and High pass. WebGL adds a fourth view, **Survey**. Fly over the valley with the stick or WASD, use the height buttons or Q and E, and drag to aim. Select the expand icon to hide the controls, then tap the corner icon or press Escape to restore them. Sightings are saved on this device after a little over a second of viewing. Use **Visual style** to choose Realistic, Earthrise or Eclipse. Escape closes a panel or leaves the scene. The H mark returns home. Sound defaults to on and starts once the browser allows playback. The mute button saves your preference. Settings, last destination and discoveries are saved only in the current browser.
- Append `#classic`, `#projects/game`, `#lab/life454b`, `#about`, `#contact`, `#world/16`, `#fly/2`, `#rings/5` or `#land/32` to a deployed URL to open a section or destination directly.

## Build the optional assets

Compiled assets are checked in. Regular site edits need only Node.js.

- `npm run engine` compiles [engine/sky.cpp](engine/sky.cpp) with Clang and wasm-ld. An optional `YOWASP` environment variable can point to the installed YoWASP Clang JavaScript bundle.
- The optional image tools below use `@napi-rs/canvas`. Install it with `npm install --no-save --package-lock=false @napi-rs/canvas@0.1.100`.
- With g++ and OpenMP installed, run `node tools/vista.mjs` for the title and sky, `node tools/landforms.mjs` for the 12 landing views with depth, and `node tools/landforms.mjs storms` for the two gas maps. The tools read the checked-in source maps and require no network access.
- Run `node tools/vista.mjs horizon` to render the black hole from [art/horizon.cpp](art/horizon.cpp) with g++ and OpenMP. Run `magick public/cinema/horizon.webp -resize 1360x -quality 89 public/cinema/horizon-medium.webp` for the phone version. Run `node tools/covers.mjs` to regenerate the four original project covers from the local assets.
- After changing the list of worlds, their textures or their silhouettes, regenerate the miniature atlas with `node tools/atlas.mjs`. Commit the new `public/maps/atlas.webp` alongside the changes. The site uses the checked-in atlas at runtime.
- `npm run expedition` runs Blender 4.3 to rebuild the expedition character and its rendered poses. `npm run model` retains the earlier model generation workflow.

## Scope and credits

This is an artistic journey. The 256 worlds use deterministic procedural variation across eight shape families and nine landing families, with twelve reusable terrain views and seven selected landscapes in Realistic mode. Flying generates more sectors populated from that catalogue. Orbital scales, twin rings and exoplanet appearances are imaginative. Landings on gas giants are cloud-level scenes.

The sky uses [NASA Deep Star Maps 2020](https://science.nasa.gov/svs/deep-star-maps-2020/). Planet surfaces use [Solar System Scope](https://www.solarsystemscope.com/textures/) maps adapted under CC BY 4.0. See [the full credits and licences](public/NOTICE.txt). The foreground illustrations and sound assets were made for this project.

See [the implementation notes](ARCHITECTURE.md) for the rendering paths and [the release checklist](ROADMAP.md) for follow-up work.

### Guided flybys and rendering detail

Free flight gives you seven seconds at the controls after launch. Leave them idle or tap **Auto** for a continuous tour. Each planet gets a full orbit with a **Land** button. Tap the sky to reveal the controls. Drag, steer or boost to take over. Tap **Auto** again to keep automatic flight off. Reduced motion disables the tour. Flying into a planet opens its orbit just like tapping the planet.

Open the renderer inspector with **I** to see the largest visible material map separately from the render resolution. Flight and orbit start with a small material and refine it up to 2048 × 1024 using a worker. The renderer blends the terrain, clouds, shadows, lights and companion together. Data Saver keeps the small map.

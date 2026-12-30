# Release checklist

## Before sharing with employers

- Check the one-page résumé against any newer CV. Record the source, role and verified outcomes for Smriti-Saathi before writing its case study.
- Review skills, education, project descriptions and public contact links.
- Keep the Hollow source link pointed at the branch containing the current build.
- Check WebGL 2 on a laptop GPU and a physical Android phone, including performance during warm and cold launches, while dragging the twin giants, and while landing on a depth-mapped landscape. Verify touch gestures, reduced motion and keyboard use.
- Use the built static directory for public hosting when ready. A private preview and the public source branch are separate.

## Possible additions

- Review generated world names with a curated catalogue from the novel. Preserve numeric IDs for bookmarks.
- Expand the six existing field notes with additional habitat observations.
- Add approved in-game screenshots and verified production metrics as they become available.
- Profile the worker and the main-thread fallback on older mobile devices. Measure texture uploads, input delay and memory before increasing the cache size.

## Software rendering measurements

On 26 December 2026, we compared production builds of `e9d84915` and `8ecf5209` in separate temporary Chromium 158.0.8127.0 sessions on the same host. Both used SwiftShader, a 1440 × 900 viewport, Playwright 1.62.1 and the same `tools/profile.mjs`. Each scene ran for 4.5 seconds before an eight-second sample. The flight camera held its initial bearing. Active turns redraw the sky and can take longer.

The script counts clears of the primary WebGL canvas’s default framebuffer. The rate is the number of intervals divided by the time between the first and last clear. P95 is the 95th percentile of the intervals in milliseconds. Offscreen passes do not count as extra frames. Each pair below shows the earlier build followed by the new build.

| Scene | Submissions/s | P95 interval (ms) | Final drawing buffer (pixels) |
| --- | ---: | ---: | ---: |
| Earth · Watch sky | 3.5 → 9.4 | 1047 → 187 | 835 × 522 → 720 × 450 |
| Free flight near Earth | 7.2 → 12.1 | 372 → 129 | 835 × 522 → 979 × 612 |
| Homepage · Event Horizon | 13.6 → 18.2 | 142 → 105 | 864 × 540 → 835 × 522 |
| Gemini Drift · Close view | 8.3 → 13.7 | 186 → 106 | 653 × 653 → 673 × 673 |
| Saturn · Ring flight | 9.3 → 12.3 | 190 → 132 | 763 × 477 → 820 × 513 |

These are short, single runs with adaptive resolution. The observatory trades some resolution for lower render time. Load and shader compilation can change the results between runs. These measurements exclude physical display presentation and input latency. Validate frame pacing, memory and thermals on a phone and laptop GPU before making hardware performance claims.
## Moonrise build measurements

On 26 December 2026, `tools/profile.mjs` ran in Chromium 158 with SwiftShader on a 1440 × 900 viewport. Each sample covers eight seconds after a 4.5 second warm-up. These counts measure WebGL submissions. They cannot establish a physical GPU or phone frame rate.

| Scene | Submissions/s | P95 interval (ms) | Drawing buffer |
| --- | ---: | ---: | ---: |
| Night Bloom | 30.0 | 34 | 668 × 596 |
| Earth · Watch sky | 10.9 | 149 | 720 × 450 |
| Earth · Free flight | 9.6 | 234 | 835 × 522 |
| Gemini Drift | 17.9 | 82 | 673 × 673 |
| Saturn · Ring flight | 17.8 | 104 | 820 × 513 |

The first free-flight pass with live wings in a second software context measured 6.9 submissions/s at 979 × 612. The follow-up used a smaller adaptive minimum and a pre-rendered wing cycle on software graphics. Both changes were present in the second run, so the individual effects are unknown. Slow flight and sky frames remain a priority for hardware profiling.

# Release checklist

## Before sharing with employers

- Replace the clearly marked sample PDF and change its label in the portfolio data.
- Review skills, education, project descriptions and public contact links.
- Keep the Orbit source link pointed at the branch containing the current build.
- Check WebGL 2 on a laptop GPU and a physical Android phone, including performance while dragging a twin planet. Verify touch gestures, reduced motion and keyboard use.
- Use the built static directory for public hosting when ready. A private preview and the public source branch are separate.

## Possible additions

- Replace placeholder world names with a curated catalogue from the novel. Preserve numeric IDs for bookmarks.
- Add short, optional field notes to individual planets.
- Add a verified screenshot gallery and a short engineering case study for each major project.
- Move heavy surface generation to a worker if slower mobile devices need it. Measure texture upload, input delay and memory before increasing resolution.

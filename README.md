# FieldScope

FieldScope is a standalone browser application for planning a two-camera sports recording rig. Explore camera placement, focal length, horizontal overlap and ground coverage in a shared 3D scene, two camera views and a schematic panorama.

[Project website](https://wendibus.github.io/FieldScope/) · [Open Planner](https://wendibus.github.io/FieldScope/planner.html)

The website language selector also controls the language used when opening the planner. Share a language-specific link with `?lang=de`, `?lang=en` or `?lang=es`. Explicit links take priority over the saved browser preference; new visitors without a preference start in English. Repository documentation remains in English.

## Website deployment

The project website and planner, both available in German, English and Spanish are hosted on GitHub Pages. The `Publish FieldScope website` workflow tests, lints and builds each push to `master`, then publishes only `dist`. Configure the repository's Pages source as **GitHub Actions**. The planner runs entirely in the browser; no application server or account is required.

To preview the hosted layout locally:

```sh
FIELDSCOPE_HOSTED=true FIELDSCOPE_BASE=/FieldScope/ npm run build
FIELDSCOPE_BASE=/FieldScope/ npm run preview
```

Open the printed server address with `/FieldScope/` appended. Hosted builds show the project website at that path and the planner at `planner.html`. Normal local builds open the planner directly.

The hosted planner checks `version.json` every 15 seconds and offers the same idle reload and saved-setting restoration as the local app. New versions are built and deployed by GitHub Actions; the hosted browser never installs dependencies or contacts the local update server.

## Run locally

Requires Node.js 22.12 or newer.

```sh
npm ci
npm start
```

Open the local URL printed by the server (normally `http://127.0.0.1:5173/`). Imported lens profiles stay in your browser. The app has no accounts or telemetry. Language and the current planning configuration are stored locally in the browser so updates can restore them. Profile contents are not uploaded.

For source development without repository auto-updates, use `npm run dev`.

```sh
npm test
npm run build
npm run lint
npm run preview
```

## Sports and languages

- Basketball: 28 × 15 m, indoor hall, baskets with backboards, rims and nets.
- Futsal: 40 × 20 m, indoor hall, 3 × 2 m goals and futsal markings.
- Football: 105 × 68 m outdoor field, 7.32 × 2.44 m goals and football markings.
- Handball: 40 × 20 m indoor court, 3 × 2 m goals, 6 m goal areas, dashed 9 m free-throw lines and 7 m marks. Based on [IHF court guidelines](https://www.ihf.info/sites/default/files/2025-07/09A%20-%20Rules%20of%20the%20Game_Indoor%20Handball_E.pdf).
- American football: 109.728 × 48.768 m (120 × 53⅓ yards), including two 10-yard end zones, NFL-style yard lines and hash marks, and goalposts. Based on [NFL Rule 1](https://operations.nfl.com/rules-officiating/2026-nfl-rulebook).
- Rugby union: 120 × 70 m total, including two 10 m in-goal areas around a 100 m field of play, try lines, 22 m lines, dashed markings and H-shaped posts. Based on [World Rugby Law 1](https://passport.world.rugby/laws-of-the-game/laws-by-number/1-the-ground).
- Interface languages: German, English and Spanish. The selected language persists between visits.

These are editable planning presets, not venue certification. Football dimensions and markings follow [IFAB Law 1](https://www.theifab.com/laws/latest/the-field-of-play/); futsal geometry is based on [the FA's published FIFA futsal pitch rules](https://www.thefa.com/football-rules-governance/lawsandrules/laws/futsal/law-1---the-pitch). Changing field dimensions does not redefine the sport's fixed marking distances.

## Position, optics and overlap

The rig is placed outside the right touchline. Offset zero is the halfway line; positive and negative offsets move along that touchline. Height is measured above the ground. Enter focal length and both sensor dimensions directly for each camera; commit numerical edits with Enter or by leaving the field. Module spacing is measured between the optical centres.

Horizontal field of view is `2 × atan(sensor width / (2 × focal length))`. Target overlap is the intersection of the two horizontal angular intervals divided by the **smaller** horizontal field of view, expressed as a percentage. At 0% the intervals just touch; at 100% the smaller interval is completely contained in the larger. This is a yaw-angle planning measure, not a measured image-pixel overlap after lens correction. Camera spacing and near-field parallax can change real stitching overlap.

Changing focal length or sensor size preserves target overlap by adjusting the angle between cameras. Directly changing that angle updates the overlap target instead. Rig direction rotates the pair; downward tilt applies equally to both cameras.

Ground overlap is reported separately as the percentage of the **entire field** visible to both cameras. It is not the same metric as target angular overlap.

Lens profile import requires positive image width, height and focal entries `fx` and `fy` in a camera matrix. Distortion coefficients are not applied. Manual optics changes clear the imported profile label.

## Magic wand

Two searches run in a Web Worker so the interface remains responsive:

1. **Find position** varies touchline distance, halfway-line offset and mounting height inside editable minimum/maximum bounds. It preserves optics, direction, tilt, module spacing and angular overlap. The indoor hall width expands if necessary to contain the proposed camera position.
2. **Find direction** preserves position, optics and module spacing. It searches rig yaw from −170° to −10° and downward tilt from 0° to 85°, maintaining target angular overlap.

The objective is the proportion of a uniform ground grid (including field boundaries) visible to at least one camera. A coarse search followed by local refinement returns a candidate; equal scores favour less change from the starting setup. It is a bounded heuristic, not a guarantee of the global optimum or optimal video quality. A separate 80 × 80 grid reports before/after coverage.

Review the proposed numbers and estimated coverage, then apply or discard. Applying a suggestion enables undo. Search can be cancelled, and editing a setup invalidates the outstanding suggestion. An explicit message reports when full coverage was not found. The optimizer does not change focal lengths or sensor dimensions to obtain a better result.

## Rendering and limitations

The scene includes seven 1.83 m human scale figures, sports equipment, and indoor walls, windows and ceiling lights. The orbit view is a cutaway; camera views show the closed hall. Football, American football and rugby union are outdoors. End zones and in-goal areas count toward coverage. Their preset depths stay fixed when the total length is edited. Markings are schematic; field numbers, every minor marking and sport-specific player equipment are not modeled.

Blue indicates camera A, orange camera B, and teal their shared ground coverage. Dark panorama regions are outside the modeled capture area. The 200° × 100° panorama uses a common virtual viewpoint. It is not a stitched video or an image-quality prediction. Lens distortion, motion, seam blending, real calibration and parallax are not simulated. Scene surfaces use a lightweight painter renderer; fine occlusion is approximate. Coverage percentages do not subtract people or equipment occlusion. Fixed panorama framing can crop extreme camera angles.

## Development

- `src/geometry.ts`: camera projection and sampled ground coverage.
- `src/planner.ts`: angular overlap and bounded search.
- `src/optimizer.worker.ts`: background search entry point.
- `src/sports.ts`: presets and field markings.
- `src/scene.ts`: equipment, people and venue intersections.
- `src/i18n.ts`: complete English, German and Spanish interface dictionary.

Repository documentation, issue descriptions and commit messages use English. Keep personal profiles, precise location information, credentials and private files out of version control.

## License

Copyright © 2026 FieldScope contributors. Licensed under **AGPL-3.0-only**, matching Reco Installer and its documented Reco video-stitcher license. See [LICENSE](LICENSE). No warranty is provided; redistribution and modification are permitted under its terms. Third-party dependencies retain their own licenses.

The application exposes License and Source code links. The source is available in this public repository. When hosting a modified version, make the corresponding source of that version accessible to users and update the source link if necessary. Keep `public/LICENSE.txt` identical to `LICENSE`.

## Automatic updates

`npm start` starts the local production server, bound to `127.0.0.1` only. It checks `origin/master` on startup and every five minutes. Updates are fetched from the public repository without requiring a GitHub account or token. The update panel is translated into all three interface languages and provides a manual check button.

Only the configured `wendibus/FieldScope` GitHub remote is accepted. A changed remote, rewritten history, uncommitted source changes, network errors or failed tests/builds leave the current release running. No `git pull`, reset or checkout overwrites local source files.

Candidates are exported into ignored `.fieldscope/releases/<commit>` directories. Dependencies are installed with `npm ci --ignore-scripts`; tests and the production build must succeed before the server switches its active directory. Existing hashed assets from recent releases remain available during the running server session. The active release pointer is saved atomically for restart. The checked-out source branch is not advanced automatically. Keep `.fieldscope/` private and out of version control; releases contain dependencies and build outputs and may consume disk space over time.

The browser checks the running server every 15 seconds. After a successful activation it reloads following 15 seconds without input, provided no input field is focused and no optimizer is running. Sport, camera settings, overlap target and search limits are restored. Automatic reload pauses if browser storage is unavailable. Language is also retained. Unapplied optimizer suggestions and camera orbit position are not retained.

These updates apply to the served browser application. Changes to the updater/server itself require updating the source checkout and restarting `npm start`. The process runs while its terminal session remains active; it does not install a system login item. Set `PORT` to use another local port. `npm run dev` remains the development workflow and does not fetch or install repository updates.

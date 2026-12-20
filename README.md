# In Every Lifetime — A Birthday Love Letter to Jagan

A mobile-first romantic keepsake for **Jagan**, made by **Samhitha**. The site remains a static HTML/CSS/JavaScript experience, preserving all five original photographs and the spirit of their captions while refining one awkward caption and the chapter pacing. It also retains the birthday interactions and adds a Telugu wedding-memory chapter, a longer letter, seven promises, a locally saved everyday-dream list, and printable/generatable husband-ship certificate keepsakes.

## Personalize

See [`PERSONALIZE.md`](PERSONALIZE.md) for the field-by-field editing guide. `assets/content.js` is the single content configuration: names, Telugu opening/signature, wish copy, wedding moments, admiration, notes, promises, ordinary-life dreams, optional media paths, wallpaper crop, and simple/together/long-distance finale mode. Wedding and birthday dates remain blank because none were supplied. Optional media paths remain empty unless you add genuine, permission-cleared local files. Only the five original couple photographs are present; no wedding-specific or uniform photo was supplied. The wallpaper and certificate are generated locally in the browser.

The 1200 × 630 social preview is `images/social-preview.png`. Before sharing, update the Open Graph/Twitter production origin in `index.html` to the actual deployed domain; the documented example hostname has not been deployed or verified.

## Memories

1. **My favourite hug, caught on camera. 😍**
2. **You and me at our World ❣️**
3. **Take a Sip or slip 😁**
4. **Finally we've reached 😌**
5. **Sreemathi tho Sreevaaru 😘**

The gallery supports previous/next buttons, thumbnails, keyboard arrow keys, touch swiping, and a full-screen photo viewer.

## Cinematic experience

The site remains plain HTML, CSS, and browser JavaScript—no framework or build step. It includes organic candle flames and smoke, an optional microphone-controlled candle wish, a timed particle-heart/firework finale, replay, reduced-motion alternatives, and the original optional generative instrumental.

The cinematic presentation layer loads Lenis 1.1.18 and Three.js 0.170.0 as ES modules from `esm.sh` through an import map. `assets/playhead.js` owns the single smooth-scroll/playhead loop, chapter state, pointer parallax, progress spine, and Lenis navigation. `assets/scene3d.js` renders the custom GLSL nebula, bokeh particles, orbital rings, constellations, ribbons, spline camera, and finale heart. If WebGL or the CDN is unavailable, the static gradient design and every interaction remain usable.

Microphone access is requested only after pressing **Use my breath** and requires HTTPS (or localhost). Audio is analysed locally with Web Audio; nothing is recorded or uploaded. The detector is a practical heuristic, not a guarantee, and **Tap to blow** remains available. Microphone tracks and audio contexts are stopped on completion, cancellation, errors, page exit, or when the tab is hidden.

## Deploy on Vercel

This repository is ready for a zero-configuration static deployment.

1. Push the repository to GitHub.
2. In Vercel, choose **Add New… → Project** and import the repository.
3. Use **Other** as the framework preset, leave the build command empty, and keep the root directory as the repository root.
4. Select **Deploy**.

No environment variables, API keys, database, or backend are required. The included `vercel.json` adds safe browser headers and long-lived caching for the photographs. The page now sends `noindex,nofollow,noarchive`, but this is not access control: anyone with the URL can still open the static content. Use Vercel deployment protection or another real access-control layer if the photos and messages should be restricted. No analytics or third-party trackers were added.

To deploy with the Vercel CLI instead:

```bash
vercel --prod
```

## Preview locally

From the repository root:

```bash
python3 -m http.server 3000
```

Then open `http://localhost:3000`.

## Project structure

- `index.html` — the complete birthday experience
- `assets/styles.css` — visual design, responsive layouts, and motion
- `assets/script.js` — interactions, cinematic sequencing, and the five-memory gallery data
- `assets/breath.js` — explicit-permission microphone capture and adaptive breath analysis
- `assets/celebration.js` — staged Canvas 2D celebration and cleanup
- `assets/playhead.js` — Lenis smooth scroll and central reactive playhead
- `assets/scene3d.js` — Three.js/WebGL cinematic background with GLSL shaders
- `assets/fonts/` — self-hosted Cormorant Garamond, DM Sans, and Great Vibes fonts
- `images/` — the five original photographs and caption emoji illustrations
- `favicon.svg` — a small matching wax-seal icon
- `vercel.json` — Vercel deployment settings
- `jagan-birthday-surprise.zip` — the original source package, kept for reference

To change a caption or photo order later, edit the `memories` array near the top of `assets/script.js`.

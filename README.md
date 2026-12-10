# Our Little World

A romantic, static birthday keepsake for **Jagan**, made with love by **Samhitha**.

The original birthday experience has been preserved and upgraded with a real five-photo memory gallery. Every photograph is included in the repository and appears in the requested order with its exact caption.

## Memories

1. **Best Hug infront of camera 😍**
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

No environment variables, API keys, database, or backend are required. The included `vercel.json` adds safe browser headers and long-lived caching for the photographs.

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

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
- `assets/script.js` — interactions and the five-memory gallery data
- `assets/fonts/` — self-hosted Cormorant Garamond, DM Sans, and Great Vibes fonts
- `images/` — the five original photographs and caption emoji illustrations
- `favicon.svg` — a small matching wax-seal icon
- `vercel.json` — Vercel deployment settings
- `jagan-birthday-surprise.zip` — the original source package, kept for reference

To change a caption or photo order later, edit the `memories` array near the top of `assets/script.js`.

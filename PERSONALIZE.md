# Personalize the birthday story

The site is plain HTML, CSS, and browser JavaScript. There is no build step. Start with **`assets/content.js`**: the first object, `window.LoveLetterContent`, is the one content configuration to edit. `window.BIRTHDAY_CONTENT` is a compatibility alias; edit the first object, not the alias.

## Safe, quick edits

- `husband`, `wife`, `teluguSignature`: names/signature used across the story and keepsakes.
- `openingLines`: four short Telugu opening lines. Keep them in the same order; Telugu is rendered with the bundled local font.
- `cakePrompt`, `cakeWish`, `cakePostscript`: the wish interaction copy.
- `newlywedMoments`: ordinary, personal married-life memories. Replace these suggestions with things that are genuinely yours.
- `reasonTitles`, `loveReasons`, `notes`, `balloonSecrets`, `promises`, `dreams`: edit freely; retain one reason per title and seven notes/promises if you want the existing layout and labels to match.
- `finalSurpriseMode`: `simple` (the default), `together`, or `long-distance`. The mode only changes the final invitation text; it does not assume where either person is.
- `wallpaperPhotoPath`, `wallpaperFocalPoint`, `wallpaperCaption`: select one of the existing local photographs, tune the crop (`"50% 42%"`), and edit its short line. The generated 1440 × 3200 JPEG is made locally in the browser; images are not uploaded.
- `photos`: the five existing local photographs, their captions, accessible descriptions, and focal points. Keep accurate descriptions and do not describe details that are not visible.
- `musicPath`, `voiceNotePath`, `birthdayVideoPath`, `handwrittenLetterPath`: optional **real, locally stored, permission-cleared** files. Leave each as an empty string if absent. The page does not synthesize or upload personal voices and does not bundle music. Audio/video playback begins only after the visitor presses the media controls.

Dates remain blank unless you provide them. No employer, profession, shared tradition, gift, recording, or wedding date is assumed. Do not use `personalLetter` to put sensitive information in a publicly accessible deployment. Static-site content is downloadable by anyone who can open the URL.

## Keepsakes and final reveal

- “Print certificate” opens the browser print dialog with the certificate selected; choose **Save to PDF** there for a PDF copy. “Save certificate image” creates a personalized PNG locally.
- “Open full-size wallpaper” prepares a local 1440 × 3200 image. Save it from the opened tab (or use its download link).
- The letter’s **Print** action likewise lets you print or save the letter as a PDF.
- The folded final note appears after the celebration stage completes. It is intentionally progressive and skippable by simply scrolling past it. The default final prompt is a simple real-world hug invitation.

## Social preview and production origin

`images/social-preview.png` is a 1200 × 630 preview using one of the supplied photographs. The Open Graph/Twitter tags in `index.html` currently point to `https://in-every-lifetime.vercel.app/`. **Before sharing publicly, replace that origin in `og:url`, `og:image`, and `twitter:image` with the actual production origin assigned to your Vercel project.** This repository has not been deployed, so that example hostname has not been verified or reserved. `noindex` discourages indexing; it is not access control. Use Vercel Deployment Protection if this personal content must be restricted.

## Local preview and deployment

From the repository root, run `python3 -m http.server 3000`, then visit `http://localhost:3000`. For Vercel, import this repository, choose the **Other** preset, leave the build command empty, use the repository root, and deploy. There is no build command. Check the final domain and social preview before sharing. Do not deploy before you have added any intended real media, reviewed the personal copy, and configured access protection if needed.

# sid.brm · Photography & Film

Portfolio and booking website for **sid.brm**, a photographer and filmmaker crafting stories with light, mood and real emotion.

Plain HTML, CSS and JavaScript with no build step, framework or backend. Open `index.html` or host the folder anywhere static (GitHub Pages, Netlify, Vercel).

## Sections
Hero · Work gallery (filters + lightbox) · Services · How it works · About · Book a shoot · FAQ · Links · Footer

## Pages (tab mode)
The site is one file, but each part shows as its own page: Home, Work, Services (with How it works), About, Book (with the FAQ) and Links. Every `#link` jumps straight to its page; the Back button works, and a shared link such as `.../#links` opens on that page. On phones a tab bar at the bottom (Home, Work, Services, Book, About, Links) jumps between pages with one tap, and there is no ☰ menu. FAQ sits on the Book page, under the form. Add `?shot` to the address to see the old long single page (used for full-page screenshots).

## Features
- **Gallery:** filter by Portraits / Graduation / Outdoor, with a full-screen viewer (keyboard arrows, swipe, Esc).
- **Booking:** the form writes a ready-to-send message. A thank-you animation follows (colour wipe, logo pop, confetti), then a button opens Instagram DMs. Nothing is sent to a server.
- **Background music:** an original calm loop (`assets/audio/sidbrm-ambient.mp3`). It never autoplays. A single round icon in the bottom-left corner turns it on and off, and the M key toggles it. It fades in and out, pauses when the tab is hidden, and remembers the visitor's choice.
- **Links:** the on-site link tree. Full gallery opens the Work page here; plus Instagram, WhatsApp, Telegram and email.
- **Photography props:** 3D camera, lens, film reel, clapperboard and cinema camera in the brand colours (`assets/props/`). They float around the hero, the gallery, the steps, About and booking. The ticker is styled as a film strip, and gallery photos show viewfinder focus brackets and a REC dot on hover.
- **Layout:** phone-first and accessible (keyboard focus, alt text, reduced-motion support).

## Structure
```
index.html
css/tokens.css        brand tokens (colours, fonts, stacked-sticker style)
css/site.css          site styles
css/fonts/            Bebas Neue (SIL Open Font License)
js/site.js            gallery, lightbox, menu, booking animation, music
assets/work/          photos
assets/brand/         logos, badge, favicons
assets/icons/         line icons (lime/ = coloured versions)
assets/props/         3D camera / lens / reel / clapper / cine camera (WebP)
assets/audio/         background music
```

## Brand
- **Colours:** Jet `#0B0B0C`, Acid `#D4FF3A`, Violet `#8B3DFF`, Chalk `#F4F4F1`, Concrete `#9A9A96`
- **Type:** Bebas Neue (headlines, slanted −9°) and JetBrains Mono (labels, via Google Fonts)

## Updating photos
Replace the files in `assets/work/`, keeping the names, or edit the `WORK` list at the top of `js/site.js`. Use full-resolution JPGs around 1600 px wide for the sharpest result.

© 2026 sid.brm. Photos, logo and music are all rights reserved.

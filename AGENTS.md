# AGENTS.md

## Goal
Fun invitations for people who want to build with us at Enki.

## Content
- Keep it short: mission first, few details.
- Write in plain, warm language. English only for now.
- Don't invent facts about Enki.
- Ask before assuming.

## Design
- Colours: #E63946, #1D3557, #FCBF49, #A8DADC, #F1FAEE, #2B2D42. Only the blobs that visitors paint may use others, from `PALETTES` in `src/hall/palette.js`.
- Font: "Helvetica Neue", Helvetica, Arial, sans-serif
- Pixelify Sans is allowed for the cinema and the bridge game (screen, signs, speech bubbles, short messages) and the main headline.
- Playful. The background is a light tile of blobs (`src/assets/background.svg`) that repeats.
- Works well on a phone.

## Run it
- Vue 3 and Vite, built to static files. Needs Node 22.12 or newer.
- `npm install` once, then `npm run dev` and open http://localhost:5173.
- `npm run build` writes the site to `dist/`. `npm run preview` serves that build.
- The seats in the hall (`src/seats.js`) and the form (`src/application.js`) save to Firebase through `src/firebase.js`. The form takes along the visitor's trail (`src/trail.js`) and their ideas from the bridge game (`src/ideas.js`), which wait in the browser until then. `firestore.rules` checks every entry and `storage.rules` every file, so change them together. Setup is in `README.md`.
- `npm run check` builds the site into `dist-check/` with made-up Firebase values and plays the film in a browser, as CI does on every push. Run it after every change, then look at the screenshots in `test-results/`: broken letter shapes pass the check. First time: `npx playwright install chromium`.
- All text lives in `content/invitation.md`. The build stops and says why if something is missing there.
- Commit and push only when the owner asks. Then stay on `main` and push straight to it, without a branch or pull request.

## Every invitation has
- Something to play with.
- A hidden layer for people who look under the hood.
- A way to tell us "what would you change?" Planned as its own feature, so its absence is intended.

## Safety
This repo is public. Never commit keys, visitor entries or internal notes.
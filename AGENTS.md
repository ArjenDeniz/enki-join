# AGENTS.md

## Goal
Fun invitations for people who want to build with us at Enki.

## Content
- Keep it short: mission first, few details.
- Write in plain, warm language. English first, then Turkish.
- Don't invent facts about Enki.
- Ask before assuming.

## Design
- Colours: #E63946, #1D3557, #FCBF49, #A8DADC, #F1FAEE, #2B2D42
- Font: "Helvetica Neue", Helvetica, Arial, sans-serif
- Pixelify Sans is allowed for the cinema (screen, speech bubbles) and the main headline.
- Playful, with soft blobs and liquid movement.
- Works well on a phone.

## Run it
- Vue 3 and Vite, built to static files. Needs Node 22.12 or newer.
- `npm install` once, then `npm run dev` and open http://localhost:5173.
- `npm run build` writes the site to `dist/`. `npm run preview` serves that build.
- All text lives in `content/invitation.md`. The build stops and says why if something is missing there.
- Leave commits and pushes to the owner.

## Every invitation has
- Something to play with.
- A hidden layer for people who look under the hood.
- A way to tell us "what would you change?"

## Safety
This repo is public. Never commit keys, visitor entries or internal notes.
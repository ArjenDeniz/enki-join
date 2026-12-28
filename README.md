# What is this repo?

This repository is where we make fun invitations for people who want to
build with us at Enki.

## What is Enki?

Enki bridges the gap between cultural events and their audiences. We
connect people with events and with each other, so that a cultural
moment lasts beyond the event itself.

## Say hello

Want to build with us? Tell us why Enki interests you, and show us
something you've made if you have it.

info@enkisocial.com

## Where do the ideas from the game go?

The bridge game saves each visitor's three ideas in Firestore, in the
collection `ideas`. The page can only add entries. We read them in the
Firebase console.

To connect it, put the two web app values of the Firebase project in a file
named `.env.local`, which stays out of git, or in the settings of the site's
host:

```
VITE_FIREBASE_PROJECT=enki-ekip
VITE_FIREBASE_API_KEY=web-api-key
```

`npm run dev` uses them too, so ideas sent while trying things out are saved
for real. `npm run check` never sends anything.

After a change to `firestore.rules`, publish it: `firebase deploy --only firestore:rules --project enki-ekip`

## Looking under the hood?

Great! There are a few things hidden in the page. Tell us if you find them. 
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

## Where do the blobs, the ideas and the form go?

Visitors paint a blob and seat it in the hall. Blobs are saved in Firestore, in
the collection `seats`, and show to everyone right away. The hall seats the
newest 60. To remove a blob, delete its entry in the Firebase console.

The form below the cinema saves its answers in Firestore, in the collection
`applications`, and an attached file in Storage, at the place named in the
entry's `file`. Two more things go with it. `trail` holds what the visitor did
on the page, line for line as they read it under the form in "Your trail".
`ideas` holds the ideas they laid in the bridge game. Both wait in the
visitor's browser until they send the form, so nothing reaches us from someone
who never writes. The page can only add entries. We read them in the Firebase
console. Ideas sent before the game lost its own send button are in the
collection `ideas`.

To connect it, put the two web app values of the Firebase project in a file
named `.env.local`, which stays out of git, or in the settings of the site's
host:

```
VITE_FIREBASE_PROJECT=enki-ekip
VITE_FIREBASE_API_KEY=web-api-key
```

`npm run dev` uses them too, so what you send while trying things out is saved
for real. `npm run check` never sends anything.

After a change to `firestore.rules` or `storage.rules`, publish them: `firebase deploy --only firestore:rules,storage --project enki-ekip`

## Looking under the hood?

Great! There are a few things hidden in the page. Tell us if you find them. 
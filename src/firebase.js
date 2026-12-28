// What the page saves goes to Firebase through its REST APIs, which saves loading the whole Firebase SDK.
// firestore.rules and storage.rules let anyone add. Only the seats in the hall can be read.
const PROJECT = import.meta.env.VITE_FIREBASE_PROJECT
const KEY = import.meta.env.VITE_FIREBASE_API_KEY

export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => b.toString(16).padStart(2, '0')).join('')

function checkSetup() {
  if (!PROJECT || !KEY) throw new Error('This has nowhere to go: VITE_FIREBASE_PROJECT and VITE_FIREBASE_API_KEY are not set.')
}

// Adds one entry to Firestore and stamps it with the time.
export async function addEntry(collection, id, fields) {
  checkSetup()
  const documents = `projects/${PROJECT}/databases/(default)/documents`
  const response = await fetch(`https://firestore.googleapis.com/v1/${documents}:commit?key=${KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify({
      writes: [{
        update: { name: `${documents}/${collection}/${id}`, fields },
        updateTransforms: [{ fieldPath: 'time', setToServerValue: 'REQUEST_TIME' }],
        currentDocument: { exists: false },
      }],
    }),
  })
  // 409: this entry is already there. An earlier try arrived, only its answer got lost.
  if (!response.ok && response.status !== 409) throw new Error(`Firestore answered ${response.status}.`)
}

// The newest entries of a collection, newest first.
export async function newestEntries(collection, limit) {
  checkSetup()
  const response = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents:runQuery?key=${KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify({
      structuredQuery: { from: [{ collectionId: collection }], orderBy: [{ field: { fieldPath: 'time' }, direction: 'DESCENDING' }], limit },
    }),
  })
  if (!response.ok) throw new Error(`Firestore answered ${response.status}.`)
  return (await response.json()).filter((row) => row.document).map((row) => row.document.fields)
}

// Puts one file in Storage. Ten minutes, because a big file on a slow phone takes a while.
export async function uploadFile(path, file, type) {
  checkSetup()
  const response = await fetch(`https://firebasestorage.googleapis.com/v0/b/${PROJECT}.firebasestorage.app/o?uploadType=media&name=${encodeURIComponent(path)}`, {
    method: 'POST',
    headers: { 'Content-Type': type },
    signal: AbortSignal.timeout(600000),
    body: file,
  })
  if (!response.ok) throw new Error(`Storage answered ${response.status}.`)
}

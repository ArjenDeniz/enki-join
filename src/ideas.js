// The visitor's ideas for the bridge, and how they reach us.
// They live here, so closing the game does not lose them.
import { reactive } from 'vue'

export const IDEAS = 3
export const MAX_LENGTH = 80
export const bridge = reactive({ ideas: [], sent: false })

const PROJECT = import.meta.env.VITE_FIREBASE_PROJECT
const KEY = import.meta.env.VITE_FIREBASE_API_KEY

const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => b.toString(16).padStart(2, '0')).join('')
let id = newId()

export function startOver() {
  bridge.ideas = []
  bridge.sent = false
  id = newId()
}

// Adds one entry to Firestore through its REST API, which saves loading the whole Firebase SDK.
// firestore.rules lets anyone add an entry and nobody read one.
export async function sendIdeas() {
  if (!PROJECT || !KEY) throw new Error('The ideas have nowhere to go: VITE_FIREBASE_PROJECT and VITE_FIREBASE_API_KEY are not set.')
  const documents = `projects/${PROJECT}/databases/(default)/documents`
  const response = await fetch(`https://firestore.googleapis.com/v1/${documents}:commit?key=${KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify({
      writes: [{
        update: {
          name: `${documents}/ideas/${id}`,
          fields: { ideas: { arrayValue: { values: bridge.ideas.map((stringValue) => ({ stringValue })) } } },
        },
        updateTransforms: [{ fieldPath: 'time', setToServerValue: 'REQUEST_TIME' }],
        currentDocument: { exists: false },
      }],
    }),
  })
  // 409: this entry is already there. An earlier try arrived, only its answer got lost.
  if (!response.ok && response.status !== 409) throw new Error(`Firestore answered ${response.status}.`)
  bridge.sent = true
}

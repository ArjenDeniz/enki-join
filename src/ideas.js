// The visitor's ideas for the bridge, and how they reach us.
// They live here, so closing the game does not lose them.
import { reactive } from 'vue'
import { addEntry, newId } from './firebase.js'

export const IDEAS = 3
export const MAX_LENGTH = 80
export const bridge = reactive({ ideas: [], sent: false })

let id = newId()

export function startOver() {
  bridge.ideas = []
  bridge.sent = false
  id = newId()
}

export async function sendIdeas() {
  await addEntry('ideas', id, { ideas: { arrayValue: { values: bridge.ideas.map((stringValue) => ({ stringValue })) } } })
  bridge.sent = true
}

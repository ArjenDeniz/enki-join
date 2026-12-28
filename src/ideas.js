// The visitor's ideas for the bridge. They go with the form (src/application.js).
// The browser keeps them until then, so closing the game or coming back another day does not lose them.
import { reactive } from 'vue'

export const IDEAS = 3
export const MAX_LENGTH = 80
const KEEP = 'ekip-ideas'

// Some browsers block storage. Then the ideas last until a reload.
function kept() {
  try {
    const ideas = JSON.parse(localStorage.getItem(KEEP))
    return Array.isArray(ideas) ? ideas : []
  } catch { return [] }
}
function keep() { try { localStorage.setItem(KEEP, JSON.stringify(bridge.ideas)) } catch { /* blocked */ } }

export const bridge = reactive({ ideas: kept() })

export function layIdea(text) {
  bridge.ideas.push(text)
  keep()
}

export function startOver() {
  bridge.ideas = []
  keep()
}

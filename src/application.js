// How the form reaches us: the file goes to Storage. The answers, the file's place there, the visitor's trail
// and their ideas from the bridge go to Firestore.
import { addEntry, newId, uploadFile } from './firebase.js'
import { bridge } from './ideas.js'
import { trailLines } from './trail.js'

export const MAX_FILE = 10 * 1024 * 1024
export const ACCEPT = 'image/*,.pdf,.zip'

// Browsers disagree on the type of a zip, and some give none, so the name decides.
export function fileType(file) {
  if (file.type.startsWith('image/')) return file.type
  if (/\.pdf$/i.test(file.name)) return 'application/pdf'
  if (/\.zip$/i.test(file.name)) return 'application/zip'
}

const id = newId()
let uploaded = {}

// After a failed try, the same file is not uploaded again.
export async function sendApplication(answers, file) {
  const filled = { ...answers }
  if (file) {
    if (uploaded.file !== file) {
      const path = `applications/${newId()}/${file.name}`
      await uploadFile(path, file, fileType(file))
      uploaded = { file, path }
    }
    filled.file = uploaded.path
  }
  const fields = Object.entries(filled).filter(([, text]) => text).map(([name, stringValue]) => [name, { stringValue }])
  const list = (texts) => ({ arrayValue: { values: texts.map((stringValue) => ({ stringValue })) } })
  const entry = { ...Object.fromEntries(fields), trail: list(trailLines()) }
  if (bridge.ideas.length) entry.ideas = list(bridge.ideas)
  await addEntry('applications', id, entry)
}

import { readFileSync } from 'node:fs'
import vue from '@vitejs/plugin-vue'
import { defineConfig, loadEnv } from 'vite'
import { parseInvitation } from './src/parseInvitation.js'

const file = new URL('./content/invitation.md', import.meta.url)
const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')

// Checks the text file and writes its title and description into the HTML, where link previews look.
const invitationHead = {
  name: 'invitation-head',
  transformIndexHtml(html) {
    const { labels } = parseInvitation(readFileSync(file, 'utf8'))
    return html
      .replaceAll('{{title}}', () => escape(labels['page title']))
      .replaceAll('{{description}}', () => escape(labels['page description']))
  },
}

export default defineConfig(({ mode, isPreview }) => {
  const env = loadEnv(mode, process.cwd())
  if (isPreview) return { base: './' }
  if (!env.VITE_FIREBASE_PROJECT || !env.VITE_FIREBASE_API_KEY) {
    console.warn('VITE_FIREBASE_PROJECT and VITE_FIREBASE_API_KEY are not set, so the hall, the bridge game and the form cannot save anything. See README.md.')
  }
  return { base: './', plugins: [vue(), invitationHead] }
})

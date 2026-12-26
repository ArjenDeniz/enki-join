import { readFileSync } from 'node:fs'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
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

export default defineConfig({ base: './', plugins: [vue(), invitationHead] })

// Turns content/invitation.md into the words on the page.
// The build runs this too, so a missing label stops the build instead of reaching visitors.
const LABELS = [
  'page title', 'page description', 'closing line', 'write button', 'play', 'pause', 'previous', 'next',
  'clap', 'wave', 'blob', 'projector', 'exit lamp', 'exit sign', 'shush',
  'hall description', 'console',
  'game button', 'game close', 'game question', 'idea placeholder', 'lay idea', 'bridge built', 'ideas note',
  'build again', 'turn phone',
  'event sign', 'audience sign', 'plank', 'first plank', 'second plank', 'bridge description',
  'seat button', 'seat close', 'seat grid', 'palette', 'colour', 'eraser', 'seat line', 'seat note', 'seat failed', 'quiet blob',
  'form title', 'form text', 'form why', 'form link', 'form name', 'form email', 'form file', 'form file problem',
  'form send', 'form sending', 'form note', 'form sent', 'form failed',
  'trail title', 'trail note', 'trail note sent', 'trail time', 'trail cut', 'trail arrived', 'trail back', 'trail away', 'trail returned',
  'trail play', 'trail pause', 'trail again', 'trail chapter', 'trail screen', 'trail end',
  'trail blob', 'trail projector', 'trail exit', 'trail clap', 'trail wave',
  'trail seat open', 'trail seat closed', 'trail seat',
  'trail game', 'trail plank', 'trail idea', 'trail built', 'trail rebuilt', 'trail game closed', 'trail write', 'trail sent',
]

const fail = (message) => { throw new Error(`content/invitation.md: ${message}`) }

// Sentence ends need a space after them, so "enki.com" and "3.5" stay whole.
const splitSentences = (text) => text.split(/(?<=[.!?]["'”’)]*)\s+/).filter(Boolean)

export function parseInvitation(source) {
  const file = source.replace(/\r\n/g, '\n').replace(/<!--[\s\S]*?-->/g, '').trim()
  const parts = file.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  if (!parts) fail('the block of labels between two --- lines is missing at the top.')

  const labels = {}
  for (const line of parts[1].split('\n')) {
    const colon = line.indexOf(':')
    if (colon > 0) labels[line.slice(0, colon).trim().toLowerCase()] = line.slice(colon + 1).trim()
  }
  const missing = LABELS.filter((name) => !labels[name])
  if (missing.length) fail(`missing label: ${missing.join(', ')}`)

  const [note, lines = ''] = parts[2].split(/^# Audience[ \t]*$/m)
  const audience = lines.split('\n').filter((l) => l.startsWith('- ')).map((l) => l.slice(2).trim()).filter(Boolean)
  if (!audience.length) fail('the audience has nothing to say. Add "# Audience" at the end, then lines that start with "- ".')

  let headline = ''
  const chapters = []
  for (const block of note.split(/\n(?=#{1,2} )|\n\s*\n/).map((b) => b.trim()).filter(Boolean)) {
    const [first, ...rest] = block.split('\n')
    let text = block
    if (first.startsWith('## ')) {
      chapters.push({ title: first.slice(3).trim(), paragraphs: [] })
      text = rest.join('\n')
    } else if (first.startsWith('# ')) {
      headline = first.slice(2).trim()
      text = rest.join('\n')
    }
    if (!text.trim()) continue
    if (!chapters.length) fail(`this text sits before the first ## chapter: "${text.trim().slice(0, 50)}"`)
    chapters.at(-1).paragraphs.push(splitSentences(text.replace(/\s+/g, ' ').trim()))
  }
  if (!headline) fail('the headline is missing. Start one line with "# ".')
  if (!chapters.length) fail('there are no chapters. Start one line with "## ".')
  const empty = chapters.find((c) => !c.paragraphs.length)
  if (empty) fail(`the chapter "${empty.title}" has no text.`)

  return { headline, labels, audience, chapters: chapters.map((c) => ({ ...c, sentences: c.paragraphs.flat() })) }
}

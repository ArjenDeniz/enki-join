<script setup>
import { nextTick, reactive, ref } from 'vue'
import { ACCEPT, fileType, MAX_FILE, sendApplication } from '../application.js'
import { labels } from '../invitation.js'
import { log } from '../trail.js'

const card = ref(null)
const form = ref(null)
const answers = reactive({ why: '', link: '', name: '', email: '' })
const file = ref(null)
const badFile = ref(false)
const state = ref('')

function choose(e) {
  const chosen = e.target.files[0]
  badFile.value = !!chosen && (chosen.size > MAX_FILE || !fileType(chosen))
  if (badFile.value) e.target.value = ''
  file.value = badFile.value ? null : chosen
}

async function send() {
  if (state.value === 'sending') return
  const trimmed = Object.fromEntries(Object.entries(answers).map(([name, text]) => [name, text.trim()]))
  // The browser accepts a paragraph of spaces. Emptied, it asks for one.
  if (!trimmed.why) {
    answers.why = ''
    await nextTick()
    return form.value.reportValidity()
  }
  state.value = 'sending'
  try {
    await sendApplication(trimmed, file.value)
    state.value = 'sent'
    log('sent')
    // The fields go away, so the keyboard needs a new place to start from.
    card.value.focus()
  } catch (error) {
    console.error(error)
    state.value = 'failed'
  }
}
</script>

<template>
  <section id="why-enki" ref="card" class="card" tabindex="-1" aria-labelledby="form-title">
    <h2 id="form-title">{{ labels['form title'] }}</h2>
    <form v-if="state !== 'sent'" ref="form" @submit.prevent="send">
      <p>{{ labels['form text'] }}</p>
      <label for="why">{{ labels['form why'] }}</label>
      <textarea id="why" v-model="answers.why" required maxlength="600" rows="5" />
      <label for="link">{{ labels['form link'] }}</label>
      <input id="link" v-model="answers.link" type="text" inputmode="url" maxlength="300" autocapitalize="off" autocomplete="off" placeholder="https://">
      <label for="name">{{ labels['form name'] }}</label>
      <input id="name" v-model="answers.name" type="text" maxlength="80" autocomplete="name">
      <label for="email">{{ labels['form email'] }}</label>
      <input id="email" v-model="answers.email" type="email" required maxlength="254" autocomplete="email">
      <div class="attach">
        <input id="file" type="file" :accept="ACCEPT" :aria-label="labels['form file']" aria-describedby="file-name file-problem" @change="choose">
        <label id="file-name" for="file" :class="{ chosen: file }">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m21 11-9 9a6 6 0 0 1-8.5-8.5l9-9a4 4 0 0 1 5.7 5.7l-9 9a2 2 0 0 1-2.9-2.9l8.3-8.2" /></svg>
          <span>{{ file ? file.name : labels['form file'] }}</span>
        </label>
      </div>
      <p id="file-problem" class="problem" role="alert">{{ badFile ? labels['form file problem'] : '' }}</p>
      <button :aria-disabled="state === 'sending'">{{ state === 'sending' ? labels['form sending'] : labels['form send'] }}</button>
      <p class="note">{{ labels['form note'] }}</p>
    </form>
    <p class="news" role="status">{{ state === 'sent' ? labels['form sent'] : state === 'failed' ? labels['form failed'] : '' }}</p>
  </section>
</template>

<style scoped>
.card {
  background: var(--off);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow);
  color: var(--char);
  margin: 16px auto;
  max-width: 600px;
  outline: none;
  padding: clamp(18px, 3vw, 28px);
  scroll-margin-top: 16px;
  width: calc(100% - 32px);
}
h2 { color: var(--navy); font: 700 24px/1.2 var(--text); margin-bottom: 8px; }
label { display: block; font-weight: 700; margin: 16px 0 6px; }
input, textarea {
  background: transparent;
  border: 1px solid color-mix(in srgb, var(--navy) 55%, transparent);
  border-radius: var(--radius-sm);
  color: var(--char);
  display: block;
  font: 16px/1.4 var(--text);
  padding: 10px 14px;
  width: 100%;
}
textarea { resize: vertical; }
:focus-visible { outline-color: var(--navy); }
input::placeholder { color: var(--char); opacity: 0.7; }

/* The browser's own file field is invisible but still there for the keyboard. Its label is what people see. */
.attach { margin-top: 18px; position: relative; }
.attach input { height: 100%; inset: 0; opacity: 0; padding: 0; pointer-events: none; position: absolute; }
.attach label {
  align-items: center;
  border: 1px dashed color-mix(in srgb, var(--navy) 55%, transparent);
  border-radius: var(--radius-pill);
  color: var(--navy);
  cursor: pointer;
  display: inline-flex;
  font-size: 14px;
  font-weight: 500;
  gap: 8px;
  margin: 0;
  max-width: 100%;
  min-height: 36px;
  padding: 0 14px;
}
.attach .chosen { background: var(--aqua); border-style: solid; }
.attach input:focus-visible + label { outline: 2px solid var(--navy); outline-offset: 2px; }
.attach span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.attach svg { fill: none; flex: none; height: 16px; stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; stroke-width: 2; width: 16px; }
.problem:not(:empty) { font-weight: 700; margin-top: 6px; }

button { background: var(--navy); border-radius: 8px; margin-top: 18px; padding: 0 18px; }
.note { font-size: 14px; margin-top: 10px; }
.news:not(:empty) { font-weight: 700; margin-top: 12px; }
</style>

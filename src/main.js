import { createApp } from 'vue'
import '@fontsource/pixelify-sans/500.css'
import '@fontsource/pixelify-sans/700.css'
import './styles/tokens.css'
import './styles/base.css'
import App from './App.vue'
import { labels } from './invitation.js'

createApp(App).mount('#app')
console.log(`%c${labels.console}`, 'font: 16px/1.5 Helvetica, Arial, sans-serif')

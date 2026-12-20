import { story } from './story'

const key = 'the-golden-rule.pink-complete'
let completedThisSession = false

export function markPinkComplete() {
  if (story.preview) return
  completedThisSession = true
  try { localStorage.setItem(key, '1') } catch { /* Keep this session playable without storage. */ }
}

export function pinkComplete() {
  if (completedThisSession) return true
  try { return localStorage.getItem(key) === '1' } catch { return false }
}

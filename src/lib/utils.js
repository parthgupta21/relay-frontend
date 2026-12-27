import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

const relativeTime = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
const units = [
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
]

export function timeAgo(iso) {
  const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000)
  const [unit, size] = units.find(([, size]) => Math.abs(seconds) >= size) ?? ['second', 1]
  return relativeTime.format(Math.round(seconds / size), unit)
}

export const count = (n, noun) => `${n} ${noun}${n === 1 ? '' : 's'}`

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

const JSON_TOKEN = /"[^"\\]*(?:\\.[^"\\]*)*"|[{}[\]:,]|[^\s{}[\]:,"]+/g

export function prettyJson(raw) {
  let out = ''
  let depth = 0
  let previous = ''
  for (const [token] of raw.matchAll(JSON_TOKEN)) {
    const closing = token === '}' || token === ']'
    const opened = previous === '{' || previous === '['
    if (closing) depth--
    if (closing ? !opened : opened || previous === ',') out += `\n${'  '.repeat(depth)}`
    out += token === ':' ? ': ' : token
    if (token === '{' || token === '[') depth++
    previous = token
  }
  return out
}

import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import { apiFetch } from '../src/api/client.js'

const realFetch = globalThis.fetch
let calls
let ended

const answer = (status, body) => {
  globalThis.fetch = async (url, options) => {
    calls.push({ url, ...options })
    return new Response(body === undefined ? null : typeof body === 'string' ? body : JSON.stringify(body), { status })
  }
}

beforeEach(() => {
  calls = []
  ended = 0
  globalThis.window = new EventTarget()
  window.addEventListener('relay:session-ended', () => ended++)
})
afterEach(() => {
  globalThis.fetch = realFetch
  delete globalThis.window
})

test('a request with a body is sent as JSON, one without has no content type', async () => {
  answer(200, { ok: true })
  assert.deepEqual(await apiFetch('/x', { method: 'POST', body: { a: 1 }, headers: { 'idempotency-key': 'k' } }), { ok: true })
  await apiFetch('/y')
  assert.equal(calls[0].url, '/api/v1/x')
  assert.equal(calls[0].body, '{"a":1}')
  assert.deepEqual(calls[0].headers, { 'content-type': 'application/json', 'idempotency-key': 'k' })
  assert.equal(calls[1].headers, undefined)
  assert.equal(calls[1].body, undefined)
})

test('204 gives null', async () => {
  answer(204)
  assert.equal(await apiFetch('/x', { method: 'DELETE' }), null)
})

test('an error answer becomes an ApiError with its code and details', async () => {
  const details = [{ path: 'body.name', message: 'Required' }]
  answer(422, { error: { code: 'VALIDATION_FAILED', message: 'Validation failed', requestId: 'r1', details } })
  await assert.rejects(apiFetch('/x'), { status: 422, code: 'VALIDATION_FAILED', message: 'Validation failed', requestId: 'r1', details })
})

test('a proxy error page and a dead network give readable errors', async () => {
  answer(502, '<html>bad gateway</html>')
  await assert.rejects(apiFetch('/x'), { status: 502, code: 'UNKNOWN', message: 'Request failed (502)' })
  globalThis.fetch = async () => {
    throw new TypeError('fetch failed')
  }
  await assert.rejects(apiFetch('/x'), { status: 0, code: 'NETWORK' })
})

test('an ended session is announced once, but a failed sign-in is an ordinary error', async () => {
  answer(401, { error: { code: 'UNAUTHENTICATED', message: 'no' } })
  await assert.rejects(apiFetch('/auth/login', { method: 'POST', body: {} }), { status: 401 })
  assert.equal(ended, 0)
  const settled = await Promise.race([apiFetch('/endpoints').then(() => true, () => true), new Promise((resolve) => setTimeout(resolve, 20, false))])
  assert.equal(settled, false)
  assert.equal(ended, 1)
})

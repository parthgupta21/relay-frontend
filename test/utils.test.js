import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cn, count, formatBytes, prettyJson, timeAgo } from '../src/lib/utils.js'

test('prettyJson keeps every number, key order and escape as sent', () => {
  const raw = '{"b":12345678901234567890,"2":1.10,"1":"a\\"{,}:[]\\u00e9","e":{},"l":[],"n":[1,{"x":null}]}'
  assert.equal(
    prettyJson(raw),
    `{
  "b": 12345678901234567890,
  "2": 1.10,
  "1": "a\\"{,}:[]\\u00e9",
  "e": {},
  "l": [],
  "n": [
    1,
    {
      "x": null
    }
  ]
}`,
  )
})

test('prettyJson matches JSON.stringify for ordinary values', () => {
  for (const value of [null, true, 0, 'text', [], {}, [[]], { a: [1, 2, { b: 'c d' }], e: { f: false } }])
    assert.equal(prettyJson(JSON.stringify(value)), JSON.stringify(value, null, 2))
})

test('timeAgo picks the largest fitting unit', () => {
  const ago = (seconds) => timeAgo(new Date(Date.now() - seconds * 1000).toISOString())
  assert.equal(ago(5), '5 seconds ago')
  assert.equal(ago(60), '1 minute ago')
  assert.equal(ago(7200), '2 hours ago')
  assert.equal(ago(86400), 'yesterday')
  assert.equal(ago(3 * 86400), '3 days ago')
})

test('formatBytes, count and cn', () => {
  assert.deepEqual([0, 1023, 1024, 524288, 1048576].map(formatBytes), ['0 B', '1023 B', '1.0 KB', '512.0 KB', '1.0 MB'])
  assert.deepEqual([0, 1, 2].map((n) => count(n, 'day')), ['0 days', '1 day', '2 days'])
  assert.equal(cn('px-2', false, 'px-4'), 'px-4')
})

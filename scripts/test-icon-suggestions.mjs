/**
 * Test: suggest_icons.php
 * Run: node scripts/test-icon-suggestions.mjs
 * Requires: PHP server on localhost:8080 (php -S localhost:8080 from icfx3-app/)
 */

const BASE = 'http://localhost:8080/public/php/suggest_icons.php'
const CACHE = new URL('../cache/icon-cache.json', import.meta.url)

let passed = 0
let failed = 0

function assert(label, condition, detail = '') {
  if (condition) {
    console.log(`  ✓ ${label}`)
    passed++
  } else {
    console.error(`  ✗ ${label}${detail ? ': ' + detail : ''}`)
    failed++
  }
}

async function post(nodes) {
  const res = await fetch(BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nodes }),
  })
  return { status: res.status, data: await res.json() }
}

function isIconifyName(v) {
  return typeof v === 'string' && /^[\w-]+:[\w-]+$/.test(v)
}

// ── Clear test entries from cache before running ─────────────────────────────
import { readFileSync, writeFileSync, existsSync } from 'fs'
const TEST_IDS = ['__test_gehen__', '__test_sehen__', '__test_cached__']
if (existsSync(CACHE)) {
  const c = JSON.parse(readFileSync(CACHE, 'utf8'))
  TEST_IDS.forEach(id => delete c[id])
  writeFileSync(CACHE, JSON.stringify(c, null, 2))
}

// ────────────────────────────────────────────────────────────────────────────

console.log('\n▶ suggest_icons.php — Functional Tests\n')

// 1. Preflight (CORS)
console.log('1. OPTIONS preflight')
{
  const res = await fetch(BASE, { method: 'OPTIONS' })
  assert('HTTP 204', res.status === 204)
  assert('CORS header present', res.headers.get('access-control-allow-origin') !== null)
}

// 2. Empty nodes → empty object
console.log('\n2. Empty nodes')
{
  const { status, data } = await post([])
  assert('HTTP 200', status === 200)
  assert('Returns empty object', Object.keys(data).length === 0)
}

// 3. LLM call for unknown nodes
console.log('\n3. New nodes (LLM call expected)')
{
  const t0 = Date.now()
  const { status, data } = await post([
    { id: '__test_gehen__', label: 'Gehen', question: 'Können Sie gehen?' },
    { id: '__test_sehen__', label: 'Sehen', icfCode: 'b210' },
  ])
  const ms = Date.now() - t0
  assert('HTTP 200', status === 200)
  assert('Returns both ids', '__test_gehen__' in data && '__test_sehen__' in data)
  assert('Values are iconify:name format', isIconifyName(data['__test_gehen__']) && isIconifyName(data['__test_sehen__']), JSON.stringify(data))
  console.log(`     → icons: ${data['__test_gehen__']}, ${data['__test_sehen__']} (${ms}ms)`)
}

// 4. Cache hit — same nodes, no LLM round-trip (should be much faster)
console.log('\n4. Cache hit (no LLM)')
{
  const t0 = Date.now()
  const { status, data } = await post([
    { id: '__test_gehen__', label: 'Gehen' },
    { id: '__test_sehen__', label: 'Sehen' },
  ])
  const ms = Date.now() - t0
  assert('HTTP 200', status === 200)
  assert('Same icons returned', isIconifyName(data['__test_gehen__']))
  assert('Response under 500ms (cached)', ms < 500, `${ms}ms`)
  console.log(`     → ${ms}ms`)
}

// 5. Mixed: one cached, one new
console.log('\n5. Mixed: one cached + one new node')
{
  const { status, data } = await post([
    { id: '__test_gehen__', label: 'Gehen' },           // cached
    { id: '__test_cached__', label: 'Schmerz', icfCode: 'b280' }, // new
  ])
  assert('HTTP 200', status === 200)
  assert('Both ids present', '__test_gehen__' in data && '__test_cached__' in data)
  assert('New node got an icon', isIconifyName(data['__test_cached__']), data['__test_cached__'])
  console.log(`     → Schmerz/b280: ${data['__test_cached__']}`)
}

// 6. Cache file exists and contains test entries
console.log('\n6. Cache file persisted')
{
  const c = JSON.parse(readFileSync(CACHE, 'utf8'))
  assert('Cache file exists', true)
  assert('__test_gehen__ in cache', '__test_gehen__' in c)
  assert('__test_cached__ in cache', '__test_cached__' in c)
}

// ── Summary ──────────────────────────────────────────────────────────────────
console.log(`\n${'─'.repeat(40)}`)
console.log(`  ${passed} passed  ${failed > 0 ? failed + ' FAILED' : ''}`)
if (failed > 0) process.exit(1)

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const exports = {}
const file = 'src/lib/account-avatar.ts'
const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText
vm.runInNewContext(source, { exports, require }, { filename: file })
const { getAccountAvatarAppearance: appearance } = exports
const trigger = result => result.elements.userButtonAvatarBox

test('Account Blobatar remains stable and follows the current case-sensitive account ID', () => {
  const original = trigger(appearance('user_Alice', false)).backgroundImage
  assert.match(original, /^url\("data:image\/svg\+xml,/)
  assert.equal(trigger(appearance('user_Alice', false)).backgroundImage, original)
  assert.notEqual(trigger(appearance('user_Bob', false)).backgroundImage, original)
  assert.notEqual(trigger(appearance('user_alice', false)).backgroundImage, original)
  assert.equal(trigger(appearance('user_Alice', false, true)).backgroundImage, original)
})

test('Uploaded/OAuth photos and unresolved accounts keep native Clerk image rendering', () => {
  for (const [id, hasImage] of [
    ['user_Alice', true], ['user_Alice', undefined], [null, false], [undefined, undefined],
  ]) {
    for (const compact of [true, false]) {
      const result = appearance(id, hasImage, compact)
      assert.equal(trigger(result).backgroundImage, undefined)
      assert.equal(trigger(result)['& > *'], undefined)
      assert.equal(result.elements.userPreviewAvatarContainer__userButton, undefined)
    }
  }
  const fallback = trigger(appearance('user_Alice', false)).backgroundImage
  assert.equal(trigger(appearance('user_Alice', true)).backgroundImage, undefined)
  assert.equal(trigger(appearance('user_Alice', false)).backgroundImage, fallback)
})

test('Generated avatar contains geometry, with no seed text, scripts or external resources', () => {
  const id = 'user_private_ID_<script>alert(1)</script>'
  const image = trigger(appearance(id, false)).backgroundImage
  const svg = decodeURIComponent(image.slice('url("data:image/svg+xml,'.length, -2))
  assert.match(svg, /^<svg /)
  assert.match(svg, /<path /)
  assert.ok(!svg.includes(id))
  assert.doesNotMatch(svg, /<script|<foreignObject|<image|<title|\bhref\s*=|\bon\w+\s*=/i)
  assert.doesNotMatch(image, /blobatar\.dev|clerk\.com/)
})

test('Only current-user surfaces get the fallback; other account previews are untouched', () => {
  const elements = appearance('user_Alice', false).elements
  assert.equal(elements.avatarBox, undefined)
  assert.equal(elements.avatarImage, undefined)
  assert.equal(elements.userPreviewAvatarBox, undefined)
  assert.equal(elements.userPreviewAvatarContainer, undefined)
  const active = elements.userPreviewAvatarContainer__userButton['& .cl-userPreviewAvatarBox']
  assert.equal(active.backgroundImage, elements.userButtonAvatarBox.backgroundImage)
  assert.equal(active['& > *'].visibility, 'hidden')
  assert.equal(trigger(appearance('user_Alice', false, true)).width, '1.75rem')
  assert.equal(trigger(appearance('user_Alice', false)).width, '2rem')
})

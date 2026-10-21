import fs from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

const digest = bytes => createHash('sha256').update(bytes).digest('hex')
const safeBucket = id => typeof id === 'string' && /^[A-Za-z0-9._-]+$/.test(id) && id !== '.' && id !== '..'

export async function backupStorage(client, directory, { pageSize = 100, now = new Date() } = {}) {
  await fs.mkdir(path.join(directory, 'objects'), { recursive: true })
  const { data: buckets, error } = await client.storage.listBuckets()
  if (error || !Array.isArray(buckets)) throw new Error('STORAGE_LIST_FAILED')
  const manifest = { version: 1, createdAt: now.toISOString(), buckets: [], objects: [] }
  for (const bucket of buckets) {
    if (!safeBucket(bucket.id)) throw new Error('INVALID_BUCKET')
    manifest.buckets.push({ id: bucket.id, name: bucket.name, public: bucket.public === true, fileSizeLimit: bucket.file_size_limit ?? null, allowedMimeTypes: bucket.allowed_mime_types ?? null })
    const pending = [''], visited = new Set()
    while (pending.length) {
      const prefix = pending.pop()
      if (visited.has(prefix)) throw new Error('INVALID_STORAGE_TREE')
      visited.add(prefix)
      for (let offset = 0; ; offset += pageSize) {
        const result = await client.storage.from(bucket.id).list(prefix, { limit: pageSize, offset, sortBy: { column: 'name', order: 'asc' } })
        if (result.error || !Array.isArray(result.data)) throw new Error('STORAGE_LIST_FAILED')
        for (const object of result.data) {
          if (typeof object.name !== 'string' || !object.name || object.name.includes('/') || ['.', '..'].includes(object.name)) throw new Error('INVALID_OBJECT_NAME')
          const key = prefix ? `${prefix}/${object.name}` : object.name
          if (!object.id) { pending.push(key); continue }
          const downloaded = await client.storage.from(bucket.id).download(key)
          if (downloaded.error || !downloaded.data) throw new Error('STORAGE_DOWNLOAD_FAILED')
          const bytes = Buffer.from(await downloaded.data.arrayBuffer())
          const file = `${digest(`${bucket.id}\0${key}`)}.bin`
          await fs.writeFile(path.join(directory, 'objects', file), bytes, { flag: 'wx' })
          manifest.objects.push({ bucket: bucket.id, key, file, size: bytes.length, sha256: digest(bytes), contentType: downloaded.data.type || object.metadata?.mimetype || 'application/octet-stream', cacheControl: String(object.metadata?.cacheControl ?? '3600') })
        }
        if (result.data.length < pageSize) break
      }
    }
  }
  await fs.writeFile(path.join(directory, 'manifest.json'), JSON.stringify(manifest, null, 2), { flag: 'wx' })
  return { buckets: manifest.buckets.length, objects: manifest.objects.length }
}

export async function verifyStorageBackup(directory) {
  const manifest = JSON.parse(await fs.readFile(path.join(directory, 'manifest.json'), 'utf8'))
  if (manifest.version !== 1 || !Array.isArray(manifest.buckets) || !Array.isArray(manifest.objects)) throw new Error('INVALID_MANIFEST')
  const bucketIds = new Set(manifest.buckets.map(b => b.id)), files = new Set()
  for (const bucket of manifest.buckets) if (!safeBucket(bucket.id)) throw new Error('INVALID_BUCKET')
  for (const object of manifest.objects) {
    if (!bucketIds.has(object.bucket) || typeof object.key !== 'string' || !object.key || object.key.split('/').some(part => !part || ['.','..'].includes(part)) || object.file !== `${digest(`${object.bucket}\0${object.key}`)}.bin` || files.has(object.file)) throw new Error('INVALID_MANIFEST')
    files.add(object.file)
    const bytes = await fs.readFile(path.join(directory, 'objects', object.file))
    if (bytes.length !== object.size || digest(bytes) !== object.sha256) throw new Error('BACKUP_INTEGRITY_FAILED')
  }
  return manifest
}

export async function restoreStorage(client, directory) {
  // Verify every byte before creating a bucket or writing a target object.
  const manifest = await verifyStorageBackup(directory)
  const { data: existing, error } = await client.storage.listBuckets()
  if (error || !Array.isArray(existing)) throw new Error('STORAGE_LIST_FAILED')
  for (const bucket of manifest.buckets) {
    if (existing.some(b => b.id === bucket.id)) continue
    const result = await client.storage.createBucket(bucket.id, { public: bucket.public, ...(bucket.fileSizeLimit != null ? { fileSizeLimit: bucket.fileSizeLimit } : {}), ...(bucket.allowedMimeTypes ? { allowedMimeTypes: bucket.allowedMimeTypes } : {}) })
    if (result.error) throw new Error('BUCKET_RESTORE_FAILED')
  }
  for (const object of manifest.objects) {
    const bytes = await fs.readFile(path.join(directory, 'objects', object.file))
    const result = await client.storage.from(object.bucket).upload(object.key, bytes, { upsert: false, contentType: object.contentType, cacheControl: object.cacheControl })
    if (result.error) throw new Error('OBJECT_RESTORE_FAILED')
  }
  return { buckets: manifest.buckets.length, objects: manifest.objects.length }
}

async function main() {
  const [command, directory] = process.argv.slice(2)
  if (!directory || !['backup','verify','restore'].includes(command)) throw new Error('USAGE: storage-backup.mjs backup|verify|restore DIRECTORY')
  if (command === 'verify') {
    const manifest = await verifyStorageBackup(directory)
    console.log(JSON.stringify({ verified: true, buckets: manifest.buckets.length, objects: manifest.objects.length })); return
  }
  const url = command === 'restore' ? process.env.RESTORE_SUPABASE_URL : process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = command === 'restore' ? process.env.RESTORE_SUPABASE_SERVICE_ROLE_KEY : process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('MISSING_STORAGE_CONFIGURATION')
  if (command === 'restore' && process.env.RESTORE_CONFIRM_PROJECT !== new URL(url).hostname.split('.')[0]) throw new Error('RESTORE_TARGET_NOT_CONFIRMED')
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  console.log(JSON.stringify(await (command === 'backup' ? backupStorage(client, directory) : restoreStorage(client, directory))))
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch(error => { console.error(error.message.startsWith('USAGE:') ? error.message : 'Storage operation failed; no successful backup or restore was confirmed.'); process.exitCode = 1 })

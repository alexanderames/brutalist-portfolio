/**
 * Google Cloud Storage backend for media uploads.
 * Used when GCS_BUCKET is set. Credentials via GOOGLE_APPLICATION_CREDENTIALS
 * (path to service account JSON) or default credentials in GCP.
 */
import { Storage } from '@google-cloud/storage';

const BUCKET_NAME = process.env.GCS_BUCKET;
const METADATA_KEY = 'uploads/metadata.json';

let storage = null;
let bucket = null;

function getBucket() {
  if (!BUCKET_NAME) return null;
  if (!bucket) {
    try {
      storage = new Storage();
      bucket = storage.bucket(BUCKET_NAME);
    } catch (err) {
      console.error('GCS init failed:', err.message);
      return null;
    }
  }
  return bucket;
}

export function isGcsConfigured() {
  return !!BUCKET_NAME && !!getBucket();
}

export async function uploadFile(key, bufferOrStream, contentType) {
  const b = getBucket();
  if (!b) return;
  const file = b.file(key);
  const options = contentType ? { contentType } : {};
  if (Buffer.isBuffer(bufferOrStream)) {
    await file.save(bufferOrStream, options);
  } else {
    await new Promise((resolve, reject) => {
      const writeStream = file.createWriteStream(options);
      bufferOrStream.pipe(writeStream).on('finish', resolve).on('error', reject);
    });
  }
}

export async function downloadStream(key) {
  const b = getBucket();
  if (!b) return null;
  const file = b.file(key);
  const [exists] = await file.exists();
  if (!exists) return null;
  return file.createReadStream();
}

export async function downloadBuffer(key) {
  const b = getBucket();
  if (!b) return null;
  const file = b.file(key);
  const [exists] = await file.exists();
  if (!exists) return null;
  const [buf] = await file.download();
  return buf;
}

export async function getMetadata() {
  const buf = await downloadBuffer(METADATA_KEY);
  if (!buf) return null;
  try {
    return JSON.parse(buf.toString('utf8'));
  } catch {
    return null;
  }
}

export async function setMetadata(meta) {
  const b = getBucket();
  if (!b) throw new Error('GCS not configured');
  const file = b.file(METADATA_KEY);
  await file.save(JSON.stringify(meta, null, 2), { contentType: 'application/json' });
}

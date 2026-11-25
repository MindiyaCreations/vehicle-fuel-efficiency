import { app } from '../firebase';
import { compressImage } from './imageUtils';

// Keep in step with storage.rules
const MAX_BYTES = 10 * 1024 * 1024;
const EXTENSIONS = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf'
};

export const DOCUMENT_ACCEPT = Object.keys(EXTENSIONS).join(',');

/** A message if the file cannot be uploaded, else ''. */
export function getFileError(file) {
  if (!EXTENSIONS[file.type]) return 'Choose a JPG, PNG, WebP or PDF file.';
  if (file.size >= MAX_BYTES) return 'Choose a file smaller than 10 MB.';
  return '';
}

export function isPdfUrl(url) {
  return /\.pdf(\?|$)/i.test(url || '');
}

const isStorageUrl = (url) => (url || '').startsWith('https://firebasestorage.googleapis.com/');

// Loaded on demand: most visits never touch Storage
async function loadStorage() {
  const sdk = await import('firebase/storage');
  const storage = sdk.getStorage(app);
  storage.maxUploadRetryTime = 20000; // the default keeps retrying for 10 minutes
  return { sdk, storage };
}

/**
 * Upload a document and return its URL. The URL carries an access token, so family members
 * who can read the vehicle can open it.
 * If Storage is unavailable, images are stored in the vehicle record instead.
 */
export async function uploadDocument(file, uid, type) {
  try {
    const { sdk, storage } = await loadStorage();
    const name = `${type}-${crypto.randomUUID()}.${EXTENSIONS[file.type]}`;
    const fileRef = sdk.ref(storage, `documents/${uid}/${name}`);
    await sdk.uploadBytes(fileRef, file, { contentType: file.type });
    return await sdk.getDownloadURL(fileRef);
  } catch (err) {
    console.warn('Firebase Storage upload failed:', err);
    if (file.type === 'application/pdf') {
      throw new Error('The PDF could not be uploaded. File storage may not be set up yet; a photo will still work.', { cause: err });
    }
    return compressImage(file);
  }
}

/** Remove an uploaded file. Only its uploader may, so failures are not errors. */
export async function deleteDocument(url) {
  if (!isStorageUrl(url)) return;
  try {
    const { sdk, storage } = await loadStorage();
    await sdk.deleteObject(sdk.ref(storage, url));
  } catch (err) {
    console.warn('Could not delete the stored file:', err);
  }
}

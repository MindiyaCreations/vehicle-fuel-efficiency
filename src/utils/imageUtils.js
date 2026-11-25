// A vehicle stores up to three photos in one Firestore document, which is capped at 1 MiB
const MAX_DATA_URL_LENGTH = 300_000;

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('That file could not be read as an image.'));
    };
    img.src = url;
  });
}

/** Shrink an image file to a JPEG data URL small enough to store in Firestore. */
export async function compressImage(file) {
  const img = await loadImage(file);
  let dataUrl = '';

  for (const [maxDim, quality] of [[1200, 0.75], [1200, 0.55], [1000, 0.5], [800, 0.45], [600, 0.4]]) {
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext('2d');
    // JPEG has no transparency; without this, transparent areas turn black
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrl.length <= MAX_DATA_URL_LENGTH) return dataUrl;
  }

  throw new Error('That image is too detailed to store. Please crop it or use a smaller one.');
}

// Gets a phone video ready for the site: checks it, and takes a cover picture from it.
export const MAX_VIDEO = 60 * 1024 * 1024;

// An MP4/MOV is a list of boxes. "moov" holds the details, including how the video was coded.
async function readMoov(file) {
  let at = 0;
  for (let i = 0; i < 50 && at + 8 <= file.size; i += 1) {
    const head = new DataView(await file.slice(at, at + 16).arrayBuffer());
    let size = head.getUint32(0);
    const name = String.fromCharCode(...[4, 5, 6, 7].map((n) => head.getUint8(n)));
    if (i === 0 && name !== 'ftyp') return null;
    if (size === 1 && head.byteLength === 16) size = Number(head.getBigUint64(8));
    if (size === 0) size = file.size - at;
    if (size < 8) return null;
    if (name === 'moov') return new TextDecoder('latin1').decode(await file.slice(at, at + Math.min(size, 20e6)).arrayBuffer());
    at += size;
  }
  return null;
}

const once = (el, name, ms) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('timeout')), ms);
  el.addEventListener(name, () => { clearTimeout(timer); resolve(); }, { once: true });
  el.addEventListener('error', () => { clearTimeout(timer); reject(new Error('error')); }, { once: true });
});

export async function prepareVideo(file) {
  if (file.size > MAX_VIDEO) {
    throw new Error(`This video is ${Math.round(file.size / 1048576)} MB. The limit is 60 MB, so please make it shorter or save it in 720p.`);
  }
  const moov = await readMoov(file);
  if (!moov) throw new Error('This file is not a video the site can use. Please choose an MP4 or MOV.');
  if (/stsd[\s\S]{12}(hvc1|hev1|dvh1|dvhe)/.test(moov)) {
    throw new Error('This video is saved as HEVC (H.265), which many phones cannot play on a website. In your camera settings choose "Most compatible" or turn HEVC off, or send the video to yourself on WhatsApp and use that copy.');
  }

  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  try {
    const ready = once(video, 'loadeddata', 20000);
    video.src = url;
    video.load();
    await ready;
    const moved = once(video, 'seeked', 10000);
    video.currentTime = Math.min(1, (video.duration || 2) / 2);
    await moved;
    const scale = Math.min(1, 900 / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    const cover = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.84));
    if (!cover) throw new Error('no cover');
    return { cover, wide: video.videoWidth > video.videoHeight };
  } catch {
    throw new Error('This browser could not open the video. Please try another copy of it, or use Chrome.');
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}

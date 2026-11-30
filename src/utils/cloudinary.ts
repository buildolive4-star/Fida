export const DEFAULT_CLOUDINARY_CLOUD_NAME = 'ik32chia';
export const DEFAULT_CLOUDINARY_UPLOAD_PRESET = 'ml_default';

export interface MediaLinkInfo {
  kind: 'direct-video' | 'youtube' | 'embed' | 'zoom' | 'pdf' | 'external';
  embedUrl?: string;
  url: string;
}

export interface CloudinaryUploadProgress {
  percent: number;
  loadedBytes: number;
  totalBytes: number;
  stage: 'uploading' | 'processing';
}

export type VideoQualityOption = 'auto' | '720p' | '480p' | '360p';

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function analyzeMediaUrl(rawUrl?: string): MediaLinkInfo | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  const url = normalizeUrl(rawUrl);
  const lower = url.toLowerCase();

  // Direct Cloudinary or standard MP4 / WebM / OGG / MOV / M4V / MKV / HLS videos
  if (
    lower.includes('res.cloudinary.com') &&
    (lower.includes('/video/upload/') ||
      /\.(mp4|webm|mov|ogg|m4v|mkv|m3u8)(\?|$)/i.test(lower))
  ) {
    return { kind: 'direct-video', url };
  }
  if (/\.(mp4|webm|ogg|mov|m4v|mkv|m3u8)(\?|$)/i.test(lower)) {
    return { kind: 'direct-video', url };
  }

  // YouTube embed detection (standard, shorts, youtu.be)
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch) {
    return {
      kind: 'youtube',
      url,
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0&modestbranding=1`,
    };
  }

  // Google Drive video / file preview embed
  const driveMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveMatch) {
    return {
      kind: 'embed',
      url,
      embedUrl: `https://drive.google.com/file/d/${driveMatch[1]}/preview`,
    };
  }

  // Vimeo embed detection
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch) {
    return {
      kind: 'embed',
      url,
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
    };
  }

  // Zoom meeting or Zoom cloud recording link
  if (lower.includes('zoom.us') || lower.includes('zoom.com')) {
    return { kind: 'zoom', url };
  }

  // PDF URL (Cloudinary raw/image PDF or standard .pdf)
  if (/\.pdf(\?|$)/i.test(lower) || lower.includes('/raw/upload/')) {
    return {
      kind: 'pdf',
      url,
      embedUrl: `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(url)}`,
    };
  }

  return { kind: 'external', url };
}

export function isCloudinaryVideoUrl(url?: string): boolean {
  if (!url) return false;
  const lower = url.toLowerCase();
  return lower.includes('res.cloudinary.com') && lower.includes('/video/upload/');
}

export function getCloudinaryVideoQualityUrl(
  url: string,
  quality: VideoQualityOption
): string {
  if (!isCloudinaryVideoUrl(url) || quality === 'auto') return url;
  const marker = '/video/upload/';
  const idx = url.indexOf(marker);
  if (idx === -1) return url;

  const prefix = url.slice(0, idx + marker.length);
  const rest = url.slice(idx + marker.length);
  const transformMap: Record<Exclude<VideoQualityOption, 'auto'>, string> = {
    '720p': 'h_720,c_limit,q_auto:good',
    '480p': 'h_480,c_limit,q_auto:eco',
    '360p': 'h_360,c_limit,q_auto:low',
  };

  // Insert transformation right after /video/upload/ (avoiding double-transforms)
  const firstSegment = rest.split('/')[0] || '';
  if (/^(v\d+|[^/]+)$/.test(firstSegment) && !firstSegment.startsWith('v')) {
    // Existing transformation segment - prepend height/quality
    return `${prefix}${transformMap[quality]}/${rest}`;
  }
  return `${prefix}${transformMap[quality]}/${rest}`;
}

export function getCloudinaryVideoPosterUrl(videoUrl?: string): string | undefined {
  if (!videoUrl || !isCloudinaryVideoUrl(videoUrl)) return undefined;
  const marker = '/video/upload/';
  const idx = videoUrl.indexOf(marker);
  if (idx === -1) return undefined;
  const prefix = videoUrl.slice(0, idx + marker.length);
  const rest = videoUrl.slice(idx + marker.length);
  const cleanRest = rest.replace(/\.(mp4|webm|mov|m4v|mkv|ogg|m3u8)(\?.*)?$/i, '.jpg');
  return `${prefix}so_2,w_960,q_auto/${cleanRest}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function sendXhrChunkOrFile(
  endpoint: string,
  formData: FormData,
  headers: Record<string, string>,
  onLoaded: (loaded: number) => void,
  signal?: AbortSignal
): Promise<{ secure_url?: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint, true);

    Object.entries(headers).forEach(([k, v]) => {
      xhr.setRequestHeader(k, v);
    });

    const onAbort = () => {
      xhr.abort();
      reject(new Error('Upload cancelled.'));
    };

    if (signal) {
      if (signal.aborted) {
        reject(new Error('Upload cancelled.'));
        return;
      }
      signal.addEventListener('abort', onAbort, { once: true });
    }

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) {
        onLoaded(ev.loaded);
      }
    };

    xhr.onload = () => {
      if (signal) signal.removeEventListener('abort', onAbort);
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const parsed = JSON.parse(xhr.responseText) as { secure_url?: string };
          resolve(parsed);
        } catch {
          reject(new Error('Invalid response from Cloudinary server.'));
        }
        return;
      }

      let detail = '';
      try {
        const errJson = JSON.parse(xhr.responseText) as { error?: { message?: string } };
        detail = errJson?.error?.message || '';
      } catch {
        detail = xhr.responseText || '';
      }
      reject(
        new Error(
          detail ? `Upload error: ${detail}` : `Cloudinary upload failed (HTTP ${xhr.status})`
        )
      );
    };

    xhr.onerror = () => {
      if (signal) signal.removeEventListener('abort', onAbort);
      reject(new Error('Network error while uploading. Check your internet connection.'));
    };

    xhr.onabort = () => {
      if (signal) signal.removeEventListener('abort', onAbort);
      reject(new Error('Upload cancelled.'));
    };

    xhr.send(formData);
  });
}

export async function uploadToCloudinary(
  file: File,
  cloudName?: string,
  uploadPreset?: string,
  resourceType: 'image' | 'video' | 'raw' | 'auto' = 'auto',
  options?: {
    onProgress?: (info: CloudinaryUploadProgress) => void;
    signal?: AbortSignal;
  }
): Promise<string> {
  const effectiveCloud = (cloudName || '').trim() || DEFAULT_CLOUDINARY_CLOUD_NAME;
  const effectivePreset = (uploadPreset || '').trim() || DEFAULT_CLOUDINARY_UPLOAD_PRESET;

  if (!effectiveCloud || !effectivePreset) {
    throw new Error('Configure Cloudinary Cloud Name and Unsigned Upload Preset in Admin Settings.');
  }

  const targetType = resourceType === 'raw' ? 'auto' : resourceType;
  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    effectiveCloud
  )}/${targetType}/upload`;

  const totalBytes = Math.max(1, file.size);
  const CHUNK_THRESHOLD = 45 * 1024 * 1024; // 45 MB
  const CHUNK_SIZE = 20 * 1024 * 1024; // 20 MB chunks for large videos

  // Chunked upload for large video files (> 45 MB)
  if (totalBytes > CHUNK_THRESHOLD) {
    const uniqueUploadId = `ifda_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    let start = 0;
    let lastJson: { secure_url?: string } = {};

    while (start < totalBytes) {
      const end = Math.min(start + CHUNK_SIZE, totalBytes);
      const chunk = file.slice(start, end);
      const formData = new FormData();
      formData.append('file', chunk, file.name);
      formData.append('upload_preset', effectivePreset);

      const contentRange = `bytes ${start}-${end - 1}/${totalBytes}`;
      const baseStart = start;

      lastJson = await sendXhrChunkOrFile(
        endpoint,
        formData,
        {
          'X-Unique-Upload-Id': uniqueUploadId,
          'Content-Range': contentRange,
        },
        (chunkLoaded) => {
          const loaded = Math.min(totalBytes, baseStart + chunkLoaded);
          const percent = Math.min(99, Math.round((loaded / totalBytes) * 100));
          options?.onProgress?.({
            percent,
            loadedBytes: loaded,
            totalBytes,
            stage: percent >= 99 ? 'processing' : 'uploading',
          });
        },
        options?.signal
      );

      start = end;
    }

    if (!lastJson.secure_url) {
      throw new Error('Cloudinary did not return a video URL after chunked upload.');
    }
    options?.onProgress?.({
      percent: 100,
      loadedBytes: totalBytes,
      totalBytes,
      stage: 'processing',
    });
    return lastJson.secure_url;
  }

  // Standard single XHR upload with live % progress
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', effectivePreset);

  const json = await sendXhrChunkOrFile(
    endpoint,
    formData,
    {},
    (loaded) => {
      const percent = Math.min(99, Math.round((loaded / totalBytes) * 100));
      options?.onProgress?.({
        percent,
        loadedBytes: loaded,
        totalBytes,
        stage: percent >= 99 ? 'processing' : 'uploading',
      });
    },
    options?.signal
  );

  if (!json.secure_url) {
    throw new Error('Cloudinary did not return a file URL.');
  }
  options?.onProgress?.({
    percent: 100,
    loadedBytes: totalBytes,
    totalBytes,
    stage: 'processing',
  });
  return json.secure_url;
}

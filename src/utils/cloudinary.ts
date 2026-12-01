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
  if (/^https:\/\//i.test(trimmed)) return trimmed;
  if (/^http:\/\//i.test(trimmed)) {
    // Upgrade Cloudinary/YouTube/Vimeo HTTP URLs to HTTPS to avoid WebView mixed-content blocks
    if (/^http:\/\/(res\.cloudinary\.com|(?:www\.|m\.)?youtube\.com|youtu\.be|vimeo\.com|player\.vimeo\.com|drive\.google\.com)/i.test(trimmed)) {
      return trimmed.replace(/^http:\/\//i, 'https://');
    }
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function analyzeMediaUrl(rawUrl?: string): MediaLinkInfo | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  const url = normalizeUrl(rawUrl);
  const lower = url.toLowerCase();

  // Direct Cloudinary or standard MP4 / WebM / OGG / MOV / M4V / MKV / HLS / AVI / 3GP videos
  if (
    lower.includes('res.cloudinary.com') &&
    (lower.includes('/video/upload/') ||
      /\.(mp4|webm|mov|ogg|m4v|mkv|m3u8|avi|3gp|flv)(\?|$)/i.test(lower))
  ) {
    return { kind: 'direct-video', url };
  }
  if (/\.(mp4|webm|ogg|mov|m4v|mkv|m3u8|avi|3gp)(\?|$)/i.test(lower)) {
    return { kind: 'direct-video', url };
  }

  // YouTube embed detection (standard, mobile, live, embed, shorts, youtu.be)
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch) {
    return {
      kind: 'youtube',
      url,
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0&modestbranding=1&playsinline=1`,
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
  if (!isCloudinaryVideoUrl(url)) return url;
  const marker = '/video/upload/';
  const idx = url.indexOf(marker);
  if (idx === -1) return url;

  const prefix = url.slice(0, idx + marker.length);
  const rest = url.slice(idx + marker.length);

  // Non-MP4 phone/desktop containers (.mov, .mkv, .avi, .3gp, .flv) often fail to decode on Android WebView
  const needsMp4Transcode = /\.(mov|mkv|avi|3gp|flv|webm)(\?|$)/i.test(rest);
  const normalizedRest = needsMp4Transcode
    ? rest.replace(/\.(mov|mkv|avi|3gp|flv|webm)(\?.*)?$/i, '.mp4$2')
    : rest;

  if (quality === 'auto') {
    if (!needsMp4Transcode) return url;
    return `${prefix}f_mp4,q_auto/${normalizedRest}`;
  }

  const transformMap: Record<Exclude<VideoQualityOption, 'auto'>, string> = {
    '720p': 'f_mp4,h_720,c_limit,q_auto:good',
    '480p': 'f_mp4,h_480,c_limit,q_auto:eco',
    '360p': 'f_mp4,h_360,c_limit,q_auto:low',
  };

  return `${prefix}${transformMap[quality]}/${normalizedRest}`;
}

export function getCloudinaryVideoPosterUrl(videoUrl?: string): string | undefined {
  if (!videoUrl || !isCloudinaryVideoUrl(videoUrl)) return undefined;
  const marker = '/video/upload/';
  const idx = videoUrl.indexOf(marker);
  if (idx === -1) return undefined;
  const prefix = videoUrl.slice(0, idx + marker.length);
  const rest = videoUrl.slice(idx + marker.length);
  const cleanRest = rest.replace(/\.(mp4|webm|mov|m4v|mkv|ogg|m3u8|avi|3gp|flv)(\?.*)?$/i, '.jpg');
  return `${prefix}so_2,w_960,q_auto/${cleanRest}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

class CloudinaryHttpError extends Error {
  status: number;
  detail: string;

  constructor(message: string, status: number, detail = '') {
    super(message);
    this.name = 'CloudinaryHttpError';
    this.status = status;
    this.detail = detail;
  }
}

export function sanitizeCloudinaryCloudName(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return DEFAULT_CLOUDINARY_CLOUD_NAME;
  // Handle accidental full URL paste (e.g. https://res.cloudinary.com/ik32chia/...)
  const resMatch = trimmed.match(/res\.cloudinary\.com\/([a-zA-Z0-9_-]+)/i);
  if (resMatch?.[1]) return resMatch[1].toLowerCase();
  const apiMatch = trimmed.match(/api\.cloudinary\.com\/v1_1\/([a-zA-Z0-9_-]+)/i);
  if (apiMatch?.[1]) return apiMatch[1].toLowerCase();
  return trimmed.replace(/[^a-zA-Z0-9_-]/g, '').toLowerCase() || DEFAULT_CLOUDINARY_CLOUD_NAME;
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
    xhr.timeout = 180_000; // 3 minutes per request/chunk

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
          reject(new CloudinaryHttpError('Invalid response from Cloudinary server.', xhr.status));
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
        new CloudinaryHttpError(
          detail ? `Upload error: ${detail}` : `Cloudinary upload failed (HTTP ${xhr.status})`,
          xhr.status,
          detail
        )
      );
    };

    xhr.onerror = () => {
      if (signal) signal.removeEventListener('abort', onAbort);
      reject(
        new CloudinaryHttpError(
          'Network error while uploading. Check your internet connection.',
          0,
          'network'
        )
      );
    };

    xhr.ontimeout = () => {
      if (signal) signal.removeEventListener('abort', onAbort);
      reject(
        new CloudinaryHttpError(
          'Upload timed out on slow network. Please retry.',
          408,
          'timeout'
        )
      );
    };

    xhr.onabort = () => {
      if (signal) signal.removeEventListener('abort', onAbort);
      reject(new Error('Upload cancelled.'));
    };

    xhr.send(formData);
  });
}

async function sendWithRetry(
  endpoint: string,
  buildFormData: () => FormData,
  headers: Record<string, string>,
  onLoaded: (loaded: number) => void,
  signal?: AbortSignal,
  maxRetries = 2
): Promise<{ secure_url?: string }> {
  let attempt = 0;
  while (true) {
    try {
      return await sendXhrChunkOrFile(endpoint, buildFormData(), headers, onLoaded, signal);
    } catch (err) {
      if (signal?.aborted) throw err;
      const isCancelled = err instanceof Error && err.message === 'Upload cancelled.';
      if (isCancelled) throw err;

      const status = err instanceof CloudinaryHttpError ? err.status : 0;
      const retryable = status === 0 || status === 408 || status === 429 || status >= 500;
      if (!retryable || attempt >= maxRetries) {
        throw err;
      }
      attempt += 1;
      await new Promise((r) => setTimeout(r, 700 * attempt));
    }
  }
}

function formatUploadError(err: unknown, fileSize: number): Error {
  const msg = err instanceof Error ? err.message : 'Cloudinary upload failed.';
  const lower = msg.toLowerCase();
  if (lower.includes('file size too large') || lower.includes('maximum is') || lower.includes('http 413')) {
    return new Error(
      `Video size (${formatBytes(fileSize)}) exceeds Cloudinary Free plan 100 MB limit. Compress under 100 MB or paste a YouTube / Google Drive link.`
    );
  }
  if (lower.includes('upload preset') || lower.includes('whitelisted')) {
    return new Error(
      'Cloudinary Unsigned Upload Preset error. Open Admin Settings -> Reset Default (ik32chia / ml_default) and verify ml_default is Unsigned.'
    );
  }
  return err instanceof Error ? err : new Error(msg);
}

async function executeCloudinaryUpload(
  file: File,
  cloud: string,
  preset: string,
  targetType: 'image' | 'video' | 'auto',
  options?: {
    onProgress?: (info: CloudinaryUploadProgress) => void;
    signal?: AbortSignal;
  }
): Promise<string> {
  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    cloud
  )}/${targetType}/upload`;

  const totalBytes = Math.max(1, file.size);
  const extMatch = (file.name || '').trim().match(/\.([a-zA-Z0-9]{2,5})$/);
  const fallbackExt = targetType === 'video' ? 'mp4' : targetType === 'image' ? 'jpg' : 'bin';
  const cleanExt = extMatch ? extMatch[1].toLowerCase() : fallbackExt;
  // Always use a clean unique ASCII filename because ml_default has Overwrite:false, Use filename:true, Unique filename:false
  const safeFileName = `ifda_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${cleanExt}`;
  // 6 MB chunks (above Cloudinary 5 MB minimum) for files > 20 MB to survive mobile 4G drops
  const CHUNK_THRESHOLD = 20 * 1024 * 1024;
  const CHUNK_SIZE = 6 * 1024 * 1024;

  if (totalBytes > CHUNK_THRESHOLD) {
    const uniqueUploadId = `ifda_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    let start = 0;
    let lastJson: { secure_url?: string } = {};

    while (start < totalBytes) {
      const end = Math.min(start + CHUNK_SIZE, totalBytes);
      const chunk = file.slice(start, end);
      const contentRange = `bytes ${start}-${end - 1}/${totalBytes}`;
      const baseStart = start;

      lastJson = await sendWithRetry(
        endpoint,
        () => {
          const formData = new FormData();
          formData.append('file', chunk, safeFileName);
          formData.append('upload_preset', preset);
          return formData;
        },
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

  const json = await sendWithRetry(
    endpoint,
    () => {
      const formData = new FormData();
      formData.append('file', file, safeFileName);
      formData.append('upload_preset', preset);
      return formData;
    },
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
  const effectiveCloud = sanitizeCloudinaryCloudName(cloudName);
  const effectivePreset = (uploadPreset || '').trim() || DEFAULT_CLOUDINARY_UPLOAD_PRESET;
  const targetType: 'image' | 'video' | 'auto' = resourceType === 'raw' ? 'auto' : resourceType;

  try {
    return await executeCloudinaryUpload(file, effectiveCloud, effectivePreset, targetType, options);
  } catch (primaryErr) {
    if (options?.signal?.aborted) throw primaryErr;
    const msg = primaryErr instanceof Error ? primaryErr.message : '';
    const lower = msg.toLowerCase();
    const status = primaryErr instanceof CloudinaryHttpError ? primaryErr.status : 0;

    // Do not retry if file simply exceeded Cloudinary Free 100 MB limit
    if (lower.includes('file size too large') || lower.includes('maximum is') || status === 413) {
      throw formatUploadError(primaryErr, file.size);
    }

    const isConfigError =
      status === 401 ||
      status === 404 ||
      lower.includes('preset') ||
      lower.includes('cloud_name') ||
      lower.includes('unknown api key') ||
      lower.includes('whitelisted');

    // Fallback 1: If stale/custom Firestore config failed, retry using pre-configured ik32chia / ml_default
    if (
      isConfigError &&
      (effectiveCloud !== DEFAULT_CLOUDINARY_CLOUD_NAME ||
        effectivePreset !== DEFAULT_CLOUDINARY_UPLOAD_PRESET)
    ) {
      try {
        return await executeCloudinaryUpload(
          file,
          DEFAULT_CLOUDINARY_CLOUD_NAME,
          DEFAULT_CLOUDINARY_UPLOAD_PRESET,
          targetType,
          options
        );
      } catch (fallbackConfigErr) {
        if (targetType === 'video') {
          try {
            return await executeCloudinaryUpload(
              file,
              DEFAULT_CLOUDINARY_CLOUD_NAME,
              DEFAULT_CLOUDINARY_UPLOAD_PRESET,
              'auto',
              options
            );
          } catch (autoErr) {
            throw formatUploadError(autoErr, file.size);
          }
        }
        throw formatUploadError(fallbackConfigErr, file.size);
      }
    }

    // Fallback 2: Some phone video MIME/containers succeed via /auto/upload when /video/upload returns 400
    if (targetType === 'video' && status === 400) {
      try {
        return await executeCloudinaryUpload(
          file,
          effectiveCloud,
          effectivePreset,
          'auto',
          options
        );
      } catch (autoErr) {
        throw formatUploadError(autoErr, file.size);
      }
    }

    throw formatUploadError(primaryErr, file.size);
  }
}

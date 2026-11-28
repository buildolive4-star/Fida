export const DEFAULT_CLOUDINARY_CLOUD_NAME = 'ik32chia';
export const DEFAULT_CLOUDINARY_UPLOAD_PRESET = 'ml_default';

export interface MediaLinkInfo {
  kind: 'direct-video' | 'youtube' | 'embed' | 'zoom' | 'pdf' | 'external';
  embedUrl?: string;
  url: string;
}

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function analyzeMediaUrl(rawUrl?: string): MediaLinkInfo | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  const url = normalizeUrl(rawUrl);
  const lower = url.toLowerCase();

  // Direct Cloudinary or standard MP4 / WebM / OGG / MOV videos
  if (
    lower.includes('res.cloudinary.com') &&
    (lower.includes('/video/upload/') || /\.(mp4|webm|mov|ogg)(\?|$)/i.test(lower))
  ) {
    return { kind: 'direct-video', url };
  }
  if (/\.(mp4|webm|ogg|mov)(\?|$)/i.test(lower)) {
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
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0`,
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

export async function uploadToCloudinary(
  file: File,
  cloudName?: string,
  uploadPreset?: string,
  resourceType: 'image' | 'video' | 'raw' | 'auto' = 'auto'
): Promise<string> {
  const effectiveCloud = (cloudName || '').trim() || DEFAULT_CLOUDINARY_CLOUD_NAME;
  const effectivePreset = (uploadPreset || '').trim() || DEFAULT_CLOUDINARY_UPLOAD_PRESET;

  if (!effectiveCloud || !effectivePreset) {
    throw new Error('Configure Cloudinary Cloud Name and Unsigned Upload Preset in Admin Settings.');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', effectivePreset);

  // Use 'auto' unless caller explicitly requests 'image' or 'video'; PDFs work cleanly with 'auto' on Cloudinary
  const targetType = resourceType === 'raw' ? 'auto' : resourceType;
  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    effectiveCloud
  )}/${targetType}/upload`;

  const response = await fetch(endpoint, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    let detail = '';
    try {
      const errJson = (await response.json()) as { error?: { message?: string } };
      detail = errJson?.error?.message || '';
    } catch {
      detail = await response.text().catch(() => '');
    }
    throw new Error(
      detail ? `Upload error: ${detail}` : `Cloudinary upload failed (HTTP ${response.status})`
    );
  }

  const json = (await response.json()) as { secure_url?: string };
  if (!json.secure_url) {
    throw new Error('Cloudinary did not return a file URL.');
  }
  return json.secure_url;
}

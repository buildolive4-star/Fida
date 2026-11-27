export interface MediaLinkInfo {
  kind: 'direct-video' | 'youtube' | 'zoom' | 'pdf' | 'external';
  embedUrl?: string;
  url: string;
}

export function analyzeMediaUrl(rawUrl?: string): MediaLinkInfo | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  const url = rawUrl.trim();
  const lower = url.toLowerCase();

  // Direct Cloudinary or standard MP4 / WebM / OGG / M3U8 videos
  if (
    lower.includes('res.cloudinary.com') &&
    (lower.includes('/video/upload/') || /\.(mp4|webm|mov|ogg)(\?|$)/i.test(lower))
  ) {
    return { kind: 'direct-video', url };
  }
  if (/\.(mp4|webm|ogg|mov)(\?|$)/i.test(lower)) {
    return { kind: 'direct-video', url };
  }

  // YouTube embed detection
  const ytMatch = url.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch) {
    return {
      kind: 'youtube',
      url,
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}`,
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
  cloudName: string,
  uploadPreset: string,
  resourceType: 'image' | 'video' | 'raw' | 'auto' = 'auto'
): Promise<string> {
  if (!cloudName.trim() || !uploadPreset.trim()) {
    throw new Error('Configure Cloudinary Cloud Name and Unsigned Upload Preset in Admin Settings first.');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset.trim());

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    cloudName.trim()
  )}/${resourceType}/upload`;

  const response = await fetch(endpoint, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Cloudinary upload failed (${response.status}): ${errText.slice(0, 140)}`);
  }

  const json = (await response.json()) as { secure_url?: string };
  if (!json.secure_url) {
    throw new Error('Cloudinary did not return a secure_url.');
  }
  return json.secure_url;
}

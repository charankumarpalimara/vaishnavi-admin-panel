import { apiClient } from "@/shared/api/apiClient";

export interface CloudinaryUploadResponse {
  url: string;
  secureUrl: string;
  publicId: string;
  format: string;
  width: number;
  height: number;
  bytes: number;
}

/**
 * Converts a data:image/...;base64 string into a Blob for FormData upload
 */
export function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(",");
  const mime = parts[0].match(/:(.*?);/)?.[1] || "image/jpeg";
  const binary = atob(parts[1]);
  const array = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    array[i] = binary.charCodeAt(i);
  }
  return new Blob([array], { type: mime });
}

export const uploadApiService = {
  /**
   * Uploads an image (File, Blob, or base64 DataURL) directly to Cloudinary
   * via backend POST /api/upload
   * Returns the secure HTTPS Cloudinary URL (e.g. https://res.cloudinary.com/vaishnavi-beauty/...)
   */
  async uploadImage(
    source: File | Blob | string,
    folder = "vaishnavi-beauty/banners"
  ): Promise<string> {
    // If it's already an HTTP / Cloudinary URL, don't re-upload
    if (typeof source === "string" && (source.startsWith("http://") || source.startsWith("https://"))) {
      return source;
    }

    const formData = new FormData();

    if (typeof source === "string") {
      if (source.startsWith("data:")) {
        const blob = dataUrlToBlob(source);
        formData.append("image", blob, `upload-${Date.now()}.jpg`);
      } else {
        return source;
      }
    } else if (source instanceof File) {
      formData.append("image", source, source.name);
    } else {
      formData.append("image", source, `upload-${Date.now()}.jpg`);
    }

    formData.append("folder", folder);

    const res = await apiClient.upload<CloudinaryUploadResponse>("/api/upload", formData);
    if (res.success && res.data) {
      return res.data.secureUrl || res.data.url;
    }
    throw new Error(res.message || "Failed to upload image to Cloudinary");
  },
};

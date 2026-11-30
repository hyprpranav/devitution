// Cloudinary Storage Service for Notes, PDFs, Question Papers & Images

export interface CloudinaryConfig {
  cloudName: string;
  uploadPreset: string;
  apiKey?: string;
}

const DEFAULT_CLOUDINARY_CONFIG: CloudinaryConfig = {
  cloudName: 'jykxlt2m',
  uploadPreset: 'devitution_uploads',
  apiKey: '',
};

const environmentConfig: CloudinaryConfig = {
  cloudName: (import.meta as any).env?.VITE_CLOUDINARY_CLOUD_NAME || DEFAULT_CLOUDINARY_CONFIG.cloudName,
  uploadPreset: (import.meta as any).env?.VITE_CLOUDINARY_UPLOAD_PRESET || DEFAULT_CLOUDINARY_CONFIG.uploadPreset,
  apiKey: (import.meta as any).env?.VITE_CLOUDINARY_API_KEY || DEFAULT_CLOUDINARY_CONFIG.apiKey,
};
let activeConfig: CloudinaryConfig = { ...environmentConfig };

export const CloudinaryService = {
  getConfig: (): CloudinaryConfig => ({ ...activeConfig }),

  saveConfig: (config: CloudinaryConfig) => {
    activeConfig = { ...config };
  },

  resetConfig: () => {
    activeConfig = { ...environmentConfig };
  },

  isConfigured: (): boolean => {
    const config = CloudinaryService.getConfig();
    return Boolean(config.cloudName && config.uploadPreset);
  },

  /**
   * Upload file directly to Cloudinary using unsigned upload preset
   * Supports PDF documents, images, question paper scans
   */
  uploadFile: async (
    file: File,
    folder: string = 'devitution_materials',
    onProgress?: (progressPercent: number) => void
  ): Promise<{
    success: boolean;
    url: string;
    secureUrl: string;
    publicId: string;
    format: string;
    bytes: number;
    originalFilename: string;
    error?: string;
  }> => {
    const config = CloudinaryService.getConfig();

    if (!config.cloudName || !config.uploadPreset) {
      throw new Error('Cloudinary is not configured. Set the cloud name and unsigned upload preset in the deployment environment.');
    }

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', config.uploadPreset);
      if (folder) {
        formData.append('folder', folder);
      }

      const resourceType = file.type.startsWith('image/') ? 'image' : 'raw';
      const endpoint = `https://api.cloudinary.com/v1_1/${config.cloudName}/${resourceType}/upload`;

      const xhr = new XMLHttpRequest();
      const uploadPromise = new Promise<{
        success: boolean;
        url: string;
        secureUrl: string;
        publicId: string;
        format: string;
        bytes: number;
        originalFilename: string;
        error?: string;
      }>((resolve, reject) => {
        xhr.open('POST', endpoint);

        if (onProgress && xhr.upload) {
          xhr.upload.onprogress = (event) => {
            if (event.lengthComputable) {
              const percent = Math.round((event.loaded / event.total) * 100);
              onProgress(percent);
            }
          };
        }

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            const data = JSON.parse(xhr.responseText);
            resolve({
              success: true,
              url: data.url,
              secureUrl: data.secure_url,
              publicId: data.public_id,
              format: data.format || file.name.split('.').pop() || 'raw',
              bytes: data.bytes || file.size,
              originalFilename: data.original_filename || file.name,
            });
          } else {
            let errorMsg = 'Cloudinary upload error';
            try {
              const err = JSON.parse(xhr.responseText);
              errorMsg = err.error?.message || errorMsg;
            } catch (e) {}
            reject(new Error(errorMsg));
          }
        };

        xhr.onerror = () => {
          reject(new Error('Network error connecting to Cloudinary'));
        };

        xhr.send(formData);
      });

      return await uploadPromise;
    } catch (err: unknown) {
      console.error('Cloudinary upload failure:', err);
      throw err instanceof Error ? err : new Error('Failed to upload the file to Cloudinary.');
    }
  },
};

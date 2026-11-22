// Cloudinary Storage Service for Notes, PDFs, Question Papers & Images

export interface CloudinaryConfig {
  cloudName: string;
  uploadPreset: string;
  apiKey?: string;
}

const STORAGE_KEY = 'devitution_cloudinary_config';

export const CloudinaryService = {
  getConfig: (): CloudinaryConfig => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Error reading cloudinary config', e);
    }
    return {
      cloudName: (import.meta as any).env?.VITE_CLOUDINARY_CLOUD_NAME || 'jykxlt2m',
      uploadPreset: (import.meta as any).env?.VITE_CLOUDINARY_UPLOAD_PRESET || 'devitution_uploads',
      apiKey: (import.meta as any).env?.VITE_CLOUDINARY_API_KEY || '',
    };
  },

  saveConfig: (config: CloudinaryConfig) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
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
      console.warn('Cloudinary is not configured. Falling back to object URL.');
      const localUrl = URL.createObjectURL(file);
      return {
        success: true,
        url: localUrl,
        secureUrl: localUrl,
        publicId: 'local_' + Date.now(),
        format: file.name.split('.').pop() || 'bin',
        bytes: file.size,
        originalFilename: file.name,
      };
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
    } catch (err: any) {
      console.error('Cloudinary upload failure:', err);
      return {
        success: false,
        url: '',
        secureUrl: '',
        publicId: '',
        format: '',
        bytes: 0,
        originalFilename: file.name,
        error: err?.message || 'Failed to upload to Cloudinary',
      };
    }
  },
};

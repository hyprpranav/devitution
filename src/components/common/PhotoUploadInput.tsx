import React, { useState, useRef } from 'react';
import { Camera, Upload, X, Check, Image as ImageIcon, RefreshCw } from 'lucide-react';
import { CloudinaryService } from '../../services/cloudinary';

interface PhotoUploadInputProps {
  value?: string;
  onChange: (url: string) => void;
  label?: string;
  subLabel?: string;
}

export const PhotoUploadInput: React.FC<PhotoUploadInputProps> = ({
  value,
  onChange,
  label = 'Profile Photo',
  subLabel = '(Optional — can be taken or uploaded later)',
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // File upload handler (from phone gallery or computer)
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadError('');
    try {
      const res = await CloudinaryService.uploadFile(file, 'devitution_profiles');
      if (!res.success || !res.secureUrl) {
        throw new Error(res.error || 'Cloudinary did not return a file URL.');
      }
      onChange(res.secureUrl);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setIsUploading(false);
    }
  };

  // Start Webcam
  const startCamera = async () => {
    setShowCameraModal(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } },
        audio: false,
      });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) {
      console.warn('Webcam access not allowed, fallback to file camera input:', err);
      // Trigger native mobile device camera input
      fileInputRef.current?.click();
      setShowCameraModal(false);
    }
  };

  // Stop Webcam
  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
    setShowCameraModal(false);
  };

  // Snap photo from video feed
  const captureSnapshot = async () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 480;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      setIsUploading(true);
      setUploadError('');
      canvas.toBlob(async (blob) => {
        try {
          if (!blob) throw new Error('Could not prepare the captured photo for upload.');
          const file = new File([blob], `capture-${Date.now()}.jpg`, { type: 'image/jpeg' });
          const res = await CloudinaryService.uploadFile(file, 'devitution_profiles');
          if (!res.success || !res.secureUrl) {
            throw new Error(res.error || 'Cloudinary did not return a photo URL.');
          }
          onChange(res.secureUrl);
        } catch (err) {
          setUploadError(err instanceof Error ? err.message : 'Photo upload failed.');
        } finally {
          setIsUploading(false);
        }
      }, 'image/jpeg');
    }
    stopCamera();
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          {label}{' '}
          <span className="text-[11px] font-normal text-slate-400 dark:text-slate-500">
            {subLabel}
          </span>
        </label>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="text-[11px] text-rose-500 hover:text-rose-600 flex items-center gap-1 font-medium"
          >
            <X className="w-3 h-3" />
            <span>Remove Photo</span>
          </button>
        )}
      </div>

      {uploadError && (
        <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
          {uploadError}
        </p>
      )}

      <div className="flex items-center gap-3">
        {/* Photo Preview or Initials Placeholder */}
        <div className="relative w-14 h-14 rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 shrink-0 flex items-center justify-center shadow-xs">
          {value ? (
            <img src={value} alt="Profile" className="w-full h-full object-cover" />
          ) : (
            <ImageIcon className="w-6 h-6 text-slate-400" />
          )}
          {isUploading && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
              <RefreshCw className="w-4 h-4 text-white animate-spin" />
            </div>
          )}
        </div>

        {/* Action Buttons: Upload or Snap */}
        <div className="flex flex-wrap items-center gap-2">
          {/* File Picker */}
          <input
            type="file"
            ref={fileInputRef}
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold transition-colors"
          >
            <Upload className="w-3.5 h-3.5 text-indigo-500" />
            <span>Upload Photo</span>
          </button>

          {/* Camera Button */}
          <button
            type="button"
            onClick={startCamera}
            disabled={isUploading}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 rounded-xl text-xs font-semibold transition-colors"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Take Picture</span>
          </button>
        </div>
      </div>

      {/* Live Camera Modal */}
      {showCameraModal && (
        <div className="fixed inset-0 z-70 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 max-w-sm w-full space-y-4 shadow-2xl text-center">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Camera className="w-4 h-4 text-indigo-400" />
                <span>Capture Profile Picture</span>
              </h4>
              <button onClick={stopCamera} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative aspect-square rounded-2xl overflow-hidden bg-black border border-slate-800">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover mirror"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={stopCamera}
                className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={captureSnapshot}
                className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-xs font-bold text-white rounded-xl shadow-md flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Snap Photo</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

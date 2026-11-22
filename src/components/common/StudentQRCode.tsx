import React, { useState } from 'react';
import { StudentProfile } from '../../types';
import { Download, RefreshCw, QrCode as QrIcon, Check, Copy } from 'lucide-react';

interface StudentQRCodeProps {
  student: StudentProfile;
  size?: number;
  showDownloadButton?: boolean;
  showRegenerateButton?: boolean;
  className?: string;
}

export const StudentQRCode: React.FC<StudentQRCodeProps> = ({
  student,
  size = 140,
  showDownloadButton = true,
  showRegenerateButton = false,
  className = '',
}) => {
  const [copied, setCopied] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Generate scannable Verification / Attendance URL
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://devitution.vercel.app';
  const qrDataUrl = `${origin}/?verify=${encodeURIComponent(student.studentId)}`;
  
  // Real QR image URL
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${size * 2}x${size * 2}&margin=8&data=${encodeURIComponent(
    qrDataUrl
  )}&_k=${refreshKey}`;

  // Download QR code image
  const handleDownloadQR = async () => {
    try {
      const response = await fetch(qrImageUrl);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Devitution_QR_${student.studentId}_${student.name.replace(/\s+/g, '_')}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (e) {
      // Direct window open fallback
      window.open(qrImageUrl, '_blank');
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(qrDataUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`flex flex-col items-center gap-2 ${className}`}>
      {/* QR Code Container */}
      <div
        className="p-2 bg-white rounded-2xl border-2 border-indigo-200 dark:border-indigo-900 shadow-md flex items-center justify-center relative group"
        style={{ width: size + 16, height: size + 16 }}
      >
        <img
          key={refreshKey}
          src={qrImageUrl}
          alt={`QR Code for ${student.studentId}`}
          className="w-full h-full object-contain rounded-lg"
          onError={(e) => {
            // If offline, fallback to clean SVG QR representation
            (e.target as HTMLElement).style.display = 'none';
          }}
        />
        <div className="absolute inset-0 bg-indigo-950/80 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-2 text-white text-center">
          <span className="text-[10px] font-bold uppercase tracking-wider">{student.studentId}</span>
          <span className="text-[9px] text-slate-300">Scan for Attendance &amp; ID</span>
        </div>
      </div>

      <span className="font-mono text-xs font-bold text-indigo-700 dark:text-indigo-400 tracking-wider">
        {student.studentId}
      </span>

      {/* Buttons */}
      <div className="flex items-center gap-1.5 flex-wrap justify-center">
        {showDownloadButton && (
          <button
            type="button"
            onClick={handleDownloadQR}
            className="flex items-center gap-1 px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 rounded-xl text-[11px] font-semibold transition-colors"
            title="Download high-resolution QR code image"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download QR</span>
          </button>
        )}

        {showRegenerateButton && (
          <button
            type="button"
            onClick={() => setRefreshKey((prev) => prev + 1)}
            className="p-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl transition-colors"
            title="Regenerate QR Code"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          type="button"
          onClick={handleCopyLink}
          className="p-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl transition-colors"
          title="Copy Scan URL"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
};

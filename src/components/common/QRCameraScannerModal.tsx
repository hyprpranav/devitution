import React, { useState, useEffect, useRef } from 'react';
import { DataService } from '../../services/dataService';
import { StudentProfile } from '../../types';
import {
  Camera,
  X,
  Scan,
  AlertCircle,
  CheckCircle2,
  Search,
  User,
  Sparkles,
  RefreshCw,
} from 'lucide-react';

interface QRCameraScannerModalProps {
  onClose: () => void;
  onScanSuccess: (studentId: string) => void;
}

export const QRCameraScannerModal: React.FC<QRCameraScannerModalProps> = ({
  onClose,
  onScanSuccess,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [hasCamera, setHasCamera] = useState<boolean>(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(true);
  const [manualCode, setManualCode] = useState<string>('');
  const [searchStudent, setSearchStudent] = useState<string>('');

  const students = DataService.getStudents();

  // Start Camera
  useEffect(() => {
    let active = true;

    const startCamera = async () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setHasCamera(false);
          setCameraError('Camera access is not supported by your browser.');
          return;
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 640 }, height: { ideal: 480 } },
        });

        if (!active) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      } catch (err: any) {
        if (!active) return;
        setHasCamera(false);
        setCameraError(err.message || 'Unable to access device camera. Please enter student ID manually below.');
      }
    };

    startCamera();

    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;

    // Clean up code if full URL was pasted (e.g. https://...?verify=DT001)
    let code = manualCode.trim();
    if (code.includes('verify=')) {
      const match = code.match(/verify=([^&]+)/i);
      if (match) code = decodeURIComponent(match[1]);
    }

    onScanSuccess(code);
    onClose();
  };

  const handleSelectStudent = (studentId: string) => {
    onScanSuccess(studentId);
    onClose();
  };

  // Filtered student list for quick tap
  const matchedStudents = students.filter(
    (s) =>
      s.name.toLowerCase().includes(searchStudent.toLowerCase()) ||
      s.studentId.toLowerCase().includes(searchStudent.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Scan className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">
              Live QR Attendance Scanner
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs">
          {/* Camera Viewfinder */}
          {hasCamera ? (
            <div className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden border-2 border-indigo-500 shadow-inner flex items-center justify-center">
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              {/* Aiming Reticle / Laser Scan Line */}
              <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
                <div className="w-44 h-44 border-2 border-dashed border-indigo-400 rounded-2xl relative shadow-[0_0_15px_rgba(99,102,241,0.5)]">
                  <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-rose-500 to-transparent absolute top-1/2 -translate-y-1/2 animate-pulse" />
                </div>
                <span className="mt-3 px-2 py-0.5 bg-black/70 text-white text-[10px] rounded-full font-medium tracking-wide">
                  Point camera at student QR code
                </span>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-2xl flex items-start gap-3 text-amber-800 dark:text-amber-200">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Camera Viewfinder Inactive</p>
                <p className="text-[11px] mt-0.5">{cameraError}</p>
              </div>
            </div>
          )}

          {/* Manual Student ID / Code Entry */}
          <form onSubmit={handleManualSubmit} className="space-y-2">
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              Instant ID or Scanned URL Input
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="e.g. DT001 or dt001"
                className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-sm uppercase focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-colors shadow-sm"
              >
                Scan Code
              </button>
            </div>
          </form>

          {/* Quick Select Student List */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-600 dark:text-slate-400 text-[11px]">
                Or select student to mark instantly ({students.length} enrolled):
              </span>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchStudent}
                onChange={(e) => setSearchStudent(e.target.value)}
                placeholder="Search by name or DT001..."
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
              />
            </div>

            <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
              {matchedStudents.length > 0 ? (
                matchedStudents.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSelectStudent(s.studentId)}
                    className="w-full p-2.5 flex items-center justify-between text-left hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <img
                        src={s.photo || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200'}
                        alt={s.name}
                        className="w-7 h-7 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
                      />
                      <div>
                        <p className="font-bold text-slate-800 dark:text-slate-200">{s.name}</p>
                        <p className="text-[10px] text-slate-400">{s.studyingClass} • {s.tuitionBatch}</p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-mono font-bold text-[10px] rounded-md border border-indigo-200 dark:border-indigo-800">
                      {s.studentId}
                    </span>
                  </button>
                ))
              ) : (
                <p className="p-3 text-center text-slate-400 text-[11px]">
                  No matching student records found.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold rounded-xl text-xs transition-colors"
          >
            Close Scanner
          </button>
        </div>
      </div>
    </div>
  );
};

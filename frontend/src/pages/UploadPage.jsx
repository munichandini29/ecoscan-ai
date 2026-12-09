import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { analyzeImage } from '../services/api';
import {
  Camera,
  MapPin,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ArrowLeft,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';

// Compress high-resolution phone camera photos to max 800px JPEG (~100 KB) before upload
const compressImage = (file, maxDim = 800, quality = 0.8) =>
  new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) =>
          resolve(blob ? new File([blob], file.name, { type: 'image/jpeg' }) : file),
        'image/jpeg',
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });

export default function UploadPage({ user }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [category, setCategory] = useState('Auto-Detect');
  const [location, setLocation] = useState('');
  const [gpsStatus, setGpsStatus] = useState('Detecting GPS...');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [isDuplicateError, setIsDuplicateError] = useState(false);

  const storedUser = (() => {
    try {
      return JSON.parse(
        localStorage.getItem('ecoscan_user') || localStorage.getItem('user') || 'null'
      );
    } catch {
      return null;
    }
  })();

  const activeUser = user || storedUser;
  const currentUserId = (
    activeUser?.id ||
    activeUser?.user_id ||
    activeUser?.userId ||
    activeUser?.citizenId ||
    'CIT-101'
  ).trim();
  const currentUserName = (
    activeUser?.name ||
    activeUser?.fullName ||
    'Citizen User'
  ).trim();

  const captureGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('GPS unsupported on browser');
      setLocation('13.02952, 80.01687 (Fallback Campus GPS)');
      return;
    }
    setGpsStatus('Locking hardware GPS...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(5);
        const lng = pos.coords.longitude.toFixed(5);
        setLocation(`Live GPS (${lat}, ${lng})`);
        setGpsStatus('GPS Locked');
      },
      () => {
        setGpsStatus('GPS permission denied — using fallback');
        setLocation('13.02952, 80.01687');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  useEffect(() => {
    captureGps();
  }, []);

  const handleFileChange = async (e) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;

    const compressed = await compressImage(rawFile);
    setSelectedFile(compressed);
    setResult(null);
    setErrorMsg('');
    setIsDuplicateError(false);

    const reader = new FileReader();
    reader.onloadend = () => setPreviewUrl(reader.result);
    reader.readAsDataURL(compressed);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setErrorMsg('Please capture or select a site photo first.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    setIsDuplicateError(false);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('category', category);
      formData.append('location', location || '13.02952, 80.01687');
      formData.append('user_id', currentUserId);
      formData.append('submitted_by', currentUserName);

      const response = await analyzeImage(formData);
      setResult(response);
    } catch (err) {
      const status = err.response?.status;
      const detail =
        err.response?.data?.detail ||
        'Server is waking up or busy. Please wait a few seconds and try again.';
      setIsDuplicateError(status === 409);
      setErrorMsg(detail);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-emerald-700 mb-1"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Citizen Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">New AI Environmental Hazard Scan</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Reporting as <span className="font-semibold text-emerald-700">{currentUserName}</span> ({currentUserId})
          </p>
        </div>
      </div>

      {/* Upload Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5"
      >
        {/* Photo Input */}
        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-2">
            1. Capture or Upload Site Photo
          </label>
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-xl p-6 cursor-pointer bg-slate-50 hover:bg-emerald-50/40 transition">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Preview"
                className="max-h-64 rounded-lg object-contain shadow-sm"
              />
            ) : (
              <div className="text-center space-y-2">
                <Camera className="w-10 h-10 text-emerald-600 mx-auto" />
                <p className="text-sm font-medium text-slate-700">
                  Tap to take a live camera photo or choose an image
                </p>
                <p className="text-xs text-slate-400">
                  Auto-compressed to 800px for fast AI cloud audit
                </p>
              </div>
            )}
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>

        {/* Category & GPS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">
              2. Hazard Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="Auto-Detect">Auto-Detect (Recommended — CLIP AI)</option>
              <option value="Garbage Dump">Garbage Dump</option>
              <option value="Plastic Waste">Plastic Waste</option>
              <option value="Smoke Pollution">Smoke Pollution</option>
              <option value="Water Pollution">Water Pollution</option>
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-semibold text-slate-800">
                3. Hardware GPS Coordinates
              </label>
              <button
                type="button"
                onClick={captureGps}
                className="text-xs font-medium text-emerald-700 hover:underline flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" /> {gpsStatus}
              </button>
            </div>
            <div className="relative">
              <MapPin className="w-4 h-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={location}
                readOnly
                className="w-full pl-9 pr-3 py-2.5 border border-slate-200 bg-slate-100 text-slate-700 rounded-xl text-sm cursor-not-allowed"
              />
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={submitting || !selectedFile}
          className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-semibold rounded-xl shadow-sm flex items-center justify-center gap-2 transition"
        >
          {submitting ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" /> Running CLIP AI Vision Audit...
            </>
          ) : (
            <>
              <UploadCloud className="w-5 h-5" /> Run AI Audit & Submit Ticket
            </>
          )}
        </button>
      </form>

      {/* Error / Duplicate Guardrail Banner */}
      {errorMsg && (
        <div
          className={`p-4 rounded-xl border text-sm flex items-start gap-3 ${
            isDuplicateError
              ? 'bg-amber-50 border-amber-300 text-amber-900'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">
              {isDuplicateError ? 'Anti-Spam Guardrail Triggered' : 'Submission Blocked'}
            </p>
            <p className="mt-0.5">{errorMsg}</p>
          </div>
        </div>
      )}

      {/* AI Result Card */}
      {result && (
        <div className="bg-white p-6 rounded-2xl border border-emerald-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              {result.ticket_created ? (
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              ) : (
                <ShieldCheck className="w-6 h-6 text-blue-600" />
              )}
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {result.ticket_created
                    ? `Ticket #ECO-${100 + result.id} Created`
                    : 'Clean Environment Confirmed'}
                </h2>
                <p className="text-xs text-slate-500">
                  AI Confidence: <span className="font-semibold">{result.confidence}%</span> • Severity:{' '}
                  <span className="font-semibold">{result.severity}</span>
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
              {result.category}
            </span>
          </div>

          <p className="text-sm text-slate-700">{result.impact}</p>

          {Array.isArray(result.action_steps) && result.action_steps.length > 0 && (
            <div>
              <p className="text-xs font-bold uppercase text-slate-500 mb-1.5">
                Recommended Remediation Steps
              </p>
              <ul className="list-disc list-inside text-sm text-slate-700 space-y-1">
                {result.action_steps.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ul>
            </div>
          )}

          {result.ticket_created && (
            <div className="pt-2">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-xl transition"
              >
                View Ticket on Citizen Dashboard
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
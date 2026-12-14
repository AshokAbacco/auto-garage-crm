// client/src/bikePages/OCRScanner/components/BikeOCRUploader.jsx
import React, { useRef, useState } from "react";
import { FiUpload, FiCamera, FiX } from "react-icons/fi";
import CameraComponent from "./BikeCameraComponent.jsx";
import { tk, btnBase } from "../../bikeUi";

const OCRUploader = ({
  isDark,
  onImageSelect,
  onImageCaptured,
  selectedImage,
  onReset,
}) => {
  const t = tk(isDark);
  const fileInputRef = useRef(null);
  const [cameraOpen, setCameraOpen] = useState(false);

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      onImageSelect(event.target.result);
      onImageCaptured(event.target.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div>
      {/* If image already selected → show preview */}
      {selectedImage ? (
        <div
          className={`relative overflow-hidden rounded-xl border-2 ${t.inner}`}
        >
          <img
            src={selectedImage}
            alt="Preview"
            className="h-80 w-full object-contain"
          />
          <button
            type="button"
            onClick={onReset}
            aria-label="Remove image"
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-xl bg-red-600 text-white shadow-lg hover:bg-red-700"
          >
            <FiX size={16} />
          </button>
        </div>
      ) : cameraOpen ? (
        /* Camera Mode */
        <CameraComponent
          isDark={isDark}
          onCapture={(img) => {
            setCameraOpen(false);
            onImageSelect(img);
            onImageCaptured(img);
          }}
          onStop={() => setCameraOpen(false)}
        />
      ) : (
        /* Upload UI + Camera Button */
        <div
          onClick={() => fileInputRef.current.click()}
          className={`cursor-pointer rounded-xl border-2 border-dashed px-4 py-10 text-center transition ${
            isDark
              ? "border-white/10 bg-white/5 hover:border-white/40"
              : "border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#001F3F]"
          }`}
        >
          <div
            className={`mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl shadow-lg ${t.chipNavy}`}
          >
            <FiUpload size={22} />
          </div>

          <h3
            className={`text-[16px] font-black uppercase tracking-tight ${t.heading}`}
          >
            Upload RC document
          </h3>
          <p className={`mt-1 text-[12px] font-semibold ${t.muted}`}>
            JPG / PNG
          </p>

          <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
            {/* Upload Button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current.click();
              }}
              className={`${btnBase} h-10 px-5 ${t.btnPrimary} shadow-lg`}
            >
              <FiUpload size={14} /> Browse file
            </button>

            {/* Camera Button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setCameraOpen(true);
              }}
              className={`${btnBase} h-10 border-2 px-5 ${t.btnGhost} ${isDark ? "" : "bg-white"}`}
            >
              <FiCamera size={14} /> Use camera
            </button>
          </div>
        </div>
      )}

      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        className="hidden"
        onChange={handleFileSelect}
      />
    </div>
  );
};

export default OCRUploader;
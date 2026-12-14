// client/src/pages/details/components/CameraComponent.jsx
import React, { useRef, useState, useEffect } from "react";
import { FiCamera, FiX, FiRefreshCw, FiZap } from "react-icons/fi";
import { tk, btnBase } from "../../bikeUi";

const CameraComponent = ({ onCapture, onStop, isDark }) => {
    const t = tk(isDark);
    const videoRef = useRef(null);
    const [stream, setStream] = useState(null);
    const [cameraActive, setCameraActive] = useState(false);
    const [facingMode, setFacingMode] = useState("environment");
    const [torchEnabled, setTorchEnabled] = useState(false);

    // Start camera
    const startCamera = async (mode = facingMode) => {
        try {
            stopCamera();

            const constraints = {
                video: {
                    facingMode: { ideal: mode },
                    width: { ideal: 1920 },
                    height: { ideal: 1080 },
                },
            };

            const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
            setStream(mediaStream);

            if (videoRef.current) {
                videoRef.current.srcObject = mediaStream;
                await videoRef.current.play();
            }

            setCameraActive(true);
        } catch (err) {
            console.error("Camera start error:", err);
            alert("Could not access camera. Please check permissions.");
        }
    };

    // Stop camera
    const stopCamera = () => {
        if (stream) {
            stream.getTracks().forEach((track) => track.stop());
            setStream(null);
        }
        setCameraActive(false);
    };

    // Capture image
    const captureImage = () => {
        if (!videoRef.current) return;

        const canvas = document.createElement("canvas");
        canvas.width = videoRef.current.videoWidth;
        canvas.height = videoRef.current.videoHeight;

        const ctx = canvas.getContext("2d");
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);

        const imageData = canvas.toDataURL("image/jpeg", 0.9);
        onCapture(imageData);
    };

    // Switch camera
    const switchCamera = async () => {
        const newMode = facingMode === "environment" ? "user" : "environment";
        setFacingMode(newMode);
        await startCamera(newMode);
    };

    // Toggle flashlight (if supported)
    const toggleTorch = async () => {
        try {
            if (!stream) return;
            const track = stream.getVideoTracks()[0];
            const capabilities = track.getCapabilities();

            if (capabilities.torch) {
                const newTorchState = !torchEnabled;
                await track.applyConstraints({
                    advanced: [{ torch: newTorchState }],
                });
                setTorchEnabled(newTorchState);
            } else {
                alert("Flashlight not supported on this device.");
            }
        } catch (err) {
            console.warn("Torch toggle failed:", err);
        }
    };

    useEffect(() => {
        startCamera();
        return () => stopCamera();
        // eslint-disable-next-line
    }, []);

    return (
        <div className="relative mx-auto w-full max-w-2xl">
            {/* Video Stream */}
            <div className="relative overflow-hidden rounded-xl border-2 border-[#001F3F] bg-[#000814]">
                <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="h-80 w-full object-cover"
                />
                {/* Frame Overlay */}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="flex h-5/6 w-5/6 items-center justify-center rounded-xl border-2 border-dashed border-white/80">
                        <span className="rounded-lg bg-[#000814]/70 px-3 py-1.5 text-[12px] font-black uppercase tracking-wider text-white backdrop-blur">
                            Position document here
                        </span>
                    </div>
                </div>
            </div>

            {/* Control Buttons */}
            <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:justify-center">
                <button
                    type="button"
                    onClick={captureImage}
                    className={`${btnBase} h-10 px-5 ${t.btnPrimary} shadow-lg`}
                >
                    <FiCamera size={14} /> Capture
                </button>

                <button
                    type="button"
                    onClick={switchCamera}
                    className={`${btnBase} h-10 border-2 px-4 ${t.btnGhost}`}
                >
                    <FiRefreshCw size={14} /> Flip
                </button>

                <button
                    type="button"
                    onClick={toggleTorch}
                    className={`${btnBase} h-10 border-2 px-4 ${
                        torchEnabled
                            ? "border-amber-500/40 bg-amber-500/10 text-amber-600"
                            : t.btnGhost
                    }`}
                >
                    <FiZap size={14} /> {torchEnabled ? "Torch on" : "Torch off"}
                </button>

                <button
                    type="button"
                    onClick={() => {
                        stopCamera();
                        onStop?.();
                    }}
                    className={`${btnBase} h-10 border-2 border-red-500/30 px-4 text-red-500 hover:bg-red-500/10`}
                >
                    <FiX size={14} /> Stop
                </button>
            </div>
        </div>
    );
};

export default CameraComponent;
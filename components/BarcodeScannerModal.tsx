import React, { useEffect, useRef, useState, useCallback } from 'react';
import { XIcon } from './icons/XIcon';

// Augment window for BarcodeDetector API
declare global {
    interface Window {
        BarcodeDetector: any;
    }
}

interface BarcodeScannerModalProps {
    isOpen: boolean;
    onClose: () => void;
    onScan: (barcode: string) => void;
}

const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({ isOpen, onClose, onScan }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [error, setError] = useState<string | null>(null);
    const [scanFeedback, setScanFeedback] = useState(false);
    const beepAudio = useRef<AudioContext | null>(null);

    // Create a Web Audio API context for the beep sound
    useEffect(() => {
        try {
            const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
            beepAudio.current = audioCtx;
        } catch (e) {
            console.warn("Web Audio API is not supported in this browser.");
        }
        return () => {
            beepAudio.current?.close().catch(console.error);
        }
    }, []);

    const playBeep = useCallback(() => {
        if (!beepAudio.current || beepAudio.current.state === 'suspended') {
            beepAudio.current?.resume();
        }
        if (!beepAudio.current) return;
        const oscillator = beepAudio.current.createOscillator();
        const gainNode = beepAudio.current.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(beepAudio.current.destination);
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(880, beepAudio.current.currentTime);
        gainNode.gain.setValueAtTime(0.3, beepAudio.current.currentTime);
        oscillator.start();
        oscillator.stop(beepAudio.current.currentTime + 0.1);
    }, []);

    useEffect(() => {
        if (!isOpen) {
            setError(null);
            return;
        }

        let stream: MediaStream | null = null;
        let animationFrameId: number;
        let lastScanTime = 0;

        const startScan = async () => {
            if (!('BarcodeDetector' in window)) {
                setError('Barcode scanning is not supported by this browser.');
                return;
            }
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                setError('Camera access is not supported by this browser.');
                return;
            }

            try {
                stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
                });

                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    await videoRef.current.play();
                }

                const barcodeDetector = new window.BarcodeDetector({
                    formats: ['ean_13', 'ean_8', 'code_128', 'qr_code', 'upc_a', 'upc_e']
                });

                const detectBarcode = async () => {
                    if (videoRef.current && videoRef.current.readyState >= 2) {
                        const barcodes = await barcodeDetector.detect(videoRef.current);
                        if (barcodes.length > 0) {
                            const now = Date.now();
                            if (now - lastScanTime > 1500) { // Throttle scans
                                lastScanTime = now;
                                onScan(barcodes[0].rawValue);
                                playBeep();
                                setScanFeedback(true);
                                setTimeout(() => setScanFeedback(false), 300);
                            }
                        }
                    }
                    animationFrameId = requestAnimationFrame(detectBarcode);
                };
                detectBarcode();

            } catch (err) {
                console.error('Error accessing camera:', err);
                if (err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')) {
                    setError('Camera permission denied. Please enable camera access in your browser settings.');
                } else {
                    setError('Could not access camera. Make sure it is not in use by another application.');
                }
            }
        };

        startScan();

        return () => {
            cancelAnimationFrame(animationFrameId);
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
            }
            if (videoRef.current) {
                videoRef.current.srcObject = null;
            }
        };
    }, [isOpen, onScan, playBeep]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/80 z-50 flex flex-col items-center justify-center" onClick={onClose}>
            <div className="absolute top-4 right-4">
                <button onClick={onClose} className="p-2 rounded-full bg-black/50 hover:bg-black/70 text-white">
                    <XIcon className="w-6 h-6" />
                </button>
            </div>
            
            <div className="relative w-full max-w-2xl aspect-[4/3] overflow-hidden rounded-lg shadow-2xl">
                <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
                <div className={`absolute inset-0 border-8 transition-colors duration-300 ${scanFeedback ? 'border-green-400' : 'border-transparent'}`} />
                <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-4/5 h-1/3 border-2 border-dashed border-white/50 rounded-lg" />
                </div>
                 <div className="absolute top-1/2 left-0 w-full h-1 bg-red-500/50 animate-pulse" />
            </div>

            {error ? (
                 <div className="mt-4 p-4 bg-red-100/90 text-red-900 rounded-md text-center max-w-md">
                    <h3 className="font-bold">Error</h3>
                    <p>{error}</p>
                </div>
            ) : (
                <p className="mt-4 text-white/80 font-semibold text-lg drop-shadow-md">
                    Align barcode within the frame
                </p>
            )}
        </div>
    );
};

export default BarcodeScannerModal;

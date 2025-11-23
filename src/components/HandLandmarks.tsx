"use client";

import React, { useRef, useEffect, useCallback, useState } from "react";
import { Hands, Results } from "@mediapipe/hands";
import { drawConnectors } from "@mediapipe/drawing_utils";
import { toast } from "sonner";

interface HandLandmarksProps {
  mediaSource: 'camera' | null; // Simplified prop to only 'camera' or null
  onResults?: (results: Results) => void;
}

const HandLandmarks: React.FC<HandLandmarksProps> = ({ mediaSource, onResults }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handsRef = useRef<Hands | null>(null);
  const animationFrameId = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);

  const onHandsResults = useCallback((results: Results) => {
    if (!canvasRef.current || !videoRef.current) return;

    const canvasCtx = canvasRef.current.getContext("2d");
    if (!canvasCtx) return;

    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    
    if (results.image) {
      canvasCtx.drawImage(results.image, 0, 0, canvasRef.current.width, canvasRef.current.height);
    } else {
      console.warn("results.image is not available for drawing.");
    }

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      for (const landmarks of results.multiHandLandmarks) {
        drawConnectors(canvasCtx, landmarks, Hands.HAND_CONNECTIONS, {
          color: "#00FF00",
          lineWidth: 5,
        });
      }
    }
    canvasCtx.restore();

    if (onResults) {
      onResults(results);
    }
  }, [onResults]);

  // Initialize MediaPipe Hands model
  useEffect(() => {
    handsRef.current = new Hands({
      locateFile: (file) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
      },
    });

    handsRef.current.setOptions({
      maxNumHands: 2,
      modelComplexity: 1,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
    handsRef.current.onResults(onHandsResults);

    return () => {
      if (handsRef.current) {
        handsRef.current.close();
        handsRef.current = null;
      }
    };
  }, [onHandsResults]);

  // Function to send frames to MediaPipe
  const sendFramesToHands = useCallback(async () => {
    if (videoRef.current && handsRef.current && videoRef.current.readyState === 4) {
      await handsRef.current.send({ image: videoRef.current });
    }
    if (mediaSource === 'camera') { // Only continue sending frames if camera is active
      animationFrameId.current = requestAnimationFrame(sendFramesToHands);
    }
  }, [mediaSource]);

  // Manage camera stream
  useEffect(() => {
    const startCamera = async () => {
      if (!videoRef.current) return;

      setMediaError(null); // Clear previous errors
      
      const setupVideoElement = () => {
        if (videoRef.current && canvasRef.current) {
          canvasRef.current.width = videoRef.current.videoWidth;
          canvasRef.current.height = videoRef.current.videoHeight;
        }
        videoRef.current?.play()
          .then(() => {
            animationFrameId.current = requestAnimationFrame(sendFramesToHands);
          })
          .catch((playError) => {
            console.error("Failed to play video element:", playError);
            toast.error(`Failed to play camera feed: ${playError.message}.`);
            setMediaError(`Failed to play camera feed: ${playError.message}.`);
          });
      };

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        streamRef.current = stream;
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = setupVideoElement;
      } catch (error) {
        console.error("Failed to start camera:", error);
        const errorMessage = error instanceof Error ? error.message : String(error);
        toast.error(`Failed to start camera: ${errorMessage}. Please check permissions.`);
        setMediaError(`Failed to start camera: ${errorMessage}. Please check permissions.`);
      }
    };

    const stopCamera = () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
        animationFrameId.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
        videoRef.current.pause();
      }
      setMediaError(null); // Clear error when camera is stopped
    };

    if (mediaSource === 'camera') {
      startCamera();
    } else {
      stopCamera();
    }

    return () => {
      stopCamera(); // Cleanup on unmount
    };
  }, [mediaSource, sendFramesToHands]);

  return (
    <div className="relative w-full aspect-video bg-gray-200 rounded-lg overflow-hidden">
      <video ref={videoRef} className="absolute w-full h-full object-cover transform scaleX(-1)" autoPlay playsInline muted />
      <canvas ref={canvasRef} className="absolute w-full h-full object-cover transform scaleX(-1)" />
      {mediaSource === null && !mediaError && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-800 bg-opacity-75 text-white text-lg">
          Webcam inactive.
        </div>
      )}
      {mediaError && (
        <div className="absolute inset-0 flex items-center justify-center bg-red-800 bg-opacity-75 text-white text-lg p-4 text-center">
          Error: {mediaError}
        </div>
      )}
    </div>
  );
};

export default HandLandmarks;
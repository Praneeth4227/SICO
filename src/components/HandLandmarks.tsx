"use client";

import React, { useRef, useEffect, useCallback, useState } from "react";
import { Hands, Results, NormalizedLandmark } from "@mediapipe/hands";
import { drawConnectors } from "@mediapipe/drawing_utils";
import { toast } from "sonner"; // Import toast for notifications

interface HandLandmarksProps {
  isActive: boolean;
  // Now explicitly passing multiHandLandmarks (array of hands)
  onResults?: (multiHandLandmarks: NormalizedLandmark[][]) => void;
}

const HandLandmarks: React.FC<HandLandmarksProps> = ({ isActive, onResults }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handsRef = useRef<Hands | null>(null);
  const animationFrameId = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null); // To keep track of the media stream
  const [cameraError, setCameraError] = useState<string | null>(null);

  const onHandsResults = useCallback((results: Results) => {
    if (!canvasRef.current || !videoRef.current) return;

    const canvasCtx = canvasRef.current.getContext("2d");
    if (!canvasCtx) return;

    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    
    if (results.image) {
      canvasCtx.drawImage(results.image, 0, 0, canvasRef.current.width, canvasRef.current.height);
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
      // Pass the array of detected hands directly
      onResults(results.multiHandLandmarks || []);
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
      maxNumHands: 2, // Allow detection of up to two hands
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
    if (isActive) {
      animationFrameId.current = requestAnimationFrame(sendFramesToHands);
    }
  }, [isActive]);

  // Manage camera stream
  useEffect(() => {
    const startCamera = async () => {
      if (!videoRef.current) return;

      setCameraError(null); // Clear previous errors
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        streamRef.current = stream; // Store the stream
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          if (videoRef.current && canvasRef.current) {
            canvasRef.current.width = videoRef.current.videoWidth;
            canvasRef.current.height = videoRef.current.videoHeight;
          }
          videoRef.current?.play()
            .then(() => {
              // Start sending frames to MediaPipe after video starts playing
              if (isActive) {
                animationFrameId.current = requestAnimationFrame(sendFramesToHands);
              }
            })
            .catch((playError) => {
              toast.error(`Failed to play video: ${playError.message}.`);
              setCameraError(`Failed to play video: ${playError.message}.`);
            });
        };
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        toast.error(`Failed to start camera: ${errorMessage}. Please check permissions.`);
        setCameraError(`Failed to start camera: ${errorMessage}. Please check permissions.`);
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
      }
      setCameraError(null); // Clear error when camera is stopped
    };

    if (isActive) {
      startCamera();
    } else {
      stopCamera();
    }

    return () => {
      stopCamera(); // Cleanup on unmount
    };
  }, [isActive, sendFramesToHands]);

  return (
    <div className="relative w-full aspect-video bg-gray-200 rounded-lg overflow-hidden">
      <video ref={videoRef} className="absolute w-full h-full object-cover transform scaleX(-1)" autoPlay playsInline muted />
      <canvas ref={canvasRef} className="absolute w-full h-full object-cover transform scaleX(-1)" />
      {!isActive && !cameraError && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-800 bg-opacity-75 text-white text-lg">
          Camera not active.
        </div>
      )}
      {cameraError && (
        <div className="absolute inset-0 flex items-center justify-center bg-red-800 bg-opacity-75 text-white text-lg p-4 text-center">
          Error: {cameraError}
        </div>
      )}
    </div>
  );
};

export default HandLandmarks;
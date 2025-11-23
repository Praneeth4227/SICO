"use client";

import React, { useRef, useEffect, useCallback, useState } from "react";
import { Hands, Results } from "@mediapipe/hands";
import { Camera } from "@mediapipe/camera_utils";
import { drawConnectors } from "@mediapipe/drawing_utils";
import { toast } from "sonner"; // Import toast for notifications

interface HandLandmarksProps {
  isActive: boolean;
  onResults?: (results: Results) => void;
}

const HandLandmarks: React.FC<HandLandmarksProps> = ({ isActive, onResults }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handsRef = useRef<Hands | null>(null);
  const cameraRef = useRef<Camera | null>(null);
  const [isCameraInitialized, setIsCameraInitialized] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null); // New state for camera errors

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
      // console.log("Hands detected, drawing connectors!"); // Keep this for debugging if needed
      for (const landmarks of results.multiHandLandmarks) {
        drawConnectors(canvasCtx, landmarks, Hands.HAND_CONNECTIONS, {
          color: "#00FF00",
          lineWidth: 5,
        });
      }
    } else {
      // console.log("No hands detected or landmarks are empty."); // Keep this for debugging if needed
    }
    canvasCtx.restore();

    if (onResults) {
      onResults(results);
    }
  }, [onResults]);

  useEffect(() => {
    if (!handsRef.current) {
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
      console.log("MediaPipe Hands model initialized.");
    }

    if (isActive && videoRef.current && !isCameraInitialized) {
      console.log("Attempting to start camera...");
      setCameraError(null); // Clear previous errors
      
      // Ensure videoRef.current is available before creating Camera instance
      if (!videoRef.current) {
        console.error("Video element not available to start camera.");
        toast.error("Failed to start camera: Video element not ready.");
        setCameraError("Video element not ready.");
        return;
      }

      cameraRef.current = new Camera(videoRef.current, {
        onFrame: async () => {
          if (handsRef.current && videoRef.current) {
            await handsRef.current.send({ image: videoRef.current });
          }
        },
        width: 1280,
        height: 720,
      });
      cameraRef.current.start()
        .then(() => {
          console.log("Camera started successfully.");
          setIsCameraInitialized(true);
          if (canvasRef.current && videoRef.current) {
            canvasRef.current.width = videoRef.current.videoWidth;
            canvasRef.current.height = videoRef.current.videoHeight;
            console.log(`Canvas dimensions set to: ${canvasRef.current.width}x${canvasRef.current.height}`);
          }
        })
        .catch((error) => {
          console.error("Failed to start camera:", error);
          const errorMessage = error instanceof Error ? error.message : String(error);
          toast.error(`Failed to start camera: ${errorMessage}. Please check permissions.`);
          setCameraError(`Failed to start camera: ${errorMessage}. Please check permissions.`);
          setIsCameraInitialized(false);
        });
    } else if (!isActive && cameraRef.current) {
      console.log("Stopping camera...");
      cameraRef.current.stop();
      setIsCameraInitialized(false);
      setCameraError(null); // Clear error when camera is stopped
      cameraRef.current = null;
    }

    return () => {
      if (cameraRef.current) {
        console.log("Cleaning up camera...");
        cameraRef.current.stop();
        cameraRef.current = null;
      }
      if (handsRef.current) {
        console.log("Cleaning up MediaPipe Hands model...");
        handsRef.current.close();
        handsRef.current = null;
      }
    };
  }, [isActive, onHandsResults, isCameraInitialized]);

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
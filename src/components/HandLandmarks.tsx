"use client";

import React, { useRef, useEffect, useCallback, useState } from "react";
import { Hands, Results } from "@mediapipe/hands";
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
  const animationFrameId = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null); // To keep track of the media stream
  const [cameraError, setCameraError] = useState<string | null>(null);

  const onHandsResults = useCallback((results: Results) => {
    console.log("onHandsResults callback triggered."); // New log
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
      console.log("Hands detected, drawing connectors!");
      for (const landmarks of results.multiHandLandmarks) {
        drawConnectors(canvasCtx, landmarks, Hands.HAND_CONNECTIONS, {
          color: "#00FF00",
          lineWidth: 5,
        });
      }
    } else {
      console.log("No hands detected or landmarks are empty.");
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
    console.log("MediaPipe Hands model initialized.");

    return () => {
      if (handsRef.current) {
        handsRef.current.close();
        handsRef.current = null;
        console.log("MediaPipe Hands model closed.");
      }
    };
  }, [onHandsResults]);

  // Function to send frames to MediaPipe
  const sendFramesToHands = useCallback(async () => {
    if (videoRef.current && handsRef.current && videoRef.current.readyState === 4) {
      console.log("Sending frame to MediaPipe Hands."); // New log
      await handsRef.current.send({ image: videoRef.current });
    } else {
      console.log("Skipping frame send: video not ready or hands model not initialized."); // New log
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
          console.log("Video onloadedmetadata event fired."); // New log
          if (videoRef.current && canvasRef.current) {
            canvasRef.current.width = videoRef.current.videoWidth;
            canvasRef.current.height = videoRef.current.videoHeight;
            console.log(`Canvas dimensions set to: ${canvasRef.current.width}x${canvasRef.current.height}`);
          }
          videoRef.current?.play()
            .then(() => {
              console.log("Video element started playing."); // New log for play success
              // Start sending frames to MediaPipe after video starts playing
              if (isActive) {
                animationFrameId.current = requestAnimationFrame(sendFramesToHands);
              }
            })
            .catch((playError) => {
              console.error("Failed to play video element:", playError); // New log for play failure
              toast.error(`Failed to play video: ${playError.message}.`);
              setCameraError(`Failed to play video: ${playError.message}.`);
            });
          console.log("Camera stream loaded and playing (attempted)."); // Original log, now after play attempt
        };
      } catch (error) {
        console.error("Failed to start camera:", error);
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
        console.log("Camera stream stopped.");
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
  }, [isActive, sendFramesToHands]); // sendFramesToHands is a dependency because it's called inside this effect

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
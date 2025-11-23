"use client";

import React, { useRef, useEffect, useCallback, useState } from "react";
import { Hands, Results } from "@mediapipe/hands";
import { drawConnectors } from "@mediapipe/drawing_utils";
import { toast } from "sonner"; // Import toast for notifications

interface HandLandmarksProps {
  mediaSource: 'camera' | 'video' | null; // New prop to specify media source
  videoUrl?: string | null; // New prop for video URL
  onResults?: (results: Results) => void;
}

const HandLandmarks: React.FC<HandLandmarksProps> = ({ mediaSource, videoUrl, onResults }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handsRef = useRef<Hands | null>(null);
  const animationFrameId = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null); // To keep track of the media stream for camera
  const [mediaError, setMediaError] = useState<string | null>(null); // Generalized error state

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
    if (mediaSource !== null) { // Continue sending frames if any media source is active
      animationFrameId.current = requestAnimationFrame(sendFramesToHands);
    }
  }, [mediaSource]);

  // Manage media stream (camera or video)
  useEffect(() => {
    const startMedia = async () => {
      if (!videoRef.current) return;

      setMediaError(null); // Clear previous errors
      
      const setupVideoElement = () => {
        if (videoRef.current && canvasRef.current) {
          canvasRef.current.width = videoRef.current.videoWidth;
          canvasRef.current.height = videoRef.current.videoHeight;
        }
        videoRef.current?.play()
          .then(() => {
            if (mediaSource !== null) {
              animationFrameId.current = requestAnimationFrame(sendFramesToHands);
            }
          })
          .catch((playError) => {
            console.error("Failed to play video element:", playError);
            toast.error(`Failed to play media: ${playError.message}.`);
            setMediaError(`Failed to play media: ${playError.message}.`);
          });
      };

      if (mediaSource === 'camera') {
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
      } else if (mediaSource === 'video' && videoUrl) {
        videoRef.current.srcObject = null; // Clear any previous camera stream
        videoRef.current.src = videoUrl;
        videoRef.current.load();
        videoRef.current.onloadedmetadata = setupVideoElement;
      } else {
        // No active media source, ensure everything is stopped
        stopMedia();
      }
    };

    const stopMedia = () => {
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
        videoRef.current.src = ""; // Clear video source
        videoRef.current.pause();
      }
      setMediaError(null); // Clear error when media is stopped
    };

    if (mediaSource !== null) {
      startMedia();
    } else {
      stopMedia();
    }

    return () => {
      stopMedia(); // Cleanup on unmount
    };
  }, [mediaSource, videoUrl, sendFramesToHands]);

  return (
    <div className="relative w-full aspect-video bg-gray-200 rounded-lg overflow-hidden">
      <video ref={videoRef} className="absolute w-full h-full object-cover transform scaleX(-1)" autoPlay playsInline muted />
      <canvas ref={canvasRef} className="absolute w-full h-full object-cover transform scaleX(-1)" />
      {mediaSource === null && !mediaError && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-800 bg-opacity-75 text-white text-lg">
          No media source active.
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
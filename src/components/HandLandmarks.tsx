"use client";

import React, { useRef, useEffect, useCallback, useState } from "react";
import { Hands, Results } from "@mediapipe/hands";
import { Camera } from "@mediapipe/camera_utils";
import { drawConnectors, drawLandmarks } from "@mediapipe/drawing_utils";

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

  const onHandsResults = useCallback((results: Results) => {
    if (!canvasRef.current || !videoRef.current) return;

    const canvasCtx = canvasRef.current.getContext("2d");
    if (!canvasCtx) return;

    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    canvasCtx.drawImage(results.image, 0, 0, canvasRef.current.width, canvasRef.current.height);

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      console.log("Hands detected, drawing connectors!");
      for (const landmarks of results.multiHandLandmarks) {
        drawConnectors(canvasCtx, landmarks, Hands.HAND_CONNECTIONS, {
          color: "#00FF00",
          lineWidth: 5,
        });
        // Optionally, for debugging, you could temporarily re-add drawLandmarks here
        // drawLandmarks(canvasCtx, landmarks, { color: "#FF0000", lineWidth: 2 });
      }
    } else {
      console.log("No hands detected or landmarks are empty.");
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
    }

    if (isActive && videoRef.current && !isCameraInitialized) {
      cameraRef.current = new Camera(videoRef.current, {
        onFrame: async () => {
          if (handsRef.current) {
            await handsRef.current.send({ image: videoRef.current! });
          }
        },
        width: 1280,
        height: 720,
      });
      cameraRef.current.start();
      setIsCameraInitialized(true);
    } else if (!isActive && cameraRef.current) {
      cameraRef.current.stop();
      setIsCameraInitialized(false);
    }

    return () => {
      if (cameraRef.current) {
        cameraRef.current.stop();
        cameraRef.current = null;
      }
      if (handsRef.current) {
        handsRef.current.close();
        handsRef.current = null;
      }
    };
  }, [isActive, onHandsResults, isCameraInitialized]);

  return (
    <div className="relative w-full aspect-video bg-gray-200 rounded-lg overflow-hidden">
      <video ref={videoRef} className="absolute w-full h-full object-cover transform scaleX(-1)" autoPlay playsInline muted />
      <canvas ref={canvasRef} className="absolute w-full h-full object-cover transform scaleX(-1)" width="1280" height="720" />
      {!isActive && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-800 bg-opacity-75 text-white text-lg">
          Camera not active.
        </div>
      )}
    </div>
  );
};

export default HandLandmarks;
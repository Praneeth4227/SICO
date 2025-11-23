"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sign } from "@/types";
import { Play, Pause, RotateCcw } from "lucide-react";
import HandLandmarks from "./HandLandmarks";
import { Results, NormalizedLandmark } from "@mediapipe/hands"; // Import Results and NormalizedLandmark
import { recognizeSign } from "@/utils/handRecognition"; // Import the recognition utility

interface TranslationScreenProps {
  trainedSigns: Sign[];
  onTrainMore: () => void;
}

const TranslationScreen: React.FC<TranslationScreenProps> = ({
  trainedSigns,
  onTrainMore,
}) => {
  const [isCameraActive, setIsCameraActive] = useState(true);
  const [isDetecting, setIsDetecting] = useState(false);
  const [recognizedSign, setRecognizedSign] = useState<string>("Ready to detect");
  const detectionIntervalRef = useRef<NodeJS.Timeout | null>(null);
  
  // Use a ref to hold the latest hand landmarks without triggering useEffect re-runs
  const latestHandLandmarksRef = useRef<NormalizedLandmark[] | null>(null); // Store NormalizedLandmark[]

  // Update the ref whenever currentHandLandmarks changes
  const handleHandLandmarksResults = useCallback((results: Results) => {
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      latestHandLandmarksRef.current = results.multiHandLandmarks[0]; // Store only the first hand's landmarks
    } else {
      latestHandLandmarksRef.current = null;
    }
  }, []);

  // Effect to manage the detection interval
  useEffect(() => {
    // Clear any existing interval on effect re-run or cleanup
    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
      detectionIntervalRef.current = null;
    }

    if (isDetecting && isCameraActive && trainedSigns.length > 0) {
      setRecognizedSign("Detecting...");
      detectionIntervalRef.current = setInterval(() => {
        // Access the latest landmarks from the ref
        const currentLandmarks = latestHandLandmarksRef.current;
        if (currentLandmarks) {
          // Use the new recognition utility
          const recognized = recognizeSign(currentLandmarks, trainedSigns, 0.2); // 0.2 is a starting threshold, may need tuning
          setRecognizedSign(recognized || "No match found");
        } else {
          setRecognizedSign("No hand detected...");
        }
      }, 500); // Detect more frequently, e.g., every 500ms
    } else {
      // Set appropriate message when detection is not active
      if (!isCameraActive) {
        setRecognizedSign("Camera Paused");
      } else if (trainedSigns.length === 0) {
        setRecognizedSign("No signs trained yet!");
      } else if (!isDetecting) { // Only if detection is explicitly paused by user
        setRecognizedSign("Detection Paused");
      }
    }

    // Cleanup function
    return () => {
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current);
      }
    };
  }, [isDetecting, isCameraActive, trainedSigns]); // Dependencies for this effect are now stable

  // Handle camera active state change
  useEffect(() => {
    if (!isCameraActive) {
      setIsDetecting(false); // If camera is stopped, stop detection
    }
  }, [isCameraActive]);


  const handleToggleDetection = () => {
    if (trainedSigns.length === 0) {
      setRecognizedSign("No signs trained yet!");
      return;
    }
    if (!isCameraActive) {
      setRecognizedSign("Camera Paused");
      return;
    }
    setIsDetecting((prev) => !prev);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8 lg:p-12 flex flex-col items-center">
      <h2 className="text-4xl font-bold text-gray-800 mb-8">Test Your Signs</h2>

      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Real-time Detection */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl">Real-time Detection</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center space-y-4">
            {/* Pass the callback to update the ref */}
            <HandLandmarks isActive={isCameraActive} onResults={handleHandLandmarksResults} />
            <div className="text-3xl font-semibold text-blue-600 mt-4">
              {recognizedSign}
            </div>
            <div className="flex space-x-2">
              <Button onClick={() => setIsCameraActive(true)} disabled={isCameraActive}>
                Start Camera
              </Button>
              <Button onClick={() => setIsCameraActive(false)} disabled={!isCameraActive}>
                Stop Camera
              </Button>
              <Button onClick={handleToggleDetection} disabled={!isCameraActive || trainedSigns.length === 0}>
                {isDetecting ? <Pause className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
                {isDetecting ? "Pause Detection" : "Start Detection"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Trained Signs List */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl">All Trained Signs</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {trainedSigns.length === 0 ? (
              <p className="text-gray-600 text-center">No signs have been trained yet.</p>
            ) : (
              <ul className="space-y-2">
                {trainedSigns.map((sign) => (
                  <li key={sign.id} className="flex justify-between items-center p-2 bg-gray-100 rounded-md">
                    <span className="font-medium">{sign.name}</span>
                    <span className="text-sm text-gray-600">{sign.samples} samples</span>
                  </li>
                ))}
              </ul>
            )}
            <Button onClick={onTrainMore} className="w-full mt-4">
              <RotateCcw className="mr-2 h-4 w-4" /> Train More Signs
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default TranslationScreen;
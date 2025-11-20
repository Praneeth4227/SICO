import React, { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sign } from "@/types";
import { Play, Pause, RotateCcw } from "lucide-react";

interface TranslationScreenProps {
  trainedSigns: Sign[];
  onTrainMore: () => void;
}

const TranslationScreen: React.FC<TranslationScreenProps> = ({
  trainedSigns,
  onTrainMore,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [recognizedSign, setRecognizedSign] = useState<string>("Detecting...");
  const detectionIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        const videoElement = videoRef.current;
        videoElement.srcObject = stream;
        videoElement.onloadedmetadata = () => {
          videoElement.play().catch(err => {
            console.error("Error playing video:", err);
            // Optionally show a toast notification for play error
          });
        };
        streamRef.current = stream;
        setIsCameraActive(true);
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      // Optionally show a toast notification for camera access error
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setIsCameraActive(false);
      if (videoRef.current) {
        videoRef.current.srcObject = null; // Clear srcObject
        videoRef.current.onloadedmetadata = null; // Clean up event listener
      }
    }
  }, []);

  const startDetection = useCallback(() => {
    if (trainedSigns.length === 0) {
      setRecognizedSign("No signs trained yet!");
      return;
    }
    setIsDetecting(true);
    setRecognizedSign("Detecting...");
    detectionIntervalRef.current = setInterval(() => {
      // Placeholder for actual ML detection
      const randomIndex = Math.floor(Math.random() * trainedSigns.length);
      setRecognizedSign(trainedSigns[randomIndex].name);
    }, 2000); // Detect every 2 seconds
  }, [trainedSigns]);

  const stopDetection = useCallback(() => {
    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
      detectionIntervalRef.current = null;
    }
    setIsDetecting(false);
    setRecognizedSign("Detection Paused");
  }, []);

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
      stopDetection();
    };
  }, [startCamera, stopCamera, stopDetection]);

  useEffect(() => {
    if (isCameraActive && trainedSigns.length > 0) {
      startDetection();
    } else if (trainedSigns.length === 0) {
      setRecognizedSign("No signs trained yet!");
      stopDetection();
    }
    return () => stopDetection(); // Cleanup on unmount or dependency change
  }, [isCameraActive, trainedSigns, startDetection, stopDetection]);


  const handleToggleDetection = () => {
    if (isDetecting) {
      stopDetection();
    } else {
      startDetection();
    }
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
            <div className="relative w-full aspect-video bg-gray-200 rounded-lg overflow-hidden">
              <video ref={videoRef} className="w-full h-full object-cover" autoPlay playsInline muted />
              {!isCameraActive && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-800 bg-opacity-75 text-white text-lg">
                  Camera not active.
                </div>
              )}
            </div>
            <div className="text-3xl font-semibold text-blue-600 mt-4">
              {recognizedSign}
            </div>
            <Button onClick={handleToggleDetection} disabled={!isCameraActive || trainedSigns.length === 0}>
              {isDetecting ? <Pause className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
              {isDetecting ? "Pause Detection" : "Resume Detection"}
            </Button>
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
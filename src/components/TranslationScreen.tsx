"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sign } from "@/types";
import { Play, Pause, RotateCcw, Plus, Eraser, X, Webcam } from "lucide-react";
import HandLandmarks from "./HandLandmarks";
import { Results, NormalizedLandmark } from "@mediapipe/hands";
import { recognizeSign } from "@/utils/handRecognition";
import { toast } from "sonner";

interface TranslationScreenProps {
  trainedSigns: Sign[];
  onTrainMore: () => void;
}

const TranslationScreen: React.FC<TranslationScreenProps> = ({
  trainedSigns,
  onTrainMore,
}) => {
  const [isCameraActive, setIsCameraActive] = useState(true); // Simplified to just camera active state
  const [isDetecting, setIsDetecting] = useState(false);
  const [recognizedSign, setRecognizedSign] = useState<string>("Ready to detect");
  const [currentSentence, setCurrentSentence] = useState<string[]>([]);
  const detectionIntervalRef = useRef<NodeJS.Timeout | null>(null);
  
  const latestHandLandmarksRef = useRef<NormalizedLandmark[] | null>(null);

  const handleHandLandmarksResults = useCallback((results: Results) => {
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      latestHandLandmarksRef.current = results.multiHandLandmarks[0];
    } else {
      latestHandLandmarksRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
      detectionIntervalRef.current = null;
    }

    if (isDetecting && isCameraActive && trainedSigns.length > 0) {
      setRecognizedSign("Detecting...");
      detectionIntervalRef.current = setInterval(() => {
        const currentLandmarks = latestHandLandmarksRef.current;
        if (currentLandmarks) {
          const recognized = recognizeSign(currentLandmarks, trainedSigns, 0.2);
          setRecognizedSign(recognized || "No match found");
        } else {
          setRecognizedSign("No hand detected...");
        }
      }, 500);
    } else {
      if (!isCameraActive) {
        setRecognizedSign("Camera inactive");
      } else if (trainedSigns.length === 0) {
        setRecognizedSign("No signs trained yet!");
      } else if (!isDetecting) {
        setRecognizedSign("Detection Paused");
      }
    }

    return () => {
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current);
      }
    };
  }, [isDetecting, isCameraActive, trainedSigns]);

  useEffect(() => {
    // If camera becomes inactive, stop detection
    if (!isCameraActive) {
      setIsDetecting(false);
    }
  }, [isCameraActive]);

  const handleToggleDetection = () => {
    if (trainedSigns.length === 0) {
      toast.error("Please train some signs first!");
      setRecognizedSign("No signs trained yet!");
      return;
    }
    if (!isCameraActive) {
      toast.error("Camera is not active. Please start the webcam.");
      setRecognizedSign("Camera inactive");
      return;
    }
    setIsDetecting((prev) => !prev);
  };

  const handleAddToSentence = () => {
    if (recognizedSign && recognizedSign !== "Ready to detect" && recognizedSign !== "Detecting..." && recognizedSign !== "No match found" && recognizedSign !== "No hand detected..." && recognizedSign !== "Camera inactive" && recognizedSign !== "Detection Paused") {
      setCurrentSentence((prev) => [...prev, recognizedSign]);
      toast.success(`Added "${recognizedSign}" to sentence!`);
    } else {
      toast.info("No valid sign to add to sentence.");
    }
  };

  const handleClearSentence = () => {
    setCurrentSentence([]);
    toast.info("Sentence cleared.");
  };

  const handleRemoveWord = (indexToRemove: number) => {
    const removedWord = currentSentence[indexToRemove];
    setCurrentSentence((prev) => prev.filter((_, index) => index !== indexToRemove));
    toast.info(`Removed "${removedWord}" from sentence.`);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8 lg:p-12 flex flex-col items-center">
      <h2 className="text-4xl font-bold text-gray-800 mb-8">Test Your Signs</h2>

      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Real-time Detection */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl">Webcam Feed</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center space-y-4">
            <HandLandmarks mediaSource={isCameraActive ? 'camera' : null} onResults={handleHandLandmarksResults} />
            <div className="text-3xl font-semibold text-blue-600 mt-4">
              {recognizedSign}
            </div>
            <div className="flex flex-wrap justify-center gap-2 mt-4">
              <Button onClick={() => setIsCameraActive(true)} disabled={isCameraActive}>
                <Webcam className="mr-2 h-4 w-4" /> Start Webcam
              </Button>
              <Button onClick={() => setIsCameraActive(false)} disabled={!isCameraActive}>
                Stop Webcam
              </Button>
              <Button onClick={handleToggleDetection} disabled={!isCameraActive || trainedSigns.length === 0}>
                {isDetecting ? <Pause className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
                {isDetecting ? "Pause Detection" : "Start Detection"}
              </Button>
              <Button
                onClick={handleAddToSentence}
                disabled={!isDetecting || recognizedSign === "No match found" || recognizedSign === "No hand detected..." || recognizedSign === "Detecting..." || recognizedSign === "Camera inactive"}
                className="bg-green-500 hover:bg-green-600 text-white"
              >
                <Plus className="mr-2 h-4 w-4" /> Add to Sentence
              </Button>
              <Button
                onClick={handleClearSentence}
                disabled={currentSentence.length === 0}
                variant="outline"
              >
                <Eraser className="mr-2 h-4 w-4" /> Clear Sentence
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Sentence Builder and Trained Signs List */}
        <div className="flex flex-col gap-8">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-2xl">Current Sentence</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="min-h-[3rem] border p-3 rounded-md bg-gray-100 flex flex-wrap gap-2">
                {currentSentence.length > 0 ? (
                  currentSentence.map((word, index) => (
                    <Badge key={index} variant="secondary" className="flex items-center gap-1 text-lg py-1 px-3">
                      {word}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-5 w-5 p-0 text-muted-foreground hover:text-foreground"
                        onClick={() => handleRemoveWord(index)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </Badge>
                  ))
                ) : (
                  <p className="text-gray-600">Start adding signs to build your sentence!</p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-lg flex-grow">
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
    </div>
  );
};

export default TranslationScreen;
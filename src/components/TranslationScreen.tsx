"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sign } from "@/types";
import { Play, Pause, RotateCcw, Eraser, ArrowLeft, ArrowRight, X } from "lucide-react"; // Added ArrowLeft, ArrowRight, X
import HandLandmarks from "./HandLandmarks";
import { Results, NormalizedLandmark } from "@mediapipe/hands";
import { recognizeSign } from "@/utils/handRecognition";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface TranslationScreenProps {
  trainedSigns: Sign[];
  startSentenceSign: Sign | null;
  stopSentenceSign: Sign | null;
  onTrainMore: () => void;
}

const STABILITY_THRESHOLD = 3; // Number of consecutive detections before updating UI
const WORD_DETECTION_INTERVAL = 500; // Interval for word detection

const TranslationScreen: React.FC<TranslationScreenProps> = ({
  trainedSigns,
  startSentenceSign,
  stopSentenceSign,
  onTrainMore,
}) => {
  const [isCameraActive, setIsCameraActive] = useState(true);
  const [isDetecting, setIsDetecting] = useState(false);
  const [recognizedSign, setRecognizedSign] = useState<string>("Ready to detect");
  const [currentSentence, setCurrentSentence] = useState<string[]>([]);
  const [completedSentence, setCompletedSentence] = useState<string | null>(null); // New state for completed sentence
  const [detectionMode, setDetectionMode] = useState<'word' | 'sentence'>('word');
  const [isSentenceBuilding, setIsSentenceBuilding] = useState(false);

  const detectionIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const latestHandLandmarksRef = useRef<NormalizedLandmark[] | null>(null);

  // Refs for detection stability and latest state
  const lastStableSignRef = useRef<string | null>(null); // The sign that is currently being consistently detected
  const consecutiveDetectionsRef = useRef<number>(0);
  const recognizedSignRef = useRef(recognizedSign); // Ref to hold the latest recognizedSign state

  // Keep the ref updated with the latest state
  useEffect(() => {
    recognizedSignRef.current = recognizedSign;
  }, [recognizedSign]);

  const allTrainedSigns = [
    ...trainedSigns,
    ...(startSentenceSign ? [startSentenceSign] : []),
    ...(stopSentenceSign ? [stopSentenceSign] : []),
  ];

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

    if (isDetecting && isCameraActive && allTrainedSigns.length > 0) {
      // Initial state when detection starts, or if it was paused and restarted
      if (recognizedSignRef.current === "Ready to detect" || recognizedSignRef.current === "Detection Paused") {
        setRecognizedSign("Detecting...");
      }
      
      const intervalTime = detectionMode === 'word' ? WORD_DETECTION_INTERVAL : 1000; // Sentence mode might need a slightly longer interval for distinct gestures

      detectionIntervalRef.current = setInterval(() => {
        const currentLandmarks = latestHandLandmarksRef.current;

        if (!currentLandmarks) {
          lastStableSignRef.current = null;
          consecutiveDetectionsRef.current = 0;
          if (recognizedSignRef.current !== "No hand detected...") {
            setRecognizedSign("No hand detected...");
          }
          return;
        }

        const detectedSignName = recognizeSign(currentLandmarks, allTrainedSigns, 2.5);

        // --- Stability Logic ---
        let stableDetectedSign: string | null = null;
        if (detectedSignName && detectedSignName === lastStableSignRef.current) {
          consecutiveDetectionsRef.current += 1;
        } else {
          lastStableSignRef.current = detectedSignName;
          consecutiveDetectionsRef.current = 1;
        }

        if (consecutiveDetectionsRef.current >= STABILITY_THRESHOLD) {
          stableDetectedSign = lastStableSignRef.current;
        }
        // --- End Stability Logic ---

        if (detectionMode === 'word') {
          const newDisplaySign = stableDetectedSign || "Detecting...";
          if (recognizedSignRef.current !== newDisplaySign) {
            setRecognizedSign(newDisplaySign);
          }
        } else { // detectionMode === 'sentence'
          if (!isSentenceBuilding) {
            if (stableDetectedSign === startSentenceSign?.name) {
              setIsSentenceBuilding(true);
              setCurrentSentence([]);
              setCompletedSentence(null); // Clear any previously completed sentence
              toast.info("Sentence building started!");
              setRecognizedSign("Start Sentence Detected!"); // Update UI immediately
            } else if (stableDetectedSign && stableDetectedSign !== startSentenceSign?.name && stableDetectedSign !== stopSentenceSign?.name) {
              // User performed a regular sign before starting sentence
              toast.error("Please perform the 'Start Sentence' gesture first to begin building a sentence.");
              setRecognizedSign("Waiting for 'Start Sentence'..."); // Keep this state
            } else {
              setRecognizedSign("Waiting for 'Start Sentence'...");
            }
          } else { // isSentenceBuilding is true
            if (stableDetectedSign === stopSentenceSign?.name) {
              setIsSentenceBuilding(false);
              const finalSentence = currentSentence.join(" ");
              setCompletedSentence(finalSentence); // Store the completed sentence
              setCurrentSentence([]); // Clear current sentence
              toast.success(`Sentence completed: "${finalSentence}"`);
              setRecognizedSign("Sentence completed. Ready for new sentence."); // Update UI immediately
            } else if (stableDetectedSign && stableDetectedSign !== startSentenceSign?.name && stableDetectedSign !== stopSentenceSign?.name) {
              const recognizedSignObject = allTrainedSigns.find(s => s.name === stableDetectedSign);
              if (recognizedSignObject && recognizedSignObject.type === 'regular') {
                setCurrentSentence((prev) => {
                  if (prev.length === 0 || prev[prev.length - 1] !== stableDetectedSign) {
                    toast.success(`Added "${stableDetectedSign}" to sentence!`);
                    return [...prev, stableDetectedSign];
                  }
                  return prev;
                });
                setRecognizedSign("Detecting words..."); // Keep this general
              } else {
                setRecognizedSign("Detecting words..."); // Keep detecting if not a regular sign
              }
            } else {
              setRecognizedSign("Detecting words..."); // Default state while building
            }
          }
        }
      }, intervalTime);
    } else {
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current);
        detectionIntervalRef.current = null;
      }
      if (!isCameraActive) {
        setRecognizedSign("Camera Paused");
      } else if (allTrainedSigns.length === 0) {
        setRecognizedSign("No signs trained yet!");
      } else if (!isDetecting) {
        setRecognizedSign("Detection Paused");
      }
      // Reset stability tracking when detection is off
      lastStableSignRef.current = null;
      consecutiveDetectionsRef.current = 0;
      setIsSentenceBuilding(false); // Ensure sentence building is off if detection stops
    }

    return () => {
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current);
      }
    };
  }, [isDetecting, isCameraActive, allTrainedSigns, detectionMode, isSentenceBuilding, startSentenceSign, stopSentenceSign, currentSentence]);

  useEffect(() => {
    if (!isCameraActive) {
      setIsDetecting(false);
      setIsSentenceBuilding(false);
    }
  }, [isCameraActive]);

  const handleToggleDetection = () => {
    if (allTrainedSigns.length === 0) {
      toast.error("Please train some signs first!");
      setRecognizedSign("No signs trained yet!");
      return;
    }
    if (!isCameraActive) {
      toast.error("Camera is paused. Please start the camera first.");
      setRecognizedSign("Camera Paused");
      return;
    }
    setIsDetecting((prev) => !prev);
    if (isDetecting) {
      setIsSentenceBuilding(false);
    }
  };

  const handleClearSentence = () => {
    setCurrentSentence([]);
    setCompletedSentence(null); // Clear completed sentence as well
    toast.info("Sentence cleared.");
  };

  const handleRemoveWord = (indexToRemove: number) => {
    setCurrentSentence((prev) => prev.filter((_, index) => index !== indexToRemove));
    toast.info("Word removed from sentence.");
  };

  const handleMoveWord = (indexToMove: number, direction: -1 | 1) => {
    setCurrentSentence((prev) => {
      const newSentence = [...prev];
      const newIndex = indexToMove + direction;

      if (newIndex >= 0 && newIndex < newSentence.length) {
        const [movedWord] = newSentence.splice(indexToMove, 1);
        newSentence.splice(newIndex, 0, movedWord);
        toast.info("Word moved.");
        return newSentence;
      }
      return prev;
    });
  };

  const canStartSentenceDetection = trainedSigns.length > 0 && startSentenceSign && stopSentenceSign;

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
            <HandLandmarks isActive={isCameraActive} onResults={handleHandLandmarksResults} />
            <div className="text-3xl font-semibold text-blue-600 mt-4">
              {recognizedSign}
            </div>
            <div className="flex flex-wrap justify-center gap-2 mt-4">
              <Button onClick={() => setIsCameraActive(true)} disabled={isCameraActive}>
                Start Camera
              </Button>
              <Button onClick={() => setIsCameraActive(false)} disabled={!isCameraActive}>
                Stop Camera
              </Button>
              <Button onClick={handleToggleDetection} disabled={!isCameraActive || allTrainedSigns.length === 0}>
                {isDetecting ? <Pause className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
                {isDetecting ? "Pause Detection" : "Start Detection"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Sentence Builder and Trained Signs List */}
        <div className="flex flex-col gap-8">
          <Tabs value={detectionMode} onValueChange={(value) => setDetectionMode(value as 'word' | 'sentence')} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="word">Word Detection</TabsTrigger>
              <TabsTrigger value="sentence" disabled={!canStartSentenceDetection}>Sentence Detection</TabsTrigger>
            </TabsList>
            <TabsContent value="word">
              <Card className="shadow-lg">
                <CardHeader>
                  <CardTitle className="text-2xl">Current Word</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xl text-gray-700 min-h-[3rem] border p-3 rounded-md bg-gray-100">
                    {recognizedSign}
                  </p>
                </CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="sentence">
              <Card className="shadow-lg">
                <CardHeader>
                  <CardTitle className="text-2xl">Current Sentence</CardTitle>
                  <p className="text-sm text-gray-500">
                    {isSentenceBuilding
                      ? "Building... Perform 'Stop Sentence' gesture to finish."
                      : completedSentence
                        ? "Sentence completed. Ready for a new one!"
                        : "Paused. Perform 'Start Sentence' gesture to begin."}
                  </p>
                </CardHeader>
                <CardContent>
                  {isSentenceBuilding ? (
                    <div className="flex flex-wrap gap-2 p-2 border rounded-md bg-gray-100 min-h-[3rem]">
                      {currentSentence.length > 0 ? (
                        currentSentence.map((word, index) => (
                          <div key={index} className="flex items-center bg-blue-100 text-blue-800 rounded-full px-3 py-1 text-sm">
                            <span>{word}</span>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 ml-1"
                              onClick={() => handleMoveWord(index, -1)} // Move left
                              disabled={index === 0 || !isDetecting}
                            >
                              <ArrowLeft className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              onClick={() => handleMoveWord(index, 1)} // Move right
                              disabled={index === currentSentence.length - 1 || !isDetecting}
                            >
                              <ArrowRight className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 ml-1 text-red-500 hover:text-red-700"
                              onClick={() => handleRemoveWord(index)}
                              disabled={!isDetecting}
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        ))
                      ) : (
                        <span className="text-gray-500">Start building your sentence!</span>
                      )}
                    </div>
                  ) : completedSentence ? (
                    <div className="space-y-4">
                      <p className="text-xl text-gray-700 min-h-[3rem] border p-3 rounded-md bg-gray-100 font-semibold">
                        "{completedSentence}"
                      </p>
                      <p className="text-gray-600 text-center">
                        Perform the <span className="font-semibold">"Start Sentence"</span> gesture to begin a new sentence.
                      </p>
                    </div>
                  ) : (
                    <span className="text-gray-500">Start building your sentence!</span>
                  )}
                  <Button
                    onClick={handleClearSentence}
                    disabled={currentSentence.length === 0 && !completedSentence} // Disable if both are empty
                    variant="outline"
                    className="mt-4 w-full"
                  >
                    <Eraser className="mr-2 h-4 w-4" /> Clear All
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <Card className="shadow-lg flex-grow">
            <CardHeader>
              <CardTitle className="text-2xl">All Trained Signs</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {allTrainedSigns.length === 0 ? (
                <p className="text-gray-600 text-center">No signs have been trained yet.</p>
              ) : (
                <ul className="space-y-2">
                  {allTrainedSigns.map((sign) => (
                    <li key={sign.id} className="flex justify-between items-center p-2 bg-gray-100 rounded-md">
                      <span className="font-medium">{sign.name} ({sign.type === 'regular' ? 'Regular' : sign.type === 'start_sentence' ? 'Start' : 'Stop'})</span>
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
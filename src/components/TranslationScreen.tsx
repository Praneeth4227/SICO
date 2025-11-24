"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sign } from "@/types";
import { Play, Pause, RotateCcw, Eraser, ArrowLeft, ArrowRight, X } from "lucide-react";
import HandLandmarks from "./HandLandmarks";
import { Results, NormalizedLandmark } from "@mediapipe/hands";
import { recognizeSign } from "@/utils/handRecognition";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate, useLocation } from "react-router-dom"; // Import useLocation

interface TranslationScreenProps {
  trainedSigns: Sign[];
  startSentenceSign: Sign | null;
  stopSentenceSign: Sign | null;
  onTrainMore: () => void;
}

const STABILITY_THRESHOLD = 3; // Number of consecutive detections before updating UI
const WORD_DETECTION_INTERVAL = 200; // Reduced interval for word detection (was 500ms)
const SENTENCE_DETECTION_INTERVAL = 500; // Reduced interval for sentence detection (was 1000ms)

const TranslationScreen: React.FC<TranslationScreenProps> = ({
  trainedSigns,
  startSentenceSign,
  stopSentenceSign,
  onTrainMore,
}) => {
  const navigate = useNavigate();
  const location = useLocation(); // Initialize useLocation

  const [isCameraActive, setIsCameraActive] = useState(true);
  
  // Initialize isDetecting based on navigation state
  const [isDetecting, setIsDetecting] = useState(() => {
    const state = location.state as { startDetectionActive?: boolean } | undefined;
    return state?.startDetectionActive || false;
  });

  const [recognizedSign, setRecognizedSign] = useState<string>("Ready to detect");
  const [currentSentence, setCurrentSentence] = useState<string[]>([]);
  
  // Initialize detectionMode based on navigation state
  const [detectionMode, setDetectionMode] = useState<'word' | 'sentence'>(() => {
    const state = location.state as { startSentenceDetection?: boolean } | undefined;
    return state?.startSentenceDetection ? 'sentence' : 'word';
  });
  
  const [isSentenceBuilding, setIsSentenceBuilding] = useState(false);

  const detectionIntervalRef = useRef<NodeJS.Timeout | null>(null);
  // Now stores an array of hands (NormalizedLandmark[][])
  const latestHandLandmarksRef = useRef<NormalizedLandmark[][] | null>(null);

  // Refs for detection stability and latest state
  const lastStableSignRef = useRef<string | null>(null);
  const consecutiveDetectionsRef = useRef<number>(0);
  const recognizedSignRef = useRef(recognizedSign);

  // Keep the ref updated with the latest state
  useEffect(() => {
    recognizedSignRef.current = recognizedSign;
  }, [recognizedSign]);

  const allTrainedSigns = [
    ...trainedSigns,
    ...(startSentenceSign ? [startSentenceSign] : []),
    ...(stopSentenceSign ? [stopSentenceSign] : []),
  ];

  // Callback now receives multiHandLandmarks directly
  const handleHandLandmarksResults = useCallback((multiHandLandmarks: NormalizedLandmark[][]) => {
    if (multiHandLandmarks && multiHandLandmarks.length > 0) {
      latestHandLandmarksRef.current = multiHandLandmarks;
    } else {
      latestHandLandmarksRef.current = null;
    }
  }, []);

  // Effect to clear navigation state after it's been used
  useEffect(() => {
    const state = location.state as { startSentenceDetection?: boolean; startDetectionActive?: boolean } | undefined;
    if (state?.startSentenceDetection || state?.startDetectionActive) {
      // Clear the state from history to prevent re-applying on back/forward
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, location.pathname, navigate]);


  useEffect(() => {
    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
      detectionIntervalRef.current = null;
    }

    if (isDetecting && isCameraActive && allTrainedSigns.length > 0) {
      if (recognizedSignRef.current === "Ready to detect" || recognizedSignRef.current === "Detection Paused") {
        setRecognizedSign("Detecting...");
      }
      
      const intervalTime = detectionMode === 'word' ? WORD_DETECTION_INTERVAL : SENTENCE_DETECTION_INTERVAL; // Use new constant

      detectionIntervalRef.current = setInterval(() => {
        const currentHandsData = latestHandLandmarksRef.current; // This is NormalizedLandmark[][]

        if (!currentHandsData || currentHandsData.length === 0) { // Check for any hand
          lastStableSignRef.current = null;
          consecutiveDetectionsRef.current = 0;
          if (recognizedSignRef.current !== "No hand detected...") {
            setRecognizedSign("No hand detected...");
          }
          return;
        }

        // Pass the array of hands to recognizeSign
        const detectedSignName = recognizeSign(currentHandsData, allTrainedSigns, 2.5);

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
              toast.info("Sentence building started!");
              setRecognizedSign("Start Sentence Detected!");
            } else if (stableDetectedSign && stableDetectedSign !== startSentenceSign?.name && stableDetectedSign !== stopSentenceSign?.name) {
              toast.error("Please perform the 'Start Sentence' gesture first to begin building a sentence.");
              setRecognizedSign("Waiting for 'Start Sentence'...");
            } else {
              setRecognizedSign("Waiting for 'Start Sentence'...");
            }
          } else { // isSentenceBuilding is true
            if (stableDetectedSign === stopSentenceSign?.name) {
              setIsSentenceBuilding(false);
              const finalSentence = currentSentence.join(" ");
              toast.success(`Sentence completed: "${finalSentence}"`);
              navigate("/completed-sentence", { state: { sentence: finalSentence } });
              setCurrentSentence([]);
              setRecognizedSign("Sentence completed. Ready for new sentence.");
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
                setRecognizedSign("Detecting words...");
              } else {
                setRecognizedSign("Detecting words...");
              }
            } else {
              setRecognizedSign("Detecting words...");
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
      lastStableSignRef.current = null;
      consecutiveDetectionsRef.current = 0;
      setIsSentenceBuilding(false);
    }

    return () => {
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current);
      }
    };
  }, [isDetecting, isCameraActive, allTrainedSigns, detectionMode, isSentenceBuilding, startSentenceSign, stopSentenceSign, currentSentence, navigate]);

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
                    Status: {isSentenceBuilding
                      ? "Building... Perform 'Stop Sentence' gesture to finish."
                      : "Paused. Perform 'Start Sentence' gesture to begin."}
                  </p>
                </CardHeader>
                <CardContent>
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
                  <Button
                    onClick={handleClearSentence}
                    disabled={currentSentence.length === 0}
                    variant="outline"
                    className="mt-4 w-full"
                  >
                    <Eraser className="mr-2 h-4 w-4" /> Clear Sentence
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
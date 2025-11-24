"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Sign } from "@/types";
import { v4 as uuidv4 } from "uuid";
import { Trash2, Camera } from "lucide-react";
import HandLandmarks from "./HandLandmarks";
import { NormalizedLandmark } from "@mediapipe/hands";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch"; // Import Switch component

interface TrainingScreenProps {
  trainedSigns: Sign[];
  setTrainedSigns: React.Dispatch<React.SetStateAction<Sign[]>>;
  startSentenceSign: Sign | null;
  setStartSentenceSign: React.Dispatch<React.SetStateAction<Sign | null>>;
  stopSentenceSign: Sign | null;
  setStopSentenceSign: React.Dispatch<React.SetStateAction<Sign | null>>;
  onNext: () => void;
}

const MAX_SAMPLES_PER_SIGN = 15; // Reduced max number of static pose samples per sign for faster detection

const TrainingScreen: React.FC<TrainingScreenProps> = ({
  trainedSigns,
  setTrainedSigns,
  startSentenceSign,
  setStartSentenceSign,
  stopSentenceSign,
  setStopSentenceSign,
  onNext,
}) => {
  const [newSignName, setNewSignName] = useState<string>("");
  const [isCameraActive, setIsCameraActive] = useState(true);
  const latestHandLandmarksRef = useRef<NormalizedLandmark[][] | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isCapturingSequence, setIsCapturingSequence] = useState<boolean>(false);
  const [isContinuousCapturing, setIsContinuousCapturing] = useState<boolean>(false); // New state for continuous capture
  const [isContinuousModeEnabled, setIsContinuousModeEnabled] = useState(false); // New state for continuous mode toggle
  const [isContinuousLoopActive, setIsContinuousLoopActive] = useState(false); // State to manage the continuous loop after initial countdown
  const captureTargetRef = useRef<{ signId: string; signType: Sign['type'] } | null>(null);

  // Ref to keep track of current sample counts for quick access in continuous loop
  const currentSignSampleCountsRef = useRef<{ [key: string]: number }>({});

  // Update currentSignSampleCountsRef whenever relevant state changes
  useEffect(() => {
    trainedSigns.forEach(sign => {
      currentSignSampleCountsRef.current[sign.id] = sign.samples;
    });
    if (startSentenceSign) {
      currentSignSampleCountsRef.current[startSentenceSign.id] = startSentenceSign.samples;
    }
    if (stopSentenceSign) {
      currentSignSampleCountsRef.current[stopSentenceSign.id] = stopSentenceSign.samples;
    }
  }, [trainedSigns, startSentenceSign, stopSentenceSign]);


  const handleHandLandmarksResults = useCallback((multiHandLandmarks: NormalizedLandmark[][]) => {
    if (multiHandLandmarks && multiHandLandmarks.length > 0) {
      latestHandLandmarksRef.current = multiHandLandmarks;
    } else {
      latestHandLandmarksRef.current = null;
    }
  }, []);

  const handleStopCapture = useCallback(() => {
    setCountdown(null);
    setIsCapturingSequence(false);
    setIsContinuousCapturing(false);
    setIsContinuousLoopActive(false); // Reset this too
    captureTargetRef.current = null;
    toast.info("Capture stopped.");
  }, []);

  // Function to perform a single capture
  const performCapture = useCallback((signId: string, signType: Sign['type']): boolean => {
    if (!latestHandLandmarksRef.current || latestHandLandmarksRef.current.length === 0) {
      toast.error("No hand detected. Please ensure your hand(s) are visible to capture a sample. Stopping capture.");
      handleStopCapture();
      return false;
    }

    const currentHandsData = latestHandLandmarksRef.current;
    let sampleAdded = false;
    const currentSamples = currentSignSampleCountsRef.current[signId] || 0;

    if (currentSamples >= MAX_SAMPLES_PER_SIGN) {
      toast.info(`Max samples reached for this gesture.`);
      return false;
    }

    if (signType === 'regular') {
      setTrainedSigns((prev) => {
        const updatedSigns = prev.map((sign) => {
          if (sign.id === signId) {
            sampleAdded = true;
            currentSignSampleCountsRef.current[sign.id] = sign.samples + 1; // Update ref immediately
            toast.success(`Captured a sample for "${sign.name}"! (${sign.samples + 1}/${MAX_SAMPLES_PER_SIGN})`);
            return {
              ...sign,
              samples: sign.samples + 1,
              landmarkSamples: [...sign.landmarkSamples, currentHandsData],
            };
          }
          return sign;
        });
        return updatedSigns;
      });
    } else if (signType === 'start_sentence') {
      setStartSentenceSign((prev) => {
        sampleAdded = true;
        const newSign = prev ? { ...prev, samples: (prev.samples || 0) + 1, landmarkSamples: [...(prev.landmarkSamples || []), currentHandsData] } :
          { id: uuidv4(), name: "Start Sentence", samples: 1, landmarkSamples: [currentHandsData], type: 'start_sentence' };
        currentSignSampleCountsRef.current[newSign.id] = newSign.samples; // Update ref
        toast.success(`Captured sample for "Start Sentence"! (${newSign.samples}/${MAX_SAMPLES_PER_SIGN})`);
        return newSign;
      });
    } else if (signType === 'stop_sentence') {
      setStopSentenceSign((prev) => {
        sampleAdded = true;
        const newSign = prev ? { ...prev, samples: (prev.samples || 0) + 1, landmarkSamples: [...(prev.landmarkSamples || []), currentHandsData] } :
          { id: uuidv4(), name: "Stop Sentence", samples: 1, landmarkSamples: [currentHandsData], type: 'stop_sentence' };
        currentSignSampleCountsRef.current[newSign.id] = newSign.samples; // Update ref
        toast.success(`Captured sample for "Stop Sentence"! (${newSign.samples}/${MAX_SAMPLES_PER_SIGN})`);
        return newSign;
      });
    }
    return sampleAdded;
  }, [latestHandLandmarksRef, setTrainedSigns, setStartSentenceSign, setStopSentenceSign, handleStopCapture]);

  // Effect for the initial 3-2-1 countdown
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (countdown !== null && countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    } else if (countdown === 0) {
      if (captureTargetRef.current) {
        const { signId, signType } = captureTargetRef.current;
        const sampleAddedSuccessfully = performCapture(signId, signType);

        if (sampleAddedSuccessfully && isContinuousCapturing) {
          setIsContinuousLoopActive(true); // Start the continuous loop
        } else {
          handleStopCapture(); // Stop if not continuous or first capture failed
        }
      } else {
        handleStopCapture(); // No capture target, just reset
      }
      setCountdown(null); // Clear countdown display after initial capture
    }
    return () => clearTimeout(timer);
  }, [countdown, isContinuousCapturing, performCapture, handleStopCapture]);

  // Effect for the continuous capture loop after the initial countdown
  useEffect(() => {
    let continuousTimer: NodeJS.Timeout;
    if (isContinuousLoopActive && isCapturingSequence && captureTargetRef.current) {
      continuousTimer = setTimeout(() => {
        const { signId, signType } = captureTargetRef.current!;
        const currentSamples = currentSignSampleCountsRef.current[signId] || 0;

        if (currentSamples < MAX_SAMPLES_PER_SIGN) {
          const sampleAddedSuccessfully = performCapture(signId, signType);
          if (!sampleAddedSuccessfully) {
            // If capture failed (e.g., no hand), stop the loop
            setIsContinuousLoopActive(false);
            handleStopCapture();
          }
          // If successful, this useEffect will re-run due to state change from performCapture,
          // and schedule the next timeout.
        } else {
          // Max samples reached, stop the loop
          setIsContinuousLoopActive(false);
          handleStopCapture();
        }
      }, 1000); // 1 second pause between continuous captures
    }

    return () => {
      if (continuousTimer) {
        clearTimeout(continuousTimer);
      }
    };
  }, [isContinuousLoopActive, isCapturingSequence, captureTargetRef, performCapture, handleStopCapture, trainedSigns, startSentenceSign, stopSentenceSign]);


  const startCaptureCountdown = (signId: string, signType: Sign['type'] = 'regular') => {
    if (!isCameraActive) {
      toast.error("Camera is not active. Please start the camera first.");
      return;
    }
    setIsCapturingSequence(true);
    setIsContinuousCapturing(isContinuousModeEnabled); // Set continuous flag based on toggle
    captureTargetRef.current = { signId, signType };
    setCountdown(3);
    toast.info("Get ready to pose! Capturing in 3...");
  };

  const handleAddSign = () => {
    if (newSignName.trim() && !trainedSigns.some((s) => s.name === newSignName.trim())) {
      setTrainedSigns((prev) => [
        ...prev,
        { id: uuidv4(), name: newSignName.trim(), samples: 0, landmarkSamples: [], type: 'regular' },
      ]);
      setNewSignName("");
      toast.success(`Sign "${newSignName.trim()}" added!`);
    } else if (newSignName.trim()) {
      toast.error(`Sign "${newSignName.trim()}" already exists.`);
    } else {
      toast.error("Sign name cannot be empty.");
    }
  };

  const handleClearSamples = (signId: string, signType: Sign['type'] = 'regular') => {
    if (signType === 'regular') {
      setTrainedSigns((prev) =>
        prev.map((sign) => (sign.id === signId ? { ...sign, samples: 0, landmarkSamples: [] } : sign))
      );
      toast.info("Samples cleared for regular sign.");
    } else if (signType === 'start_sentence') {
      setStartSentenceSign(null);
      toast.info("Samples cleared for Start Sentence gesture.");
    } else if (signType === 'stop_sentence') {
      setStopSentenceSign(null);
      toast.info("Samples cleared for Stop Sentence gesture.");
    }
  };

  const handleDeleteSign = (signId: string) => {
    setTrainedSigns((prev) => prev.filter((sign) => sign.id !== signId));
    toast.warning("Sign deleted.");
  };

  const allRegularSignsTrained = trainedSigns.every(sign => sign.samples >= MAX_SAMPLES_PER_SIGN);
  const startSentenceSignTrained = startSentenceSign && startSentenceSign.samples >= MAX_SAMPLES_PER_SIGN;
  const stopSentenceSignTrained = stopSentenceSign && stopSentenceSign.samples >= MAX_SAMPLES_PER_SIGN;

  const canProceed = trainedSigns.length > 0 && allRegularSignsTrained && startSentenceSignTrained && stopSentenceSignTrained;

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8 lg:p-12 flex flex-col items-center">
      <h2 className="text-4xl font-bold text-gray-800 mb-8">Train Your Signs</h2>

      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Camera Feed & Capture */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl">Webcam Feed</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center space-y-4">
            <HandLandmarks isActive={isCameraActive} onResults={handleHandLandmarksResults} />
            {countdown !== null && countdown > 0 && (
              <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-70 text-white text-9xl font-bold z-10">
                {countdown}
              </div>
            )}
            <div className="flex space-x-2">
              <Button onClick={() => setIsCameraActive(true)} disabled={isCameraActive || isCapturingSequence}>
                Start Camera
              </Button>
              <Button onClick={() => setIsCameraActive(false)} disabled={!isCameraActive || isCapturingSequence}>
                Stop Camera
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Add Custom Signs */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl">Add Custom Signs</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid w-full items-center gap-1.5">
              <Label htmlFor="sign-name">Gesture Name</Label>
              <Input
                id="sign-name"
                placeholder="e.g., Hello, Goodbye"
                value={newSignName}
                onChange={(e) => setNewSignName(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleAddSign()}
                disabled={isCapturingSequence}
              />
            </div>
            <Button onClick={handleAddSign} className="w-full" disabled={isCapturingSequence}>
              Add Sign
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Capture Settings */}
      <Card className="w-full max-w-4xl mt-8 shadow-lg">
        <CardHeader>
          <CardTitle className="text-2xl">Capture Settings</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-between">
          <Label htmlFor="continuous-capture" className="text-lg">Continuous Capture Mode</Label>
          <Switch
            id="continuous-capture"
            checked={isContinuousModeEnabled}
            onCheckedChange={setIsContinuousModeEnabled}
            disabled={isCapturingSequence}
          />
        </CardContent>
      </Card>

      {/* Manage Regular Gestures */}
      <Card className="w-full max-w-4xl mt-8 shadow-lg">
        <CardHeader>
          <CardTitle className="text-2xl">Manage Regular Gestures</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {trainedSigns.length === 0 ? (
            <p className="text-gray-600 text-center">No regular signs added yet. Add a sign to start training!</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {trainedSigns.map((sign) => (
                <Card key={sign.id} className="p-4 flex flex-col space-y-2">
                  <div className="flex justify-between items-center">
                    <h3 className="font-semibold text-lg">{sign.name}</h3>
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => startCaptureCountdown(sign.id, 'regular')}
                        disabled={sign.samples >= MAX_SAMPLES_PER_SIGN || !isCameraActive || isCapturingSequence}
                        className="flex items-center"
                      >
                        <Camera className="mr-2 h-4 w-4" /> Start Capture ({sign.samples}/{MAX_SAMPLES_PER_SIGN})
                      </Button>
                    </div>
                  </div>
                  <div className="flex justify-end space-x-2 mt-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleClearSamples(sign.id, 'regular')}
                      disabled={isCapturingSequence}
                    >
                      Clear Samples
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDeleteSign(sign.id)}
                      disabled={isCapturingSequence}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Train Sentence Start/Stop Gestures */}
      <Card className="w-full max-w-4xl mt-8 shadow-lg">
        <CardHeader>
          <CardTitle className="text-2xl">Train Sentence Gestures</CardTitle>
          <p className="text-sm text-gray-500">These gestures will control when to start and stop adding words to a sentence.</p>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Start Sentence Gesture */}
          <Card className="p-4 flex flex-col space-y-2">
            <div className="flex justify-between items-center">
              <h3 className="font-semibold text-lg">Start Sentence Gesture</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => startCaptureCountdown(startSentenceSign?.id || '', 'start_sentence')}
                disabled={(startSentenceSign?.samples || 0) >= MAX_SAMPLES_PER_SIGN || !isCameraActive || isCapturingSequence}
                className="flex items-center"
              >
                <Camera className="mr-2 h-4 w-4" /> Start Capture ({startSentenceSign?.samples || 0}/{MAX_SAMPLES_PER_SIGN})
              </Button>
            </div>
            <div className="flex justify-end space-x-2 mt-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleClearSamples(startSentenceSign?.id || '', 'start_sentence')}
                disabled={!startSentenceSign || isCapturingSequence}
              >
                Clear Samples
              </Button>
            </div>
          </Card>

          {/* Stop Sentence Gesture */}
          <Card className="p-4 flex flex-col space-y-2">
            <div className="flex justify-between items-center">
              <h3 className="font-semibold text-lg">Stop Sentence Gesture</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => startCaptureCountdown(stopSentenceSign?.id || '', 'stop_sentence')}
                disabled={(stopSentenceSign?.samples || 0) >= MAX_SAMPLES_PER_SIGN || !isCameraActive || isCapturingSequence}
                className="flex items-center"
              >
                <Camera className="mr-2 h-4 w-4" /> Start Capture ({stopSentenceSign?.samples || 0}/{MAX_SAMPLES_PER_SIGN})
              </Button>
            </div>
            <div className="flex justify-end space-x-2 mt-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleClearSamples(stopSentenceSign?.id || '', 'stop_sentence')}
                disabled={!stopSentenceSign || isCapturingSequence}
              >
                Clear Samples
              </Button>
            </div>
          </Card>
        </CardContent>
      </Card>

      <div className="flex space-x-4 mt-8">
        <Button onClick={onNext} disabled={!canProceed || isCapturingSequence} className="px-8 py-3 text-lg">
          Next: Test Signs
        </Button>
        <Button
          onClick={handleStopCapture}
          disabled={!isCapturingSequence}
          className="px-8 py-3 text-lg bg-red-600 hover:bg-red-700"
        >
          Stop Capture
        </Button>
      </div>
    </div>
  );
};

export default TrainingScreen;
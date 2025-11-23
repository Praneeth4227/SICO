"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Label } from "@/components/ui/label";
import { Sign } from "@/types";
import { v4 as uuidv4 } from "uuid";
import { Trash2, Video, Square } from "lucide-react"; // Changed Camera to Video and added Square for stop
import HandLandmarks from "./HandLandmarks";
import { Results, NormalizedLandmark } from "@mediapipe/hands";
import { toast } from "sonner";

interface TrainingScreenProps {
  trainedSigns: Sign[];
  setTrainedSigns: React.Dispatch<React.SetStateAction<Sign[]>>;
  onNext: () => void;
}

const MAX_RECORDED_SAMPLES = 5; // Max number of recorded video sequences per sign
const RECORDING_DURATION_MS = 3000; // Example: 3 seconds per recording

const TrainingScreen: React.FC<TrainingScreenProps> = ({
  trainedSigns,
  setTrainedSigns,
  onNext,
}) => {
  const [newSignName, setNewSignName] = useState<string>("");
  const [isCameraActive, setIsCameraActive] = useState(true);
  const [currentHandLandmarks, setCurrentHandLandmarks] = useState<Results | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSignId, setRecordingSignId] = useState<string | null>(null);
  const currentRecordingFramesRef = useRef<NormalizedLandmark[][]>([]); // Stores frames for the current recording
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [recordingProgress, setRecordingProgress] = useState(0);

  // Callback to receive continuous hand landmark results from HandLandmarks component
  const handleHandLandmarksResults = useCallback((results: Results) => {
    setCurrentHandLandmarks(results);
    if (isRecording && results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      currentRecordingFramesRef.current.push(results.multiHandLandmarks[0]);
    }
  }, [isRecording]);

  const handleAddSign = () => {
    if (newSignName.trim() && !trainedSigns.some((s) => s.name === newSignName.trim())) {
      setTrainedSigns((prev) => [
        ...prev,
        { id: uuidv4(), name: newSignName.trim(), samples: 0, landmarkSamples: [] },
      ]);
      setNewSignName("");
      toast.success(`Sign "${newSignName.trim()}" added!`);
    } else if (newSignName.trim()) {
      toast.error(`Sign "${newSignName.trim()}" already exists.`);
    } else {
      toast.error("Sign name cannot be empty.");
    }
  };

  const handleStartRecording = (signId: string) => {
    if (!isCameraActive) {
      toast.error("Camera is not active. Please start the camera first.");
      return;
    }
    if (isRecording) {
      toast.info("Already recording a sign. Please stop the current recording first.");
      return;
    }
    if (!currentHandLandmarks || !currentHandLandmarks.multiHandLandmarks || currentHandLandmarks.multiHandLandmarks.length === 0) {
      toast.error("No hand detected. Please ensure your hand is visible to start recording.");
      return;
    }

    setIsRecording(true);
    setRecordingSignId(signId);
    currentRecordingFramesRef.current = []; // Clear previous frames
    setRecordingProgress(0);

    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = (elapsed / RECORDING_DURATION_MS) * 100;
      setRecordingProgress(Math.min(progress, 100));
      if (elapsed >= RECORDING_DURATION_MS) {
        clearInterval(interval);
        handleStopRecording();
      }
    }, 100); // Update progress every 100ms

    recordingTimerRef.current = interval;
    toast.info(`Recording started for "${trainedSigns.find(s => s.id === signId)?.name}"...`);
  };

  const handleStopRecording = () => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    setIsRecording(false);
    setRecordingProgress(0);

    if (recordingSignId && currentRecordingFramesRef.current.length > 0) {
      setTrainedSigns((prev) =>
        prev.map((sign) =>
          sign.id === recordingSignId && sign.samples < MAX_RECORDED_SAMPLES
            ? {
                ...sign,
                samples: sign.samples + 1,
                landmarkSamples: [...sign.landmarkSamples, currentRecordingFramesRef.current],
              }
            : sign
        )
      );
      toast.success(`Recorded ${currentRecordingFramesRef.current.length} frames for "${trainedSigns.find(s => s.id === recordingSignId)?.name}"!`);
    } else if (recordingSignId) {
      toast.warning("No frames captured during recording.");
    }
    currentRecordingFramesRef.current = [];
    setRecordingSignId(null);
  };

  const handleClearSamples = (signId: string) => {
    setTrainedSigns((prev) =>
      prev.map((sign) => (sign.id === signId ? { ...sign, samples: 0, landmarkSamples: [] } : sign))
    );
    toast.info("Samples cleared.");
  };

  const handleDeleteSign = (signId: string) => {
    setTrainedSigns((prev) => prev.filter((sign) => sign.id !== signId));
    toast.warning("Sign deleted.");
  };

  const allSignsTrained = trainedSigns.every(sign => sign.samples >= MAX_RECORDED_SAMPLES);

  // Ensure camera is stopped if component unmounts or recording is stopped
  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
    };
  }, []);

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
            <HandLandmarks mediaSource={isCameraActive ? 'camera' : null} onResults={handleHandLandmarksResults} />
            <div className="flex space-x-2">
              <Button onClick={() => setIsCameraActive(true)} disabled={isCameraActive || isRecording}>
                Start Camera
              </Button>
              <Button onClick={() => setIsCameraActive(false)} disabled={!isCameraActive || isRecording}>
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
                disabled={isRecording}
              />
            </div>
            <Button onClick={handleAddSign} className="w-full" disabled={isRecording}>
              Add Sign
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Manage Gestures */}
      <Card className="w-full max-w-4xl mt-8 shadow-lg">
        <CardHeader>
          <CardTitle className="text-2xl">Manage Gestures</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {trainedSigns.length === 0 ? (
            <p className="text-gray-600 text-center">No signs added yet. Add a sign to start training!</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {trainedSigns.map((sign) => (
                <Card key={sign.id} className="p-4 flex flex-col space-y-2">
                  <div className="flex justify-between items-center">
                    <h3 className="font-semibold text-lg">{sign.name}</h3>
                    <div className="flex items-center space-x-2">
                      {isRecording && recordingSignId === sign.id ? (
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={handleStopRecording}
                          className="flex items-center"
                        >
                          <Square className="mr-2 h-4 w-4" /> Stop Recording
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleStartRecording(sign.id)}
                          disabled={sign.samples >= MAX_RECORDED_SAMPLES || !isCameraActive || isRecording}
                          className="flex items-center"
                        >
                          <Video className="mr-2 h-4 w-4" /> Record ({sign.samples}/{MAX_RECORDED_SAMPLES})
                        </Button>
                      )}
                    </div>
                  </div>
                  {isRecording && recordingSignId === sign.id && (
                    <Progress value={recordingProgress} className="w-full" />
                  )}
                  <div className="flex justify-end space-x-2 mt-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleClearSamples(sign.id)}
                      disabled={isRecording}
                    >
                      Clear Samples
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDeleteSign(sign.id)}
                      disabled={isRecording}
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

      <Button onClick={onNext} disabled={!allSignsTrained || trainedSigns.length === 0 || isRecording} className="mt-8 px-8 py-3 text-lg">
        Next: Test Signs
      </Button>
    </div>
  );
};

export default TrainingScreen;
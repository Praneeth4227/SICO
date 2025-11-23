"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Sign } from "@/types";
import { v4 as uuidv4 } from "uuid";
import { Trash2, Camera, Square } from "lucide-react"; // Changed Video to Camera
import HandLandmarks from "./HandLandmarks";
import { Results, NormalizedLandmark } from "@mediapipe/hands";
import { toast } from "sonner";

interface TrainingScreenProps {
  trainedSigns: Sign[];
  setTrainedSigns: React.Dispatch<React.SetStateAction<Sign[]>>;
  onNext: () => void;
}

const MAX_SAMPLES_PER_SIGN = 30; // Max number of static pose samples per sign

const TrainingScreen: React.FC<TrainingScreenProps> = ({
  trainedSigns,
  setTrainedSigns,
  onNext,
}) => {
  const [newSignName, setNewSignName] = useState<string>("");
  const [isCameraActive, setIsCameraActive] = useState(true);
  const latestHandLandmarksRef = useRef<NormalizedLandmark[] | null>(null); // Stores the latest single frame of landmarks

  // Callback to receive continuous hand landmark results from HandLandmarks component
  const handleHandLandmarksResults = useCallback((results: Results) => {
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      latestHandLandmarksRef.current = results.multiHandLandmarks[0];
    } else {
      latestHandLandmarksRef.current = null;
    }
  }, []);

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

  const handleCaptureSample = (signId: string) => {
    if (!isCameraActive) {
      toast.error("Camera is not active. Please start the camera first.");
      return;
    }
    if (!latestHandLandmarksRef.current) {
      toast.error("No hand detected. Please ensure your hand is visible to capture a sample.");
      return;
    }

    setTrainedSigns((prev) =>
      prev.map((sign) =>
        sign.id === signId && sign.samples < MAX_SAMPLES_PER_SIGN
          ? {
              ...sign,
              samples: sign.samples + 1,
              landmarkSamples: [...sign.landmarkSamples, latestHandLandmarksRef.current!], // Add the current single frame
            }
          : sign
      )
    );
    toast.success(`Captured a sample for "${trainedSigns.find(s => s.id === signId)?.name}"!`);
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

  const allSignsTrained = trainedSigns.every(sign => sign.samples >= MAX_SAMPLES_PER_SIGN);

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
              <Button onClick={() => setIsCameraActive(true)} disabled={isCameraActive}>
                Start Camera
              </Button>
              <Button onClick={() => setIsCameraActive(false)} disabled={!isCameraActive}>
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
              />
            </div>
            <Button onClick={handleAddSign} className="w-full">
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
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCaptureSample(sign.id)}
                        disabled={sign.samples >= MAX_SAMPLES_PER_SIGN || !isCameraActive}
                        className="flex items-center"
                      >
                        <Camera className="mr-2 h-4 w-4" /> Capture Sample ({sign.samples}/{MAX_SAMPLES_PER_SIGN})
                      </Button>
                    </div>
                  </div>
                  <div className="flex justify-end space-x-2 mt-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleClearSamples(sign.id)}
                    >
                      Clear Samples
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDeleteSign(sign.id)}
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

      <Button onClick={onNext} disabled={!allSignsTrained || trainedSigns.length === 0} className="mt-8 px-8 py-3 text-lg">
        Next: Test Signs
      </Button>
    </div>
  );
};

export default TrainingScreen;
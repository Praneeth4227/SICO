import React, { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Label } from "@/components/ui/label";
import { Sign } from "@/types";
import { v4 as uuidv4 } from "uuid";
import { Trash2, Camera, Play, Pause } from "lucide-react";

interface TrainingScreenProps {
  trainedSigns: Sign[];
  setTrainedSigns: React.Dispatch<React.SetStateAction<Sign[]>>;
  onNext: () => void;
}

const MAX_SAMPLES = 30;

const TrainingScreen: React.FC<TrainingScreenProps> = ({
  trainedSigns,
  setTrainedSigns,
  onNext,
}) => {
  const [newSignName, setNewSignName] = useState<string>("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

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

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, [startCamera, stopCamera]);

  const handleAddSign = () => {
    if (newSignName.trim() && !trainedSigns.some((s) => s.name === newSignName.trim())) {
      setTrainedSigns((prev) => [
        ...prev,
        { id: uuidv4(), name: newSignName.trim(), samples: 0 },
      ]);
      setNewSignName("");
    }
  };

  const handleCaptureSample = (signId: string) => {
    setTrainedSigns((prev) =>
      prev.map((sign) =>
        sign.id === signId && sign.samples < MAX_SAMPLES
          ? { ...sign, samples: sign.samples + 1 }
          : sign
      )
    );
    // In a real app, you'd capture an image/data from videoRef here
  };

  const handleClearSamples = (signId: string) => {
    setTrainedSigns((prev) =>
      prev.map((sign) => (sign.id === signId ? { ...sign, samples: 0 } : sign))
    );
  };

  const handleDeleteSign = (signId: string) => {
    setTrainedSigns((prev) => prev.filter((sign) => sign.id !== signId));
  };

  const allSignsTrained = trainedSigns.every(sign => sign.samples >= MAX_SAMPLES);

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
            <div className="relative w-full aspect-video bg-gray-200 rounded-lg overflow-hidden">
              <video ref={videoRef} className="w-full h-full object-cover" autoPlay playsInline muted />
              {!isCameraActive && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-800 bg-opacity-75 text-white text-lg">
                  Camera not active.
                </div>
              )}
            </div>
            <div className="flex space-x-2">
              <Button onClick={startCamera} disabled={isCameraActive}>
                <Play className="mr-2 h-4 w-4" /> Start Camera
              </Button>
              <Button onClick={stopCamera} disabled={!isCameraActive}>
                <Pause className="mr-2 h-4 w-4" /> Stop Camera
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
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleCaptureSample(sign.id)}
                      disabled={sign.samples >= MAX_SAMPLES || !isCameraActive}
                      className="flex items-center"
                    >
                      <Camera className="mr-2 h-4 w-4" /> Capture ({sign.samples}/{MAX_SAMPLES})
                    </Button>
                  </div>
                  <Progress value={(sign.samples / MAX_SAMPLES) * 100} className="w-full" />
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
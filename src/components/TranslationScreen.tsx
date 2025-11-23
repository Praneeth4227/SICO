"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sign } from "@/types";
import { Play, Pause, RotateCcw, Plus, Eraser, X, Video, Webcam } from "lucide-react"; // Added Video and Webcam icons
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
  const [mediaSource, setMediaSource] = useState<'camera' | 'video' | null>('camera'); // Default to camera
  const [selectedVideoUrl, setSelectedVideoUrl] = useState<string | null>(null);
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

    if (isDetecting && mediaSource !== null && trainedSigns.length > 0) {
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
      if (mediaSource === null) {
        setRecognizedSign("No media active");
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
  }, [isDetecting, mediaSource, trainedSigns]);

  useEffect(() => {
    // If media source changes or becomes null, stop detection
    if (mediaSource === null) {
      setIsDetecting(false);
    }
  }, [mediaSource]);

  const handleToggleDetection = () => {
    if (trainedSigns.length === 0) {
      toast.error("Please train some signs first!");
      setRecognizedSign("No signs trained yet!");
      return;
    }
    if (mediaSource === null) {
      toast.error("No media source active. Please start camera or upload a video.");
      setRecognizedSign("No media active");
      return;
    }
    setIsDetecting((prev) => !prev);
  };

  const handleAddToSentence = () => {
    if (recognizedSign && recognizedSign !== "Ready to detect" && recognizedSign !== "Detecting..." && recognizedSign !== "No match found" && recognizedSign !== "No hand detected..." && recognizedSign !== "No media active" && recognizedSign !== "Detection Paused") {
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

  const handleVideoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setSelectedVideoUrl(url);
      setMediaSource('video');
      setIsDetecting(false); // Pause detection when new video is loaded
      toast.success("Video uploaded. Click 'Start Detection' to begin.");
    } else {
      setSelectedVideoUrl(null);
      setMediaSource(null);
      toast.error("No video file selected.");
    }
  };

  const handleSwitchToCamera = () => {
    setSelectedVideoUrl(null);
    setMediaSource('camera');
    setIsDetecting(false); // Pause detection when switching
    toast.info("Switched to webcam mode.");
  };

  const handleStopMedia = () => {
    setMediaSource(null);
    setIsDetecting(false);
    setSelectedVideoUrl(null); // Clear video URL if stopping
    toast.info("Media stopped.");
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8 lg:p-12 flex flex-col items-center">
      <h2 className="text-4xl font-bold text-gray-800 mb-8">Test Your Signs</h2>

      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Real-time Detection */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl">Media Feed</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center space-y-4">
            <HandLandmarks mediaSource={mediaSource} videoUrl={selectedVideoUrl} onResults={handleHandLandmarksResults} />
            <div className="text-3xl font-semibold text-blue-600 mt-4">
              {recognizedSign}
            </div>
            <div className="flex flex-wrap justify-center gap-2 mt-4">
              <Button onClick={handleSwitchToCamera} disabled={mediaSource === 'camera'}>
                <Webcam className="mr-2 h-4 w-4" /> Use Webcam
              </Button>
              <label htmlFor="video-upload" className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-secondary text-secondary-foreground hover:bg-secondary/80 h-10 px-4 py-2 cursor-pointer">
                <Video className="mr-2 h-4 w-4" /> Upload Video
                <input
                  id="video-upload"
                  type="file"
                  accept="video/*"
                  onChange={handleVideoUpload}
                  className="hidden"
                />
              </label>
              <Button onClick={handleStopMedia} disabled={mediaSource === null}>
                Stop Media
              </Button>
              <Button onClick={handleToggleDetection} disabled={mediaSource === null || trainedSigns.length === 0}>
                {isDetecting ? <Pause className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
                {isDetecting ? "Pause Detection" : "Start Detection"}
              </Button>
              <Button
                onClick={handleAddToSentence}
                disabled={!isDetecting || recognizedSign === "No match found" || recognizedSign === "No hand detected..." || recognizedSign === "Detecting..." || recognizedSign === "No media active"}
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
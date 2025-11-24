"use client";

import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { RotateCcw } from "lucide-react";

const CompletedSentenceDisplay: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const completedSentence = location.state?.sentence || "No sentence completed yet.";

  const handleStartNewSentence = () => {
    // Navigate back to the TranslationScreen and pass state to open in sentence detection mode
    // and also to keep detection active
    navigate("/test", { state: { startSentenceDetection: true, startDetectionActive: true } });
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-green-400 to-blue-500 text-white p-4 text-center">
      <div className="max-w-3xl bg-white text-gray-800 p-8 rounded-lg shadow-xl">
        <h1 className="text-4xl md:text-5xl font-extrabold mb-6">Sentence Completed!</h1>
        <p className="text-2xl md:text-3xl font-semibold mb-8 italic">
          "{completedSentence}"
        </p>
        <Button
          onClick={handleStartNewSentence}
          className="bg-blue-600 text-white hover:bg-blue-700 text-lg px-8 py-4 rounded-full shadow-lg transition-all duration-300 ease-in-out transform hover:scale-105 flex items-center justify-center mx-auto"
        >
          <RotateCcw className="mr-2 h-5 w-5" /> Start New Sentence
        </Button>
      </div>
    </div>
  );
};

export default CompletedSentenceDisplay;
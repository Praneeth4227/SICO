"use client";

import React from 'react';
import { Button } from "@/components/ui/button";

interface WelcomeScreenProps {
  onGetStarted: () => void;
}

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onGetStarted }) => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-blue-500 to-purple-600 text-white p-4">
      <div className="text-center max-w-2xl">
        {/* Placeholder for your logo/image */}
        <img 
          src="/sico-logo.svg" // You'll need to add your image file to the public/ folder
          alt="SI-CO Logo" 
          className="mx-auto mb-8 h-32 w-32 md:h-48 md:w-48 object-contain" // Adjust size and styling as needed
        />
        <h1 className="text-7xl md:text-8xl lg:text-9xl font-extrabold mb-2 leading-tight">
          SI-CO
        </h1>
        <p className="text-lg md:text-xl lg:text-2xl mb-6 opacity-90">
          The Sign Converter
        </p>
        <p className="text-xl md:text-2xl mb-8 opacity-90">
          Train custom hand gesture recognition models and test real-time sign language detection through your webcam.
        </p>
        <Button
          onClick={onGetStarted}
          className="bg-white text-blue-600 hover:bg-gray-100 hover:text-blue-700 text-lg px-8 py-4 rounded-full shadow-lg transition-all duration-300 ease-in-out transform hover:scale-105"
        >
          Get Started
        </Button>
        <p className="mt-12 text-sm opacity-70">
          Made by Praneeth Pranavi Siddarth
        </p>
      </div>
    </div>
  );
};

export default WelcomeScreen;
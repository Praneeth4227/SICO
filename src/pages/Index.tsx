import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import WelcomeScreen from "@/components/WelcomeScreen";
import TrainingScreen from "@/components/TrainingScreen";
import TranslationScreen from "@/components/TranslationScreen";
import { MadeWithDyad } from "@/components/made-with-dyad";
import { Sign } from "@/types";

const Index = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [currentScreen, setCurrentScreen] = useState<"welcome" | "training" | "testing">(
    "welcome"
  );
  const [trainedSigns, setTrainedSigns] = useState<Sign[]>(() => {
    if (typeof window !== "undefined") {
      const savedSigns = localStorage.getItem("trainedSigns");
      return savedSigns ? JSON.parse(savedSigns) : [];
    }
    return [];
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("trainedSigns", JSON.stringify(trainedSigns));
    }
  }, [trainedSigns]);

  const handleGetStarted = () => {
    setCurrentScreen("training");
    navigate("/train");
  };

  const handleNextToTest = () => {
    setCurrentScreen("testing");
    navigate("/test");
  };

  const handleTrainMore = () => {
    setCurrentScreen("training");
    navigate("/train");
  };

  useEffect(() => {
    const path = location.pathname;
    if (path === "/train") {
      setCurrentScreen("training");
    } else if (path === "/test") {
      setCurrentScreen("testing");
    } else {
      setCurrentScreen("welcome");
    }
  }, [location.pathname]);

  return (
    <div className="relative min-h-screen flex flex-col">
      <div className="flex-grow">
        {currentScreen === "welcome" && (
          <WelcomeScreen onGetStarted={handleGetStarted} />
        )}
        {currentScreen === "training" && (
          <TrainingScreen
            trainedSigns={trainedSigns}
            setTrainedSigns={setTrainedSigns}
            onNext={handleNextToTest}
          />
        )}
        {currentScreen === "testing" && (
          <TranslationScreen
            trainedSigns={trainedSigns}
            onTrainMore={handleTrainMore}
          />
        )}
      </div>
      <MadeWithDyad />
    </div>
  );
};

export default Index;
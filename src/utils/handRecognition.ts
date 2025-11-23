import { NormalizedLandmark } from "@mediapipe/hands";
import { Sign } from "@/types";

// Function to normalize landmarks relative to the wrist (landmark 0)
const normalizeLandmarks = (landmarks: NormalizedLandmark[]): NormalizedLandmark[] => {
  if (!landmarks || landmarks.length === 0) return [];

  const wrist = landmarks[0];
  if (!wrist) return [];

  return landmarks.map((landmark) => ({
    x: landmark.x - wrist.x,
    y: landmark.y - wrist.y,
    z: landmark.z - wrist.z,
  }));
};

// Function to calculate Euclidean distance between two sets of normalized landmarks
const calculateLandmarkDistance = (
  landmarks1: NormalizedLandmark[],
  landmarks2: NormalizedLandmark[]
): number => {
  if (landmarks1.length !== landmarks2.length || landmarks1.length === 0) {
    return Infinity;
  }

  let sumOfSquaredDifferences = 0;
  for (let i = 0; i < landmarks1.length; i++) {
    const p1 = landmarks1[i];
    const p2 = landmarks2[i];
    sumOfSquaredDifferences +=
      Math.pow(p1.x - p2.x, 2) +
      Math.pow(p1.y - p2.y, 2) +
      Math.pow(p1.z - p2.z, 2);
  }
  return Math.sqrt(sumOfSquaredDifferences);
};

// Function to recognize a sign by comparing current landmarks to trained samples
export const recognizeSign = (
  currentHandLandmarks: NormalizedLandmark[],
  trainedSigns: Sign[],
  threshold: number = 0.2 // A threshold to determine if a match is good enough, needs tuning
): string | null => {
  if (!currentHandLandmarks || currentHandLandmarks.length === 0 || trainedSigns.length === 0) {
    return null;
  }

  const normalizedCurrentLandmarks = normalizeLandmarks(currentHandLandmarks);

  let bestMatch: string | null = null;
  let minDistance = Infinity;

  for (const trainedSign of trainedSigns) {
    if (trainedSign.landmarkSamples.length === 0) continue;

    // For each trained sign, iterate through all its recorded video samples
    for (const recordedSequence of trainedSign.landmarkSamples) {
      // For each recorded sequence, compare the current live frame against every frame in the sequence
      for (const sampleFrame of recordedSequence) {
        const normalizedSampleFrame = normalizeLandmarks(sampleFrame);
        const distance = calculateLandmarkDistance(
          normalizedCurrentLandmarks,
          normalizedSampleFrame
        );

        if (distance < minDistance) {
          minDistance = distance;
          bestMatch = trainedSign.name;
        }
      }
    }
  }

  // Only return a match if it's below the threshold
  if (minDistance < threshold) {
    return bestMatch;
  }

  return null; // No sign recognized within the threshold
};
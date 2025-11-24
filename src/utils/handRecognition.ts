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
  threshold: number = 2.5 // A threshold to determine if a match is good enough
): string | null => {
  if (!currentHandLandmarks || currentHandLandmarks.length === 0 || trainedSigns.length === 0) {
    return null;
  }

  const normalizedCurrentLandmarks = normalizeLandmarks(currentHandLandmarks);

  let bestMatch: string | null = null;
  let minOverallDistance = Infinity;

  for (const trainedSign of trainedSigns) {
    if (trainedSign.landmarkSamples.length === 0) continue;

    let minDistanceForThisSign = Infinity; // Track minimum distance for the current sign
    for (const sampleLandmarks of trainedSign.landmarkSamples) {
      const normalizedSampleLandmarks = normalizeLandmarks(sampleLandmarks);
      const distance = calculateLandmarkDistance(
        normalizedCurrentLandmarks,
        normalizedSampleLandmarks
      );
      if (distance < minDistanceForThisSign) {
        minDistanceForThisSign = distance;
      }
    }

    // Now compare the best distance for this sign with the overall best
    if (minDistanceForThisSign < minOverallDistance) {
      minOverallDistance = minDistanceForThisSign;
      bestMatch = trainedSign.name;
    }
  }

  // Only return a match if it's below the threshold
  if (minOverallDistance < threshold) {
    return bestMatch;
  }

  return null; // No sign recognized within the threshold
};
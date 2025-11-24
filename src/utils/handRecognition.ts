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
  currentHandsLandmarks: NormalizedLandmark[][], // Now an array of hands
  trainedSigns: Sign[],
  threshold: number = 2.5 // A threshold to determine if a match is good enough
): string | null => {
  if (!currentHandsLandmarks || currentHandsLandmarks.length === 0 || trainedSigns.length === 0) {
    return null;
  }

  // Normalize all current hands
  const normalizedCurrentHands = currentHandsLandmarks.map(hand => normalizeLandmarks(hand));

  let bestMatch: string | null = null;
  let minOverallDistance = Infinity;

  for (const trainedSign of trainedSigns) {
    if (trainedSign.landmarkSamples.length === 0) continue;

    let minDistanceForThisSign = Infinity; // Track minimum distance for the current sign

    for (const sampleHands of trainedSign.landmarkSamples) { // sampleHands is NormalizedLandmark[][]
      // Check if the number of detected hands matches the number of hands in the sample
      if (normalizedCurrentHands.length !== sampleHands.length) {
        continue; // Skip this sample if hand count doesn't match
      }

      let currentSampleDistance = 0;
      let validComparison = true;

      // Compare each hand in the current detection with each hand in the sample
      // Assuming order matters (e.g., first detected hand corresponds to first trained hand)
      for (let i = 0; i < normalizedCurrentHands.length; i++) {
        const normalizedCurrentHand = normalizedCurrentHands[i];
        const sampleHand = sampleHands[i];

        if (!normalizedCurrentHand || !sampleHand || normalizedCurrentHand.length === 0 || sampleHand.length === 0) {
          validComparison = false;
          break;
        }

        const normalizedSampleHand = normalizeLandmarks(sampleHand);
        currentSampleDistance += calculateLandmarkDistance(
          normalizedCurrentHand,
          normalizedSampleHand
        );
      }

      if (validComparison && currentSampleDistance < minDistanceForThisSign) {
        minDistanceForThisSign = currentSampleDistance;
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
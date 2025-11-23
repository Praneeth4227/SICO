import { NormalizedLandmark } from "@mediapipe/hands";

export interface Sign {
  id: string;
  name: string;
  samples: number;
  landmarkSamples: NormalizedLandmark[][]; // Array of samples, each sample is an array of 21 NormalizedLandmark points for one hand
  type: 'regular' | 'start_sentence' | 'stop_sentence'; // New property to categorize signs
}
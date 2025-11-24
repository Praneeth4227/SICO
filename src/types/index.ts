import { NormalizedLandmark } from "@mediapipe/hands";

export interface Sign {
  id: string;
  name: string;
  samples: number;
  // landmarkSamples is now an array of samples, where each sample is an array of hands,
  // and each hand is an array of 21 NormalizedLandmark points.
  landmarkSamples: NormalizedLandmark[][][]; 
  type: 'regular' | 'start_sentence' | 'stop_sentence';
}
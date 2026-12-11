import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';

export const BASE = 30; // authoring fps, every frame constant in the project is in these units
export const TimeCtx = React.createContext(0); // absolute episode time (s) of the current shot

export const useV = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return f / (fps / BASE);
};
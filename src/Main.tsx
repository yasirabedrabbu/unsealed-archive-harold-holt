import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig} from 'remotion';
import {Fonts} from './fonts';
import {BgMesh, Grade, GrainVignette, Legibility} from './layers';
import {Shots} from './shots';
import {Captions} from './captions';
import {Overlays, Bug} from './overlays';
import timeline from './timeline.json';

export const Main: React.FC = () => {
  const {fps, durationInFrames} = useVideoConfig();
  const BUG_AT = 39; // seconds into the episode where the corner logo appears
  const bugFrom = Math.round(BUG_AT * fps);
  const wanted = Math.round((timeline.voiceEnd + 0.4 - BUG_AT) * fps);
  const bugDur = Math.min(wanted, durationInFrames - bugFrom);
  const showBug = wanted > 0 && bugDur > 0;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Fonts />
      <Audio src={staticFile('audio/master.wav')} />
      <BgMesh />
      <Shots />
      <Legibility />
      <Overlays />
      <Captions />
      {showBug ? (
        <Sequence from={bugFrom} durationInFrames={bugDur}>
          <Bug />
        </Sequence>
      ) : null}
      <Grade />
      <GrainVignette />
    </AbsoluteFill>
  );
};
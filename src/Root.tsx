import React from 'react';
import {Composition} from 'remotion';
import {Main} from './Main';
import {theme} from './theme';
import timeline from './timeline.json';

export const Root: React.FC = () => (
  <Composition
    id="Main"
    component={Main}
    durationInFrames={Math.ceil(timeline.duration * timeline.fps)}
    fps={timeline.fps}
    width={theme.w}
    height={theme.h}
  />
);
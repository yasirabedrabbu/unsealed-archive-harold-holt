import React from 'react';
import {Composition} from 'remotion';
import {Main} from './Main';
import {Reel, REELS, TAIL} from './Reel';
import type {ReelProps} from './Reel';
import {theme} from './theme';
import timeline from './timeline.json';

export const Root: React.FC = () => (
  <>
    <Composition
      id="Main"
      component={Main}
      durationInFrames={Math.ceil(timeline.duration * timeline.fps)}
      fps={timeline.fps}
      width={theme.w}
      height={theme.h}
    />
    {REELS.map(({id, ...p}) => (
      <Composition<any, ReelProps>
        key={id}
        id={id}
        component={Reel}
        durationInFrames={Math.round((p.end - p.start + TAIL) * timeline.fps)}
        fps={timeline.fps}
        width={1080}
        height={1920}
        defaultProps={p}
      />
    ))}
  </>
);
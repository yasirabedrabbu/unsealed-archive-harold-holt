import React from 'react';
import {Composition} from 'remotion';
import {Main} from './Main';
import {Reel, REELS, TAIL} from './Reel';
import type {ReelProps} from './Reel';
import {theme} from './theme';
import timeline from './timeline.json';

const SHORT_FPS = 60;
const MAIN_FPS = 60;

export const Root: React.FC = () => (
  <>
    <Composition
      id="Main"
      component={Main}
        durationInFrames={Math.ceil(timeline.duration * MAIN_FPS)}
        fps={MAIN_FPS}
      width={theme.w}
      height={theme.h}
    />
    {REELS.map(({id, ...p}) => (
      <Composition<any, ReelProps>
        key={id}
        id={id}
        component={Reel}
        durationInFrames={Math.round((p.end - p.start + TAIL) * SHORT_FPS)}
        fps={SHORT_FPS}
        width={1080}
        height={1920}
        defaultProps={p}
      />
    ))}
  </>
);

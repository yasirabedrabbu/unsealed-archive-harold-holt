import React, {useState} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';

const FACES: [string, string, string][] = [
  ['Bebas Neue', 'fonts/bebas-neue-latin-400-normal.woff2', '400'],
  ['Inter', 'fonts/inter-latin-800-normal.woff2', '800'],
  ['Inter', 'fonts/inter-latin-400-normal.woff2', '400'],
  ['Special Elite', 'fonts/special-elite-latin-400-normal.woff2', '400'],
];

export const Fonts: React.FC = () => {
  useState(() => {
    const h = delayRender('fonts');
    Promise.all(
      FACES.map(([name, path, weight]) =>
        new FontFace(name, `url(${staticFile(path)})`, {weight}).load().then((ff) => {
          (document as any).fonts.add(ff);
        })
      )
    )
      .catch(() => {})
      .finally(() => continueRender(h));
    return 0;
  });
  return null;
};
import fs from 'node:fs';

const source = fs.readFileSync(new URL('../src/Reel.tsx', import.meta.url), 'utf8');
if (!source.includes('startFrom={sF}') || !source.includes('endAt={sF + voiceLen}')) {
  throw new Error('Reel audio must explicitly trim the master track to the selected reel window');
}
console.log('reel audio checks passed');

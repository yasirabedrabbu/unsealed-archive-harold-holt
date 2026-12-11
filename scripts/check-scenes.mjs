import fs from 'node:fs';

const source = fs.readFileSync(new URL('../src/scenes2d.tsx', import.meta.url), 'utf8');

for (const id of Array.from({length: 30}, (_, i) => i + 1)) {
  if (!source.includes(`case ${id}:`)) {
    throw new Error(`Scene ${id} is not mapped`);
  }
}

for (const symbol of ['GroundShadow', 'Chair', 'NewspaperScene', 'SubscribeFollow']) {
  if (!source.includes(`const ${symbol}`)) {
    throw new Error(`${symbol} primitive is missing`);
  }
}

console.log('scene coverage checks passed');

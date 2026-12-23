const test = require('node:test');
const assert = require('node:assert/strict');
const { AIVideoGenerator } = require('../utils/ai-video-generator');

function makeGenerator(clips) {
  const generator = new AIVideoGenerator({}, {
    requireFullMotionVideo: true,
    mediaGeneration: {
      generateClips: async () => ({
        clips,
        requestedProvider: 'fixture-provider',
        actualProvider: 'fixture-provider',
        model: 'fixture-model',
        settings: { mode: 'hybrid' }
      })
    },
    stockBRoll: { isAvailable: () => false }
  });
  generator.generateHybridVideo = async (_clips, _images, _audio, outputPath) => outputPath;
  generator.generateSlideshowVideo = async () => {
    throw new Error('Slideshow fallback must never run in strict MAX mode');
  };
  generator.simulateVideoGeneration = async () => {
    throw new Error('Simulation fallback must never run in strict MAX mode');
  };
  return generator;
}

test('MAX strict full-motion mode blocks slideshow when no generated clips exist', async () => {
  const generator = makeGenerator([]);
  await assert.rejects(
    generator.generateVideo({ title: 'Test', hook: { text: 'Opening' } }, [], null, '/tmp/max-empty.mp4', {
      productionId: 'max-empty',
      estimatedDuration: '0:10'
    }),
    /no generated video clips are available/i
  );
  assert.equal(generator.lastVideoResult.mode, 'blocked');
});

test('MAX strict full-motion mode blocks a partial generated-video timeline', async () => {
  const generator = makeGenerator([{ index: 0, duration: 4, path: '/tmp/clip.mp4', provider: 'fixture-provider' }]);
  await assert.rejects(
    generator.generateVideo({ title: 'Test', hook: { text: 'Opening' } }, [], null, '/tmp/max-partial.mp4', {
      productionId: 'max-partial',
      estimatedDuration: '0:10'
    }),
    /cover only 4\.0s/i
  );
  assert.equal(generator.lastVideoResult.mode, 'blocked');
});


test('MAX strict full-motion mode rejects even a short uncovered tail', async () => {
  const generator = makeGenerator([{ index: 0, duration: 9.9, path: '/tmp/clip.mp4', provider: 'fixture-provider' }]);
  await assert.rejects(
    generator.generateVideo({ title: 'Test', hook: { text: 'Opening' } }, [], null, '/tmp/max-short-tail.mp4', {
      productionId: 'max-short-tail',
      estimatedDuration: '0:10'
    }),
    /cover only 9\.9s/i
  );
  assert.equal(generator.lastVideoResult.mode, 'blocked');
});

test('MAX strict full-motion mode accepts a complete generated-video timeline', async () => {
  const generator = makeGenerator([{ index: 0, duration: 10, path: '/tmp/clip.mp4', provider: 'fixture-provider', model: 'fixture-model' }]);
  const output = await generator.generateVideo(
    { title: 'Test', hook: { text: 'Opening' } },
    [],
    null,
    '/tmp/max-complete.mp4',
    { productionId: 'max-complete', estimatedDuration: '0:10' }
  );
  assert.equal(output, '/tmp/max-complete.mp4');
  assert.equal(generator.lastVideoResult.mode, 'hybrid');
  assert.equal(generator.lastVideoResult.generatedSeconds, 10);
});

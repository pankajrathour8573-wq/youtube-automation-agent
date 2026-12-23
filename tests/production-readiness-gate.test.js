'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { ProductionReadinessService } = require('../utils/production-readiness-service');

const NOW = new Date('2026-12-23T15:00:00.000Z');

function serviceWith(latest) {
  return new ProductionReadinessService(
    { getLatestReadinessRun: async () => latest },
    {},
    { now: () => new Date(NOW) }
  );
}

test('autonomous production is blocked until readiness has been verified', async () => {
  const service = serviceWith(null);
  await assert.rejects(
    service.assertReady('Autonomous production'),
    error => error.status === 409 && /run a production readiness check/i.test(error.message)
  );
});

test('autonomous production is blocked when the readiness result is stale', async () => {
  const service = serviceWith({
    status: 'passed',
    completed_at: '2026-12-21T14:59:59.000Z',
    checks: []
  });
  await assert.rejects(
    service.assertReady('Autonomous production'),
    error => error.status === 409 && /older than 24 hours/i.test(error.message)
  );
});

test('autonomous production is blocked by failed blocking checks even if summary status is inconsistent', async () => {
  const service = serviceWith({
    status: 'warning',
    completed_at: NOW.toISOString(),
    checks: [{ id: 'voice_narration', blocking: true, status: 'failed' }]
  });
  await assert.rejects(
    service.assertReady('Autonomous production'),
    error => error.status === 409 && /voice_narration/i.test(error.message)
  );
});

test('fresh readiness with all blocking checks passed permits autonomous production', async () => {
  const service = serviceWith({
    status: 'warning',
    completed_at: NOW.toISOString(),
    checks: [
      { id: 'text_provider', blocking: true, status: 'passed' },
      { id: 'image_provider', blocking: false, status: 'skipped' }
    ]
  });
  const result = await service.assertReady('Autonomous production');
  assert.equal(result.status, 'warning');
  assert.equal(result.stale, false);
});

test('autonomous production is blocked when readiness timestamp is invalid', async () => {
  const service = serviceWith({
    status: 'passed',
    completed_at: 'not-a-date',
    checks: []
  });
  await assert.rejects(
    service.assertReady('Autonomous production'),
    error => error.status === 409 && /older than 24 hours/i.test(error.message)
  );
});

test('failed readiness summary remains blocking even when check details are missing', async () => {
  const service = serviceWith({
    status: 'failed',
    completed_at: NOW.toISOString(),
    checks: []
  });
  await assert.rejects(
    service.assertReady('Autonomous production'),
    error => error.status === 409 && /failed readiness checks/i.test(error.message)
  );
});

test('MAX strict mode rejects slideshow as a substitute for generated video', async () => {
  const previous = process.env.MAX_REQUIRE_FULL_MOTION_VIDEO;
  process.env.MAX_REQUIRE_FULL_MOTION_VIDEO = 'true';
  try {
    const service = new ProductionReadinessService(
      { getAllSettings: async () => ({ video_provider: 'slideshow' }) },
      { credentials: {} },
      { now: () => new Date(NOW) }
    );
    await assert.rejects(
      service.probeVideoProvider('/tmp'),
      /MAX requires genuine generated motion footage/i
    );
  } finally {
    if (previous === undefined) delete process.env.MAX_REQUIRE_FULL_MOTION_VIDEO;
    else process.env.MAX_REQUIRE_FULL_MOTION_VIDEO = previous;
  }
});

test('incomplete readiness records fail closed instead of crashing', async () => {
  const service = serviceWith({
    status: 'passed',
    completed_at: NOW.toISOString()
  });
  const summary = await service.getSummary();
  assert.deepEqual(summary.blockingFailures, []);
  await assert.doesNotReject(service.assertReady('Autonomous production'));
});

test('missing YouTube OAuth is a warning, not a blocker for manual-upload workflow', async () => {
  const service = serviceWith({
    status: 'warning',
    completed_at: NOW.toISOString(),
    checks: [{ id: 'youtube_access', blocking: false, status: 'failed' }]
  });
  const result = await service.assertReady('Manual-upload production');
  assert.equal(result.status, 'warning');
  assert.deepEqual(result.blockingFailures, []);
});

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { AutonomousChannelOperator } = require('../utils/autonomous-channel-operator');

function blockedReadiness() {
  return {
    assertReady: async action => {
      const error = new Error(`${action} is blocked by the production readiness gate.`);
      error.status = 409;
      throw error;
    }
  };
}

test('autonomous start is blocked before creating a run when readiness is not verified', async () => {
  let created = false;
  const operator = new AutonomousChannelOperator({
    getActiveOperatorRun: async () => null,
    createOperatorRun: async () => { created = true; }
  }, { readiness: blockedReadiness() });

  await assert.rejects(
    operator.start({ id: 'strategy-1', status: 'active' }),
    error => error.status === 409 && /readiness gate/i.test(error.message)
  );
  assert.equal(created, false);
});

test('autonomous resume is blocked before modifying a saved run when readiness is not verified', async () => {
  let fetched = false;
  const operator = new AutonomousChannelOperator({
    getOperatorRun: async () => { fetched = true; return null; }
  }, { readiness: blockedReadiness() });

  await assert.rejects(
    operator.resume('run-1', { id: 'strategy-1', status: 'active' }),
    error => error.status === 409 && /readiness gate/i.test(error.message)
  );
  assert.equal(fetched, false);
});

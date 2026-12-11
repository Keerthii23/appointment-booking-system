import test from 'node:test';
import assert from 'node:assert/strict';
import Appointment from '../src/models/Appointment.js';

test('appointment history index supports user-scoped newest-first queries', () => {
  const indexes = Appointment.schema.indexes();
  const historyIndex = indexes.find(([, options]) => options.name === 'customer_appointment_history');

  assert.ok(historyIndex, 'expected a customer appointment history index');
  assert.deepEqual(historyIndex[0], { userId: 1, createdAt: -1 });
});

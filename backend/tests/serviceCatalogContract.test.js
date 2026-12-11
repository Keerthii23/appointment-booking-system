import test from 'node:test';
import assert from 'node:assert/strict';
import { SERVICES_DATA } from '../../frontend/src/data/servicesData.js';
import { SERVICE_CATALOG, isValidService } from '../src/data/serviceCatalog.js';

test('frontend service cards and backend booking catalog contain the same IDs and names', () => {
  const frontendCatalog = Object.fromEntries(
    SERVICES_DATA.map(({ id, name }) => [id, name])
  );

  assert.equal(new Set(SERVICES_DATA.map(({ id }) => id)).size, SERVICES_DATA.length,
    'frontend service IDs must be unique');
  assert.deepEqual(frontendCatalog, SERVICE_CATALOG);
});

test('every frontend service can be validated by the backend catalog', () => {
  for (const service of SERVICES_DATA) {
    assert.equal(isValidService(service.id, service.name), true,
      `expected ${service.id} to be a valid service`);
  }
});

test('service catalog validation rejects unknown IDs and altered names', () => {
  assert.equal(isValidService('unknown-service', 'Unknown Service'), false);
  assert.equal(isValidService('general-health-checkup', 'Dental Consultation'), false);
  assert.equal(isValidService('general-health-checkup', 'General Health Check-up '), true);
});

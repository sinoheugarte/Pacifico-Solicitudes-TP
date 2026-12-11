import { test } from 'node:test';
import assert from 'node:assert/strict';

// Prueba mínima de la lógica de indicadores (sin navegador).
const prom = (l) => (l.length ? l.reduce((x, y) => x + y, 0) / l.length : null);
test('promedio de tiempos', () => {
  assert.equal(prom([1, 2, 3]), 2);
  assert.equal(prom([]), null);
});

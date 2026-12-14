import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programacionObs } from '../web/js/obsprog.js';

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const res = (l) => l.map((p) => `${iso(p.fecha)} ${p.hora} ${p.n} ${p.c20}/${p.c40}`);
const REF = new Date(2026, 11, 11);

test('ejemplo SUPLACORP (9 × 40\')', () => {
  const obs = 'Por favor tomar nota de la programación de entrega. SUPLACORP *Viernes 18: 2 contenedores (01:00 pm, 02:00 pm) *Sábado 19: 2 contenedores (01:00 pm, 02:00 pm) *Martes 22: 5 contenedores (07:00 am, 09:00 am, 11:00 am, 01:00 pm, 02:00 pm)';
  assert.deepEqual(res(programacionObs(obs, REF, { c20: 0, c40: 9 })), [
    '2026-12-18 13:00 1 0/1', '2026-12-18 14:00 1 0/1', '2026-12-19 13:00 1 0/1', '2026-12-19 14:00 1 0/1',
    '2026-12-22 07:00 1 0/1', '2026-12-22 09:00 1 0/1', '2026-12-22 11:00 1 0/1', '2026-12-22 13:00 1 0/1', '2026-12-22 14:00 1 0/1']);
});
test('sin programación → []', () => {
  assert.deepEqual(programacionObs('PRUEBA', REF), []);
  assert.deepEqual(programacionObs('Llevar 2 EPP, ingreso 08:00 am', REF), []);
});
test('formatos dd/mm, "de mes", 24 h, sin horas y cambio de año', () => {
  assert.deepEqual(res(programacionObs('15/12: 3 contenedores 08:00, 10:00, 14:00', REF, { c20: 3 })), ['2026-12-15 08:00 1 1/0', '2026-12-15 10:00 1 1/0', '2026-12-15 14:00 1 1/0']);
  assert.deepEqual(res(programacionObs('lunes 4 de enero 2 viajes', REF, { ct: false, horaBase: '06:00' })), ['2027-01-04 06:00 2 0/0']);
  assert.deepEqual(res(programacionObs('Jueves 17: 4 contenedores (8 am, 1 pm)', REF, { c20: 2, c40: 2 })), ['2026-12-17 08:00 2 2/0', '2026-12-17 13:00 2 0/2']);
});

test('caso real 1639: "carros" y fechas mencionadas en la P.D. se ignoran', () => {
  const obs = 'Por favor tomar nota de la programación de entrega\n\nCDL\n\n*Viernes 11: 2 carros (08:00 , 10:00 am)\n*Sábado 12: 3 carros (08:00 am, 10:00 am, 11:00 am)\n\nP.D Considerar que el viernes 11 NO HABRÁ ATENCIÓN en MEDLOG, por lo que toda coordinación debe hacerse el jueves 10 para el retiro y devolución de vacíos.';
  assert.deepEqual(res(programacionObs(obs, new Date(2026, 11, 6), { c40: 5 })), ['2026-12-11 08:00 1 0/1', '2026-12-11 10:00 1 0/1', '2026-12-12 08:00 1 0/1', '2026-12-12 10:00 1 0/1', '2026-12-12 11:00 1 0/1']);
});

test('"con una diferencia de 1 hora por carro", "09: am" y cantidad antes de la fecha', () => {
  assert.deepEqual(res(programacionObs('CDL *Sábado 21: 3 contenedores (08:00 am con una diferencia de 1 hora por carro)', new Date(2026, 10, 15), { c40: 3 })),
    ['2026-11-21 08:00 1 0/1', '2026-11-21 09:00 1 0/1', '2026-11-21 10:00 1 0/1']);
  assert.deepEqual(res(programacionObs('*Miércoles 18: 2 contenedores (09: am con una diferencia de 1 hora por carro)', new Date(2026, 10, 15), { c20: 2 })),
    ['2026-11-18 09:00 1 1/0', '2026-11-18 10:00 1 1/0']);
  assert.deepEqual(res(programacionObs('1 CONT 18/11 1 CONT 19/11', new Date(2026, 10, 15), { c20: 2, horaBase: '05:00' })),
    ['2026-11-18 05:00 1 1/0', '2026-11-19 05:00 1 1/0']);
});

test('caso real 1468: indicaciones "RETIRARA n CONTENEDORES <día dd/mm>" y "con 40 minutos de diferencia"', () => {
  const ref = new Date(2026, 11, 11);
  assert.deepEqual(res(programacionObs('RETIRARA 1 CONTENEDORES LUNES 14/12\nRETIRARA 3 CONTENEDORES MARTES 15/12', ref, { c40: 4, horaBase: '08:00' })),
    ['2026-12-14 08:00 1 0/1', '2026-12-15 08:00 3 0/3']);
  assert.deepEqual(res(programacionObs('RETIRARA 2 CONTENEDORES LUNES 14/12', ref, { c40: 2, horaBase: '08:00' })), ['2026-12-14 08:00 2 0/2']);
  const obs = 'Por favor tomar nota de la programación de entrega\n\nCDL\n\n*Lunes 14: 6 carros (08:00 am, con 40 minutos de diferencia)\n*Martes 15: 6 carros (08:00 am, con 40 minutos de diferencia)';
  const r = res(programacionObs(obs, ref, { c40: 12 }));
  assert.deepEqual(r.slice(0, 6), ['2026-12-14 08:00 1 0/1', '2026-12-14 08:40 1 0/1', '2026-12-14 09:20 1 0/1', '2026-12-14 10:00 1 0/1', '2026-12-14 10:40 1 0/1', '2026-12-14 11:20 1 0/1']);
  assert.equal(r.length, 12);
});

test('"(02*40HQ) 15.12.2026 (03*40HQ) 16.12.2026": cantidad y tipo antes de la fecha con puntos', () => {
  assert.deepEqual(res(programacionObs('(02*40HQ) 15.12.2026 (03*40HQ) 16.12.2026', new Date(2026, 11, 13), { c40: 5, horaBase: '08:00' })),
    ['2026-12-15 08:00 2 0/2', '2026-12-16 08:00 3 0/3']);
  // el tipo escrito manda aunque la orden tenga 20' y 40'
  assert.deepEqual(res(programacionObs('(1*20ST) 15.12.2026 (2 x 40HC) 16.12.2026', new Date(2026, 11, 13), { c20: 1, c40: 2 })),
    ['2026-12-15 Sin hora 1 1/0', '2026-12-16 Sin hora 2 0/2']);
  // una hora con punto no es fecha
  assert.deepEqual(programacionObs('Ingreso 08.30 am a planta', new Date(2026, 11, 13)), []);
});

test('caso real 1403: "02*40HQ Se entrega el 11.11.2026 / 01*20 ST y 01*40HQ Se entrega el 12.11.2026"', () => {
  const obs = '02*40HQ Se entrega el 11.11.2026 \n01*20 ST y 01*40HQ Se entrega el 12.11.2026\n\nDevolucion de vacios en DPW Callao y Rans';
  assert.deepEqual(res(programacionObs(obs, new Date(2026, 10, 4), { c20: 1, c40: 3, horaBase: '07:00' })),
    ['2026-11-11 07:00 2 0/2', '2026-11-12 07:00 2 1/1']);
});

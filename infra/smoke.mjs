import { login } from './api-test-client.mjs';
import assert from 'node:assert/strict';
const student=await login('alumno-1');
try {
  const enrollments=await student.json('me/enrollments');
  assert.ok(enrollments.length);
  const progress=await student.json('enrollments/'+enrollments[0].id+'/progress');
  assert.equal(progress.length,2);
  assert.ok(progress.every(row=>Number(row.available)>=0));
  console.log('Acceso de estudiante y saldos de ambas modalidades verificados.');
} finally {
  await student.auth('logout');
}


import { readFileSync } from 'node:fs';
import { exportDiagnostic, verifyExport, compareFixtures } from './trace.js';
const [mode, ...files] = process.argv.slice(2);
let result, ok = false;
try {
  if (mode === 'export' && files.length === 1) {
    result = JSON.parse(exportDiagnostic(readFileSync(files[0], 'utf8')));
    ok = result.status === 'captured' && result.result.status === 'passed';
  } else if (mode === 'verify' && files.length === 1) {
    ok = verifyExport(readFileSync(files[0], 'utf8')); result = { verified: ok };
  } else if (mode === 'compare' && files.length === 2) {
    result = compareFixtures(...files.map(file => readFileSync(file, 'utf8')));
    ok = result.status === 'same_trace';
  } else { throw new Error('Usage: export FILE | verify REPORT | compare LEFT RIGHT'); }
} catch (error) { result = { status: 'error', message: String(error.message) }; }
console.log(JSON.stringify(result));
process.exitCode = ok ? 0 : 1;

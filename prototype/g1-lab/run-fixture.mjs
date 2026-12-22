import { readFileSync } from 'node:fs';
import { runLab } from './lab.js';
let result;
try {
  if (process.argv.length !== 3) throw new Error('usage');
  result = runLab(readFileSync(process.argv[2], 'utf8'));
} catch {
  result = { status: 'invalid_fixture', path: 'input file' };
}
console.log(JSON.stringify(result));
process.exitCode = result.status === 'passed' ? 0 : 1;

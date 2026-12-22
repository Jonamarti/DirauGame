import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { policy } from '../../g1-validation/architecture.mjs';

const mode = process.argv[2];
if (!['format', 'lint'].includes(mode)) throw Error('Expected lint or format');
const files = Object.keys(policy);
for (const name of files) {
  const text = readFileSync(new URL('../../' + name, import.meta.url), 'utf8');
  function report(line, message) {
    console.error(name + ':' + line + ': ' + message);
    process.exitCode = 1;
  }
  if (mode === 'format') {
    const lines = text.split('\n');
    lines.forEach((line, i) => {
      if (/\r|\t| +$/.test(line)) report(i + 1, 'Expected LF, spaces and no trailing whitespace');
    });
    if (!text.endsWith('\n') || text.endsWith('\n\n')) report(lines.length, 'Expected one final LF');
    continue;
  }

  const source = ts.createSourceFile(name, text, ts.ScriptTarget.ES2022, true);
  function visit(node) {
    function reject(message) {
      report(source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1, message);
    }
    if (ts.isDebuggerStatement(node)) reject('Unexpected debugger');
    if (node.kind === ts.SyntaxKind.AnyKeyword) reject('Explicit any');
    if (ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.expression)) {
      const member = node.expression.text + '.' + node.name.text;
      if (member === 'Math.random' || member === 'Date.now') reject('Non-deterministic ' + member);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}
console.log(mode + ': ' + files.length + ' TypeScript sources checked');

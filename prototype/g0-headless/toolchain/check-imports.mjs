// Architectural check for the two-file G0 fixture, not a product policy.
import ts from 'typescript';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function inspect(configPath) {
  const config = path.resolve(configPath);
  const root = path.dirname(config);
  const read = ts.readConfigFile(config, ts.sys.readFile);
  if (read.error) throw new Error(ts.flattenDiagnosticMessageText(read.error.messageText, '\n'));
  const parsed = ts.parseJsonConfigFileContent(read.config, ts.sys, root, undefined, config);
  if (parsed.errors.length) throw new Error(parsed.errors.map(e => ts.flattenDiagnosticMessageText(e.messageText, '\n')).join('\n'));
  const names = ['kernel.ts', 'scenario.ts'];
  const graph = new Map(names.map(name => [name, []]));
  const errors = [], edges = [];
  const relative = file => path.relative(root, file).split(path.sep).join('/');
  if (parsed.fileNames.map(relative).sort().join(',') !== names.join(',')) errors.push('Unexpected fixture source set');
  for (const name of names) {
    const file = path.join(root, name);
    const source = ts.sys.readFile(file);
    if (source === undefined) { errors.push(name + ": missing source"); continue; }
    const ast = ts.createSourceFile(file, source, parsed.options.target ?? ts.ScriptTarget.Latest, true);
    const at = node => name + ":" + (ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1);
    if (ast.referencedFiles.length || ast.typeReferenceDirectives.length || ast.libReferenceDirectives.length) errors.push(name + ": triple-slash references forbidden");
    function add(spec, kind, node) {
      const where = at(node);
      if (!spec || !ts.isStringLiteralLike(spec)) { errors.push(where + ": unverified " + kind); return; }
      const target = ts.resolveModuleName(spec.text, file, parsed.options, ts.sys).resolvedModule;
      if (!target) { errors.push(where + ": unresolved " + spec.text); return; }
      const to = relative(target.resolvedFileName);
      edges.push({ from: name, to, kind, where });
      if (graph.has(to)) graph.get(name).push({ to, kind });
      if (name !== 'scenario.ts' || to !== 'kernel.ts') errors.push(where + ": forbidden " + name + " -> " + to);
    }
    // In the fixture's non-verbatim emit, an entirely type-only list is erased.
    const onlyTypes = clause => !parsed.options.verbatimModuleSyntax && clause &&
      (ts.isNamedImports(clause) || ts.isNamedExports(clause)) && clause.elements.length > 0 && clause.elements.every(e => e.isTypeOnly);
    function visit(node) {
      if (ts.isImportDeclaration(node)) {
        const c = node.importClause;
        add(node.moduleSpecifier, c?.isTypeOnly || (c && !c.name && onlyTypes(c.namedBindings)) ? 'type' : 'import', node);
      } else if (ts.isExportDeclaration(node) && node.moduleSpecifier) add(node.moduleSpecifier, node.isTypeOnly || onlyTypes(node.exportClause) ? 'type' : 'export', node);
      else if (ts.isImportTypeNode(node)) add(ts.isLiteralTypeNode(node.argument) ? node.argument.literal : undefined, 'type', node);
      else if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference)) add(node.moduleReference.expression, node.isTypeOnly ? 'type' : 'import', node);
      else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) add(node.arguments[0], 'dynamic', node);
      else if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'require') errors.push(at(node) + ": CommonJS require forbidden");
      ts.forEachChild(node, visit);
    }
    visit(ast);
  }
  // Report cycles in all edges and distinguish those present at runtime.
  for (const runtime of [true, false]) {
    const active = new Set(), done = new Set();
    function walk(name, trail) {
      if (active.has(name)) { errors.push((runtime ? 'runtime' : 'all-edge') + ' cycle: ' + [...trail, name].join(' -> ')); return; }
      if (done.has(name)) return;
      active.add(name);
      for (const edge of graph.get(name)) if (!runtime || edge.kind !== 'type') walk(edge.to, [...trail, name]);
      active.delete(name); done.add(name);
    }
    for (const name of names) walk(name, []);
  }
  return { edges, errors };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = inspect(process.argv[2] ?? fileURLToPath(new URL('../tsconfig.json', import.meta.url)));
  console.log(JSON.stringify(report, null, 2));
  if (report.errors.length) process.exitCode = 1;
}

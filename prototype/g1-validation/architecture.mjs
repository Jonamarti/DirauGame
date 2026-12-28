// Exact import policy for the consolidated experimental G0/G1 tree (#30).
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.dirname(here);
export const policy = Object.freeze({
  'g0-headless/kernel.ts': [],
  'g0-headless/scenario.ts': ['g0-headless/kernel.ts'],
  'g1-clock/clock.ts': [],
  'g1-commands/commands.ts': [],
  'g1-state/snapshot.ts': [],
  'g1-rng/rng.ts': [],
  'g1-save/save.ts': ['g0-headless/kernel.ts'],
  'g1-lab/lab.ts': ['g0-headless/kernel.ts'],
  'g1-trace/trace.ts': ['g1-lab/lab.ts'],
  'g1-contract/contract.ts': ['g1-clock/clock.ts','g1-state/snapshot.ts','g1-rng/rng.ts'],
  'g1-contract-lab/lab.ts': ['g1-contract/contract.ts'],
  'g1-storage/storage.ts': ['g1-contract/contract.ts'],
});
// Test injection supplies a real compiler, not a string-based import scanner.
export function inspect(ts, base, allowed=policy) {
  const errors=[], edges=[];
  const names=Object.keys(allowed).sort();
  const relative=file=>path.relative(base,file).split(path.sep).join('/');
  const graph=new Map(names.map(name=>[name,[]]));
  const dom='g1-storage/storage.ts';
  const headless=names.filter(name=>name!==dom);
  function config(name, expected, libs) {
    const file=path.join(base,name), read=ts.readConfigFile(file,ts.sys.readFile);
    if(read.error) throw Error(ts.flattenDiagnosticMessageText(read.error.messageText,'\n'));
    const parsed=ts.parseJsonConfigFileContent(read.config,ts.sys,path.dirname(file),undefined,file);
    if(parsed.errors.length) throw Error(parsed.errors.map(e=>ts.flattenDiagnosticMessageText(e.messageText,'\n')).join('\n'));
    const opts=parsed.options;
    if(!opts.strict||!opts.noUncheckedIndexedAccess||opts.noEmitOnError!==true||JSON.stringify(opts.types)!=='[]'||JSON.stringify((opts.lib??[]).slice().sort())!==JSON.stringify(libs.slice().sort())) errors.push(name+': unexpected compiler boundary');
    if(JSON.stringify(parsed.fileNames.map(relative).sort())!==JSON.stringify(expected.slice().sort())) errors.push(name+': unexpected root source set');
    return opts;
  }
  const pure=config('g1-integration/tsconfig.json',headless,['lib.es2022.d.ts']);
  const storage=config('g1-storage/tsconfig.json',[dom],['lib.es2022.d.ts','lib.dom.d.ts']);
  // A new G0/G1 module must not silently escape review just because its
  // directory has no entries in the current policy.
  const scopes=new Set(names.map(n=>n.split('/')[0]));
  for(const dir of ts.sys.getDirectories(base)){
    if(/^g[01](?:-|$)/.test(dir))scopes.add(dir);
  }
  for(const dir of scopes){
    const files=ts.sys.readDirectory(path.join(base,dir),['.ts','.tsx','.mts','.cts'],['**/node_modules/**']);
    for(const file of files){
      const name=relative(file);
      if(!graph.has(name))errors.push('Unexpected source files outside policy: '+name);
    }
  }
  for(const name of names) {
    const file=path.join(base,name), content=ts.sys.readFile(file);
    if(content===undefined){errors.push(name+': missing source');continue;}
    const opts=name===dom?storage:pure;
    const ast=ts.createSourceFile(file,content,opts.target??ts.ScriptTarget.Latest,true);
    const at=node=>name+':'+(ast.getLineAndCharacterOfPosition(node.getStart(ast)).line+1);
    if(ast.referencedFiles.length||ast.typeReferenceDirectives.length||ast.libReferenceDirectives.length)errors.push(name+': triple-slash reference forbidden');
    function add(spec,kind,node){
      if(!spec||!ts.isStringLiteralLike(spec)){errors.push(at(node)+': unverified '+kind);return;}
      const target=ts.resolveModuleName(spec.text,file,opts,ts.sys).resolvedModule;
      if(!target){errors.push(at(node)+': unresolved '+spec.text);return;}
      const to=relative(target.resolvedFileName);
      edges.push({from:name,to,kind});
      if(graph.has(to))graph.get(name).push(to);
      if(!allowed[name].includes(to))errors.push(at(node)+': forbidden '+name+' -> '+to);
    }
    function visit(node){
      if(ts.isImportDeclaration(node))add(node.moduleSpecifier,node.importClause?.isTypeOnly?'type':'import',node);
      else if(ts.isExportDeclaration(node)&&node.moduleSpecifier)add(node.moduleSpecifier,node.isTypeOnly?'type':'export',node);
      else if(ts.isImportTypeNode(node))add(ts.isLiteralTypeNode(node.argument)?node.argument.literal:undefined,'type-query',node);
      else if(ts.isImportEqualsDeclaration(node))errors.push(at(node)+': import equals forbidden');
      else if(ts.isCallExpression(node)&&node.expression.kind===ts.SyntaxKind.ImportKeyword)add(node.arguments[0],'dynamic',node);
      else if(ts.isCallExpression(node)&&ts.isIdentifier(node.expression)&&node.expression.text==='require')errors.push(at(node)+': require forbidden');
      ts.forEachChild(node,visit);
    }
    visit(ast);
  }
  const active=new Set(),done=new Set();
  function walk(name,trail){
    if(active.has(name)){errors.push('cycle: '+[...trail,name].join(' -> '));return;}
    if(done.has(name))return;
    active.add(name);for(const to of graph.get(name))walk(to,[...trail,name]);active.delete(name);done.add(name);
  }
  for(const name of names)walk(name,[]);
  return {sources:names.length,edges,errors};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const require=createRequire(path.join(root,'g0-headless/toolchain/package.json'));
  const report=inspect(require('typescript'),root);
  console.log(JSON.stringify(report,null,2));
  if(report.errors.length)process.exitCode=1;
}

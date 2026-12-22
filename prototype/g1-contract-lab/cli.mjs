import { readFileSync } from 'node:fs';
import { capture, exportReport, verifyReport, compare } from './lab.js';
const [mode,...paths]=process.argv.slice(2);
let result,ok=false;
try {
  const args=paths.map(p=>readFileSync(p,'utf8'));
  if(mode==='run'&&args.length===1){result=capture(args[0]).result;ok=result?.status==='passed';}
  else if(mode==='export'&&args.length===1){result=JSON.parse(exportReport(args[0]));ok=result.status==='captured'&&result.result.status==='passed';}
  else if(mode==='verify'&&args.length===1){ok=verifyReport(args[0]);result={verified:ok};}
  else if(mode==='compare'&&args.length===2){result=compare(args[0],args[1]);ok=result.status==='same_trace';}
  else throw Error('Usage: run FILE | export FILE | verify REPORT | compare LEFT RIGHT');
} catch(error){result={status:'error',message:String(error.message)};}
console.log(JSON.stringify(result));process.exitCode=ok?0:1;

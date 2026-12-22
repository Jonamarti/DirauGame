import {createGame} from './engine.mjs';
import {policies,playPolicy,dominates} from './balance.mjs';
import {pathToFileURL} from 'node:url';

export function batch(){
  const results=[];
  for(const scenario of ['republic','autonomy']){
    for(const rules of [1,2]){
      for(const seed of [42,1,7,17,99,2028,12345,0xffffffff]){
        const rows=Object.keys(policies).map(policy=>playPolicy(createGame,{scenario,rules,seed,policy}).summary);
        for(const row of rows){
          results.push({...row,dominatesBase:dominates(row,rows[0]),
            dominatedBy:rows.filter(other=>dominates(other,row)).map(other=>other.policy).join('|')});
        }
      }
    }
  }
  return results;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const rows=batch();
  console.log(Object.keys(rows[0]).join(','));
  for(const row of rows)console.log(Object.values(row).join(','));
}

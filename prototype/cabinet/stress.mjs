import {createGame} from './engine.mjs';
import {playPolicy,policies} from './balance.mjs';

export function* stressCases(){
  for(const scenario of ['republic','autonomy'])for(const policy of Object.keys(policies)){
    for(const shock of ['none','supply','demand','combined'])for(const imports of [0,25]){
      yield playPolicy(createGame,{scenario,policy,rules:3,months:24,shock,imports});
    }
  }
}

if(import.meta.main){
  let header=true;
  for(const {summary} of stressCases()){
    if(header)console.log(Object.keys(summary).join(','));
    header=false;
    console.log(Object.values(summary).join(','));
  }
}

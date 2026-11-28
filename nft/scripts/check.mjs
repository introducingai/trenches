import {compile} from './compile.mjs';
const all=compile();
for(const name of ['TrenchPair','BoundResident','CutAccount','PrintRenderer','PressPair','RecipePress','StrataPair','StrataTextPair','FieldWitnesses','RecipePressV2']){
  const bytes=all[name].evm.deployedBytecode.object.length/2;
  if(bytes>24576)throw Error(name+' exceeds EIP-170');
  console.log(name,bytes,'runtime bytes');
}

// Public receipt calibration and local claim-depth differential. Reads files only.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const positive=n=>Number.isSafeInteger(n)&&n>0;
async function input(path) {
  const bytes=await readFile(new URL(path,import.meta.url));
  return {data:JSON.parse(bytes),sha256:createHash('sha256').update(bytes).digest('hex')};
}

export async function makeProjections() {
  const [mined,local,original,contract]=await Promise.all([
    input('./benchmark/robinhood.json'),input('./claim-depth.json'),
    input('../recurring/robinhood-comparison.json'),input('./contract/artifact.json')
  ]);
  const gas=mined.data.gas;
  assert.equal(mined.data.chainId,46630);assert.equal(mined.data.header.count,8);
  assert.equal(mined.data.pressRuntimeKeccak256,contract.data.runtimeCodeHash);
  assert.equal(mined.data.postState.recipient,local.data.recipient);
  const steps=mined.data.transactions;
  assert.deepEqual(steps.map(tx=>tx.step),['keySetup','deployPress','open',...Array.from({length:8},(_,i)=>'claim-'+(i+1))]);
  assert(steps.every(tx=>tx.status===1&&positive(tx.gasUsed)));
  assert.equal(new Set(steps.map(tx=>tx.transactionHash)).size,11);
  assert.equal(steps[0].gasUsed,gas.keySetup);assert.equal(steps[1].gasUsed,gas.pressDeployment);
  assert.equal(steps[2].gasUsed,gas.opening);assert.equal(steps.slice(3).reduce((n,tx)=>n+tx.gasUsed,0),gas.claimsTotal);
  for(const field of ['keySetup','pressDeployment','opening','claimsTotal','recurringTotal'])assert(positive(gas[field]),field);
  assert.equal(gas.recurringTotal,gas.opening+gas.claimsTotal);
  assert.equal(gas.totalIncludingKeySetup,gas.keySetup+gas.recurringTotal);
  assert.equal(gas.totalIncludingDeploymentAndKeySetup,gas.pressDeployment+gas.totalIncludingKeySetup);
  assert.equal(original.data.claims.length,8);
  assert.equal(original.data.gas.openPlusClaims,original.data.open.gasUsed+original.data.claims.reduce((a,c)=>a+c.gasUsed,0));
  assert.equal(local.data.schema,'strata.pq01.adoption.claim-depth/1');
  assert.equal(local.data.runtimeKeccak256,contract.data.runtimeCodeHash);
  const byShape=new Map(local.data.fixtures.map(f=>[f.impressions+'/'+f.batchSize,f]));
  assert.equal(byShape.size,5);
  for(const f of byShape.values()) {
    assert(f.batchSize<=32&&f.depth===Math.log2(f.batchSize)&&f.editionCap>=f.impressions);
    assert.equal(f.batches.length*f.batchSize,f.impressions);
    assert(f.batches.every((b,i)=>b.nonce===i+1&&b.first===i*f.batchSize+1&&b.claimGas.length===f.batchSize&&b.claimGas.every(positive)));
    assert.equal(f.totalClaimGas,f.batches.flatMap(b=>b.claimGas).reduce((sum,n)=>sum+n,0));
  }
  const baseline=byShape.get('8/8');
  assert.equal(baseline.batches[0].root,mined.data.header.root);
  assert.deepEqual(baseline.batches[0].claimGas,steps.slice(3).map(tx=>tx.gasUsed),
    'Local depth fixtures must reproduce each of the eight mined claims');
  function row(impressions,batchSize) {
    const fixture=byShape.get(impressions+'/'+batchSize);
    const batches=impressions/batchSize, multiplier=impressions/8;
    // The on-chain observation prices eight leaves. The local difference covers changed paths,
    // bitmap positions, impression numbers, nonces and calldata bytes across fully claimed batches.
    const localDelta=fixture.totalClaimGas-multiplier*baseline.totalClaimGas;
    const claimGas=multiplier*gas.claimsTotal+localDelta;
    const preparedTotal=batches*gas.opening+claimGas;
    const freshKeyTotal=gas.keySetup+preparedTotal;
    return {impressions,batches,batchSize,merkleDepth:fixture.depth,basis:impressions===8?'mined':'projection',
      localClaimDeltaGas:localDelta,claimsGas:claimGas,openingsGas:batches*gas.opening,preparedTotal,
      freshKeyTotal,preparedPerImpression:preparedTotal/impressions,freshKeyPerImpression:freshKeyTotal/impressions};
  }
  const baseRow=row(8,8);
  assert.equal(baseRow.claimsGas,gas.claimsTotal);
  assert.equal(baseRow.preparedTotal,gas.recurringTotal);
  const originalRecurring=original.data.gas.openPlusClaims;
  const saved=originalRecurring-gas.recurringTotal;
  return {
    schema:'strata.pq01.adoption.projections/1',chainId:46630,
    hashes:{minedBenchmarkSha256:mined.sha256,localClaimDepthSha256:local.sha256,legacyBenchmarkSha256:original.sha256,
      preparedPressRuntimeKeccak256:local.data.runtimeKeccak256},
    inputs:{keySetup:gas.keySetup,pressDeployment:gas.pressDeployment,opening:gas.opening,eightClaims:gas.claimsTotal,
      exactEightRecurring:gas.recurringTotal,exactEightWithFreshKey:gas.totalIncludingKeySetup,originalEightRecurring:originalRecurring},
    comparisonAtEight:{gasSavedOnPreparedKey:saved,percentLowerThanOriginal:100*saved/originalRecurring,
      originalDividedByNewPrepared:originalRecurring/gas.recurringTotal},
    scope:{
      prepared:'Each signed batch uses the same registered controller key. Every impression is claimed separately. Includes opening and claim transactions.',
      freshKey:'Adds the one mined raw-key expansion and storage transaction once for the entire schedule. A prepared key may serve subsequent batches and editions.',
      excluded:'Press deployment and shared verifier/helper/adapter deployments are outside both scenario totals.',
      model:'For each schedule: openings × the mined eight-leaf opening gas + (impressions/8) × the measured eight-claim gas + a local claim adjustment. The adjustment is the local total on the requested shape minus (impressions/8) × the local eight-claim total. Local signed fixtures claim every leaf using the actual press runtime and the published benchmark recipient. Opening signatures, calldata and network conditions can change mined costs.',
      capacity:'At most 32 leaves per signed root. The observed test edition has cap 16. Each 64-impression scenario assumes an edition with cap at least 64. Local projections use a high-cap fixture.'
    },
    schedules:[
      {id:'eight-leaf-batches',rows:[8,16,64].map(n=>row(n,8))},
      {id:'fewest-openings',rows:[8,16,64].map(n=>row(n,Math.min(n,32)))}
    ]
  };
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(await makeProjections(),null,2));
}

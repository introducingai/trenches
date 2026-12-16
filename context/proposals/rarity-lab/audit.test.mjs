import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { audit, counts, inspect, verifyDraw } from './audit.mjs'
import { kin, pools, slots, select, digest } from './pair-lab-01.mjs'

const bins = sizes => sizes.map((n,i)=>Array.from({length:n},(_,j)=>i+'-'+j))
test('per-item comparisons are exact and allow ties', () => {
  assert.deepEqual(inspect(bins([2,1,1,1])).inversions,[])
  assert.deepEqual(inspect(bins([5,1,1,0])), {
    sizes:[5,1,1,0], missing:[1], inversions:[[60,30]], minimumAdds:[0,2,0,1]
  })
  assert.deepEqual(inspect(bins([1,4,1,1])).inversions,[[30,9]])
  assert.deepEqual(inspect(bins([1,1,10,1])).inversions,[[9,1]])
  assert.deepEqual(inspect(bins([7,0,1,1])).inversions,[[60,9]])
})

test('minimum additions clear every small pool, including sparse pools', () => {
  for (let i=0; i<10**4; i++) {
    const sizes = String(i).padStart(4,'0').split('').map(Number)
    const {minimumAdds} = inspect(bins(sizes))
    const target = sizes.map((n,j)=>n+minimumAdds[j])
    const ok = ns => {
      const {missing,inversions} = inspect(bins(ns))
      return !missing.length && !inversions.length
    }
    assert(ok(target))
    for (let j=0; j<4; j++) if (minimumAdds[j]) {
      assert(!ok(target.map((n,k)=>n-Number(k===j))))
    }
  }
})

test('reject undeclared classes, reserved names, duplicates and invalid none weights', () => {
  for (const name of ['none', 'x', ' x', '', 32]) {
    assert.throws(()=>inspect([['x'], [], [name], []]))
  }
  assert.throws(()=>inspect([[], [], []]))
  assert.throws(()=>audit({...pools, other:[]}))
  for (const weights of [{headgear:'5'}, {mask:0}, {overlay:-1}, {markings:10000}]) {
    assert.throws(()=>audit(pools,weights))
  }
})

test('future beaked toothpick is still unavailable to Vandals', () => {
  const kit = structuredClone(pools)
  kit['mask/beaked'][3].push('toothpick')
  const checked = audit(kit).checked
  assert.deepEqual(checked['mask/beaked'].missing,[9])
  assert.deepEqual(checked['mask/beaked/without-toothpick'].missing,[9,1])
})

test('the archived five-slot rehearsal has eleven failing filtered pools', () => {
  const r = audit()
  assert.equal(r.ok,false)
  assert.equal(Object.keys(r.checked).length,12)
  assert.equal(r.blocked.length,11)
  assert.deepEqual(r.unresolved,['headgear','overlay','markings'])
  assert.deepEqual(r.checked['mask/flat/without-toothpick'].sizes,[4,1,1,0])
  assert.deepEqual(r.checked['mask/beaked'].missing,[9,1])
  assert.deepEqual(r.checked['headgear/tall'].missing,[60,1])
  assert.deepEqual(r.checked['markings/all/without-crown-line'].missing,[1])
  assert.deepEqual(r.checked['garment/contour'].minimumAdds,[0,2,1,0])
  assert(select(pools,'headgear','cowl','splicer',false,false).forced)
  assert(select(pools,'markings','hook','splicer',false,true).forced)
})

test('one arithmetic repair for review, no slot weights assumed by default', () => {
  const kit = structuredClone(pools)
  const contour = kit['garment/contour']
  contour[1].push(contour[0].pop()) // hypothetical re-tier instead of an 11th garment
  for (const [slot, items] of Object.entries(kit)) {
    const {minimumAdds} = inspect(items)
    minimumAdds.forEach((n,i)=>{
      for(let j=0; j<n; j++) items[i].push('test-'+i+'-'+j)
    })
    if (slot === 'markings/all') items[3].push('test-safe-marking')
  }
  assert.equal(contour.flat().length,10)
  assert.equal(audit(kit).ok,false)
  const weights = {headgear:1,overlay:2,markings:3} // arbitrary test inputs only
  assert.equal(audit(kit,weights).ok,true)
  kit['markings/all'][3].pop()
  assert.deepEqual(audit(kit,weights).blocked,['markings/all/without-crown-line'])
})

test('archived draw has no double counting or mixed cohorts', () => {
  const report = JSON.parse(readFileSync(new URL('./counts.json',import.meta.url)))
  assert.equal(report.digest,digest)
  assert.equal(report.kinds.resident,3972)
  assert.deepEqual(Object.keys(report.byKin).sort(),Object.keys(kin).sort())
  assert.equal(report.byKin.cowl.headgear.none,report.byKin.cowl.total)
  for (const slot of slots) {
    const rollup = {}
    for (const group of Object.values(report.byKin)) {
      assert.equal(Object.values(group[slot]).reduce((a,b)=>a+b),group.total)
      for (const [part,n] of Object.entries(group[slot])) rollup[part]=(rollup[part]??0)+n
    }
    assert.deepEqual(rollup,report.overall[slot])
    assert.equal(Object.values(rollup).reduce((a,b)=>a+b),report.kinds.resident)
  }
  assert.throws(()=>verifyDraw([]),/differs/)
  assert.throws(()=>counts([]),/4,000/)
  const row = {home:1,kin:'cowl',craft:'vandal',kind:'resident',donor:0,mask:'bandana',
    headgear:'none',garment:'wraprobe',overlay:'none',markings:'none'}
  assert.throws(()=>counts(Array(4000).fill(row)),/repeated/)
  for (const patch of [{mask:'toothpick'},{headgear:'mirror'},{donor:1, markings:'slit'}]) {
    assert.throws(()=>counts(Array(4000).fill({...row,...patch})),/Illegal/)
  }
})

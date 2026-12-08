import assert from 'node:assert/strict';
import test from 'node:test';
import {fleetRequired, inventory, required} from './inventory.mjs';

test('main without fleet runs NFT and reader, a new full fleet enables its gate', () => {
  assert.equal(inventory(required).fleet, false);
  assert.equal(inventory([...required, ...fleetRequired]).fleet, true);
});
test('required NFT and reader entry points cannot disappear', () => {
  for (const missing of required) assert.throws(() => inventory(required.filter(file => file !== missing)), {message:'Missing conformance input: ' + missing});
});
test('a partial fleet, a deleted fleet, and a research candidate missing its fleet all fail', () => {
  for (const missing of fleetRequired) {
    assert.throws(() => inventory([...required, ...fleetRequired.filter(file => file !== missing)]), {message:'Missing conformance input: ' + missing});
  }
  assert.throws(() => inventory(required, {baseHadFleet:true}), /strataproof/);
  assert.throws(() => inventory(required, {branch:'research\/strataproof-fleet-v01'}), /strataproof/);
});

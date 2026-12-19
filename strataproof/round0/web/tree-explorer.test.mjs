import test from 'node:test';
import assert from 'node:assert/strict';
import {coverFor} from './tree-explorer.mjs';

test('Round 0 uses the two largest untouched subtrees', () => {
  assert.deepEqual(coverFor(0xc0), {groups:[{first:0,width:4},{first:4,width:2}],bytes:64,perLayerBytes:192});
});

test('all edited leaves and the root-equality case require no auxiliary hashes', () => {
  assert.deepEqual(coverFor(255), {groups:[],bytes:0,perLayerBytes:0});
  assert.deepEqual(coverFor(0), {groups:[],bytes:0,perLayerBytes:0});
});

test('every nonempty mask matches an independent minimum cover and uses ordered tree nodes', () => {
  // Exhaustively enumerate disjoint sets of admissible intervals using a shortest-path search.
  const intervals = [];
  for (const width of [1,2,4,8]) {
    for (let first = 0; first < 8; first += width) intervals.push(((1 << width) - 1) << first);
  }
  for (let mask = 1; mask <= 255; mask++) {
    const {groups, bytes, perLayerBytes} = coverFor(mask);
    const keep = 255 ^ mask;
    const distance = new Map([[0, 0]]);
    const queue = [0];
    for (let head = 0; head < queue.length; head++) {
      const active = queue[head];
      for (const part of intervals) {
        if (part & (active | mask)) continue;
        const next = active | part;
        if (!distance.has(next)) {
          distance.set(next, distance.get(active) + 1);
          queue.push(next);
        }
      }
    }
    assert.equal(bytes, 32 * distance.get(keep));
    assert.equal(perLayerBytes, 32 * keep.toString(2).replaceAll('0','').length);
    const expanded = groups.flatMap(({first,width}) => {
      assert.equal(first % width, 0);
      return Array.from({length:width}, (_,i) => first+i);
    });
    assert.deepEqual(expanded, Array.from({length:8}, (_,i) => i).filter(i => keep & (1 << i)));
  }
});

test('masks outside the eight-leaf domain are rejected', () => {
  for (const input of [-1,256,0.5,NaN,'192']) assert.throws(() => coverFor(input),RangeError);
});

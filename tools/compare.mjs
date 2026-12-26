// Small-input benchmark with a fixed seed. See guide/method.md.
import {batch} from '../tests/reference.mjs'
import assert from 'node:assert/strict'

const seed=112909
const actual={seed,...batch(100_000,seed)}
console.log(JSON.stringify(actual,null,2))
assert.deepEqual(actual,{
  seed,cases:100000,tried:10411791,feasible:2890822,dates:415288,proofs:24004,
  types:{clear:44784,end:22390,opening:11448,limit:12510,one:6940,fixed:546,two:1382}
})
console.log('Exhaustive checks within each of the sampled small calendars agreed.')

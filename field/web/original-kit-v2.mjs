// Field press, second impression. Original plates, drawn in a 64-unit woodblock.
// 1–16 retain their first-impression artwork. 17–64 are new, individually cut market figures.
import {cuts as firstCuts,papers,inks,startSvg,ticks} from './original-kit.mjs';
export {papers,inks,startSvg,ticks};
const ivory='#fff2d4';
const path=(d,fill,width)=>'<path d="'+d+'" fill="'+fill+'" stroke="currentColor" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round"/>';
const plate=d=>path(d,ivory,2.5);
const mark=(d,width=1.7)=>path(d,'none',width);
const black=d=>'<path d="'+d+'" fill="currentColor"/>';
const eyes=(x,y,dx)=>'<path d="M'+x+' '+y+'h2m'+dx+' 0h2" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>';
const entries=[
  ['Midnight dev',plate('M8 54l8-18 3-18 12-9 12 8 4 18 9 16-8 5-29 1z')+black('M20 28l10-12 11 10-8 10-10-2Z')+mark('M15 42l29-4-3 15-29 3zM21 47l3 1-3 3m5 0h5')+eyes(25,25,6)],
  ['Paper-hand sprinter',plate('M24 11l14 3 3 12-12 6-8-9zM28 32l11-2 7 10-9 4-7-4-9 9-9-1-1-5 8 1z')+mark('M36 44l-5 9 5 5m6-17 9 5 4-3M6 23l13 1m-15 6 12-1',3)+plate('M38 9l8-4 9 9-10 4z')+eyes(25,21,4)],
  ['Ring-light KOL',plate('M16 51q-2-14 11-17-10-11 0-17 13-5 16 6 1 7-6 11 12 3 12 16z')+mark('M49 31a19 19 0 1 0-36 2M14 31l-4 6m39-6 4 4M31 39l3 8',3)+plate('M42 34l11-1 2 16-12 1z')+eyes(28,24,3)],
  ['Bundle courier',plate('M8 26l18-12 20 6-17 13zM8 26l21 7 16-12-1 24-16 11-20-7z')+mark('M29 33l-1 23M17 20l20 8-1 7M10 53l-6 4m33-4 5 3M48 30l10-4m-10 10 7-1',2.5)+black('M12 34l11 4v4l-11-4z')],
  ['Bagholder',plate('M19 25q-7-17 8-18l11 4q7 8-1 15l6 4-3 23-21 2-4-19z')+plate('M21 37q4-12 15-4l5 5 10 1 3 16-32 1z')+mark('M30 39l2-6 7 7m-11 11 10-6M20 22l14 2')+eyes(22,19,7)],
  ['Order-book whale',plate('M5 38q3-21 29-17l10 4q9 3 14-8l1 12-7 9q-6 15-28 16-14 1-19-16z')+mark('M12 42q8 5 17 3m-6-27-3-8m5 8 5-9M34 28l9 2m-8 4 7 2')+eyes(15,34,5)],
  ['Floor sweeper',plate('M10 41l14-3 7 10-18 8-8-3zM24 38l23-32 4 4-24 31z')+mark('M12 44l-3 7m8-9-3 9m8-10-4 8M34 51l9-1m2-6 12-1')+plate('M36 40l7-3 5 5-8 3z')],
  ['Reply parrot',plate('M15 53l5-21q-2-16 12-20 13-2 17 8l9 6-12 5q-1 16-15 19l-15 9 4-10z')+mark('M23 34q6 0 13-6-3 13-12 15M34 12l-3-5 9 4M48 21l-6 3')+eyes(37,21,2)],
  ['Liquidity plumber',plate('M12 56v-9l7-13-2-12q2-13 17-12 14 2 13 17l-5 9 5 15-9 4z')+plate('M12 22l36-3 3 5-39 4z')+mark('M20 39l6 9 9-11m5 9 10-10m-2-4 7-2-1 7-4 2',2.5)+eyes(24,29,7)],
  ['Bridge keeper',plate('M9 48l7-16 8-1-1-12 7-6 10 4 1 10-4 6 6 9 1 9z')+plate('M34 35l21-9 4 8-22 9z')+mark('M28 18l6 2m-7 8 8-1M11 52h44m-40 0v6m35-6v6',2)+eyes(27,22,4)],
  ['Airdrop hunter',plate('M7 22q20-20 47-4l4 7-14-3-8 4-13-4-13 5z')+mark('M11 26l13 17m11-18-7 18m24-19L32 43',1.5)+plate('M18 45l13-3 9 6-12 8-10-4z')+mark('M28 56v5m6-7 3 4',2.3)],
  ['Chart prophet',plate('M10 55l9-19 1-11 13-17 8 18-1 12 11 14z')+black('M21 29l13-12 4 13-7 12-6-2z')+plate('M38 39l16-4 4 11-17 5z')+mark('M42 45l3-5 3 2 4-5M18 49l11 3')+eyes(27,28,3)],
  ['Candle farmer',plate('M12 54l6-21 10-4 12 7 7 18zM17 18l10-9 11 2 5 11zM10 23l39-3 3 4-41 4z')+mark('M22 28q4 10 12 2m-10 9 3 9m12-12 2 10M48 50l5-32m-7 8 7 8 7-9',2.3)+eyes(22,27,6)],
  ['Governance pigeon',plate('M10 45q-1-13 16-19-1-11 9-14 11-3 15 7l8 4-10 5q-4 19-19 22l-14 5 5-9z')+plate('M12 35l15-8 8 8-14 9z')+mark('M19 34l4 3 6-6m5 18-1 6m6-8 1 6')+eyes(39,19,2)],
  ['Cold-wallet monk',plate('M9 53q1-12 12-19-6-15 8-23l7-4 11 23-6 6 12 16z')+black('M23 28l9-12 7 12-8 8z')+plate('M21 42l19-2 2 11-20 2z')+mark('M27 46h7m-7 4h6M14 49l7-8')+eyes(26,27,4)],
  ['Exit usher',plate('M7 53l9-16 10-4-3-15 12-7 9 7-2 15 9 5-1 15z')+plate('M31 34l22-9 3 9-22 9z')+mark('M23 14l13-6 11 5-5 5M35 38l11-5m-3 0 4 0-1 4M20 40l6 8')+eyes(28,22,5)],
  ['Pull rug',plate('M5 20l38-7 15 27-41 10z')+mark('M11 22l29-5 11 20-31 7zm12 5 8-5 10 10-10 5zM16 51l1 5m5-6 2 5m5-7 2 6m6-8 2 6m6-7 2 5')+black('M5 20l7 1 8 21-3 8z')],
  ['Falling candle',plate('M11 19l13-7 23 27-15 10z')+mark('M14 13l-6-8m37 42 10 11M27 9l12 6m-3-10 11 6M8 55l19-4m12 5 15-3',2.2)+black('M26 30l4-4 10 12-4 4z')],
  ['Liquidity lock',plate('M10 30l41-3 2 25-40 3z')+mark('M18 29l-1-9q0-12 12-13 14-1 17 17m-21 3-1-8q3-7 10-4l3 9',3)+black('M30 35q8-1 7 5l-2 2v5h-5v-6q-5-3 0-6z')],
  ['Vesting calendar',plate('M12 12l39 3-4 41-38-4z')+mark('M13 23l35 3M20 7l-1 12m14-11-1 12m13-10-2 12M17 31l7 1m5 0 7 1m3 0 5 1m-28 5 6 1m18 1 4 1',2)+black('M25 36l11 2-1 9-11-1z')],
  ['Drained pool',plate('M5 34q5-15 29-16 20-1 25 12l-4 12q-25 18-48 1z')+mark('M11 34q18-16 42-5-3 15-25 15-12 0-17-10zm10 4 8-4m5 3 7-4M47 18l3-9m3 11 4-5')],
  ['Genesis egg',plate('M13 40q-1-16 14-30 6-6 14 4 15 20 10 31-5 11-19 12-17 1-19-17z')+mark('M16 31l10 5 1-8 9 6 6-9 6 3m-25 16 5 3m13-28 3 4')+black('M27 39l5-4 5 3-5 8z')],
  ['Redacted whitepaper',plate('M14 6l29 1 10 10-4 39-38-2z')+mark('M42 7l-1 13 10-2M18 47l14 1')+black('M20 17l16 1-1 5-16-1zm-2 10 28 1-1 6-28-1zm0 10 21 1-1 5-21-1z')],
  ['Burnt token toast',plate('M12 28q-11-13 1-18 20-9 37 2 9 9-2 16l-1 23-35 2z')+black('M18 30l8-10 6 4 8-5 5 9-6 13-17 1z')+mark('M17 47l22-1M24 8l2-6m7 7 4-6')],
  ['Floor trapdoor',plate('M4 39l35-17 21 12-36 20z')+plate('M16 34l4-24 24-6 0 18z')+black('M16 40l24-11 11 5-25 13z')+mark('M23 15l13-4m-2 9 5-2m-27 28 6 3')],
  ['Bridge tollgate',plate('M5 32l49-11 5 8-49 12z')+mark('M11 30l1-13m37 6 1-13M12 40l2 16m36-25 2 15M15 23l31-8m-27 6v9m9-11v9m9-11v9',2.2)+black('M24 50l7-10 9 3-2 7z')],
  ['Panic bell',plate('M11 43q10-5 10-22 1-9 11-10 12-1 15 11l4 15 5 4-4 5-38 3z')+mark('M20 41l23-3m-18 12q4 9 12 0M12 17l-6 6m45-12 7 6',2)+black('M28 8l2-5h5l1 7z')],
  ['Wind-up trading bot',plate('M12 22l30-6 6 28-31 6z')+mark('M14 24L7 18m-2-3q5-8 10-1l1 5M22 50l-1 7m16-9 4 5M21 38l13-2m3-9h1',2.5)+black('M17 28l7-2 1 6-6 2zm12-2 7-2 1 6-7 2z')],
  ['Multisig keyring',mark('M13 22a9 9 0 1 0 18 0 9 9 0 1 0-18 0z',3)+plate('M29 19l18-9 5 7-5 6-5-1-10 4zM29 25l24 8-2 8-6 2-3-5-16-6zM23 30l7 23-7 4-6-5 3-4-4-15z')+mark('M37 19l8-5m-12 17 10 3m-20 6 3 8')],
  ['Paper rocket',plate('M9 40l9-17 11-2L51 7l-7 25-9 5-5 13-6-7-7-1z')+mark('M19 38l27-24m-16 23 9-6M14 46l-7 9m13-9-8 13',2)+black('M32 22l7-2-3 6z')],
  ['Tinfoil receiver',plate('M8 43l10-18 10-3 4-16 6 17 9 4 10 16-27 7z')+mark('M15 43l16-16 18 15M25 26l4 12m9-12-2 12m-19 9 17-2M5 24l7-4m41-3 6 4')],
  ['Inflatable moon',plate('M17 9q-17 14-5 34 12 17 33 9 10-4 13-15-12 7-22 0-13-9-8-26z')+mark('M21 13l-2 5m-5 9 0 6m5 9 4 4m11 4h6m7-4 4-3M24 55l-2 5')+black('M26 51l5 4-5 3z')],
  ['Sandwich queue',plate('M7 41l38-9 13 6-38 14zM8 24l38-9 11 10-38 12z')+mark('M12 34l7 4 5-4 5 3 6-5 6 3 9-5m-29-4 3-2m10-1 4-3M13 45l6 6')],
  ['Oracle vane',mark('M33 14v41m-11 1 21-2',3)+plate('M7 26l13-8-1 5 24-2 8-8 1 7 7 2-8 5-8-1-24 3v4z')+mark('M22 38l21-4m-21 1-2 5m23-8 3 4')+black('M31 8l3-4 2 6-3 4z')],
  ['Sybil masks',plate('M5 27l22-6 8 15q-5 14-14 16-13-4-16-25zm23-12 23-3 6 14q-8 14-16 14-9-4-13-25z')+black('M11 32l6-2 2 4-6 2zm12-3 6-1 1 3-5 2zm11-10 6-1 1 4-5 1zm12-2 6-1v4l-5 1z')+mark('M16 42l9 1m14-12 9-2')],
  ['Empty order book',plate('M6 17q12-4 24 4 9-12 27-12l1 35q-15 0-25 11-12-10-25-6z')+mark('M30 22l3 29M11 25l11 2m-10 7 9 2m17-10 11-5m-10 13 12-5')+black('M45 42l4-2-1 6-3 3z')],
  ['Liquidation cart',plate('M6 33l37-7 10 14-38 7z')+mark('M13 33l-6-16 5-1m8 29a5 5 0 1 0 9 0m11-2a5 5 0 1 0 9 0',2.8)+plate('M17 30l6-15 10-4 6 17z')+mark('M23 24l5-7m1 6 3-5')],
  ['Spring cat',plate('M12 23l1-15 10 8 12-1 9-9 2 18q-2 12-15 14-15 1-19-15z')+mark('M21 41l18-3-14 8 16-3-14 8 13-2m-22 7 29-4M7 24l10 2m26-4 12-3',2)+eyes(20,24,11)],
  ['Fee bucket',plate('M10 22l42-4-5 31-26 6z')+mark('M13 22q1-18 18-18 15 0 18 15M16 27l30-3m-20 22-2-10m10 9 1-11',2)+black('M44 45l8 5-3 5-6-3z')],
  ['Unclaimed crates',plate('M5 33l21-8 14 7-21 10zM6 33l13 9 20-10-1 16-20 8-12-8zM29 14l17-6 12 6-17 7zM30 14l11 7 16-7v14l-15 7-12-7z')+mark('M18 43v12m23-32 1 11M11 39l3 3m19-20 5 4')],
  ['Block-time snail',plate('M6 44l19-2q-12-20 5-27 17-7 21 10 2 9-5 15l8-2 3-11 2 17q-9 9-24 9H9z')+mark('M35 32q-10-1-5-9 9-6 12 2 3 8-7 12M51 36l-1-10m7 7 2-12',2)],
  ['Diamond glove',plate('M12 39l-6-13 5-3 8 9-3-16 5-3 5 16-1-20 6-1 3 20 2-18 6 1-1 18 6-13 5 3-4 20-12 13-15 3z')+mark('M21 37l10-5 8 5-8 11zm0 0 18 0m-13-3 5 12 4-13')],
  ['Validator lighthouse',plate('M15 54l7-30 15-3 11 31zM18 18l13-11 13 9-4 7-20 3z')+mark('M23 28l14-3m-17 16 21-4m-15-19 9-2M8 14l8 1m29 1 13-5m-11 9 12 1')+black('M28 50v-7l6-2 2 8z')],
  ['Gas desk',plate('M9 54l1-36 7-8 25 1 1 43z')+plate('M15 17l21-1v16l-21 1z')+mark('M44 23q10-1 7 16-1 7 5 4l2-15-7-10M18 25l5-4 8 2m-12 16 14-1',2.3)],
  ['Token pawnshop',plate('M7 28l7-15 36-4 8 16-5 3-1 23-42 3V32z')+mark('M13 28l7 4 7-6 7 5 7-7 7 5 7-5M17 34l17-2-1 15-16 2zm22-2 9-1-1 19M21 18l23-2')+black('M22 38l6-2 2 5-7 2z')],
  ['Liquidity lifeboat',plate('M5 39l50-12 4 7q-8 17-30 20-16 2-24-15z')+mark('M11 39l39-9m-34 15 9-2m11-3 9-3M20 35l8-23 5-1-4 22',2)+plate('M30 15l16 8-17 5z')],
  ['Daily close',plate('M7 12l49-1-1 40-48 2z')+black('M9 15l21-1-9 19-10 8zm26-1 17 0-1 26-10-9z')+mark('M12 49l9-11m26 8-5-11M26 29l7-4 5 5m-13 8 12-2M6 56l51-2')],
  ['Vesting cliff',plate('M6 52l4-20 18-3 1-16 24-2 4 42z')+mark('M10 39l10-3m12-17 15-2m-23 22-2 8m16-19-3 12m11-13-4 17M8 22l9-5m-4-1 5-1-1 5')+black('M28 10l-2-6 6 0 1 6z')]
];
export const cuts=[...firstCuts,...entries.map(([name,svg])=>({name,svg}))];

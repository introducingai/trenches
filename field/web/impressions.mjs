import {originalGameRound,renderRecipe} from './press-versions.mjs';
import {decodeRecipe} from './original-press-v2.mjs';

// Recorded v2 review round 4e7429df-31bf-423e-9e40-f82385ffc23d.
const input={seed:2086303456731718,editionIds:[697,3106,3,852],motif:'bowl',
  brief:'Leave a place at the table for a missing regular.',rule:'Every print must show a visible seam.'};
const reading={
  billposter:'Which line do you read first? Follow the headline to the glove, then find the small bowl at the left.',
  captionist:'Look beside the speaker. Its new line interrupts the exchange before the final caption.',
  splicer:'Follow the cut from one opening in the court to the other. The two pieces belong to one face.',
  vandal:'Follow the pencil mark on the figure, then read the line below it.'
};
const byId=id=>document.getElementById(id);
const select=byId('maker');
try {
  const games=[originalGameRound(2,input),originalGameRound(3,input)];
  function compare(){
    const role=select.value;
    byId('cue').textContent=reading[role];
    for(const [i,game] of games.entries()){
      const e=game.entries.find(p=>p.role===role), img=byId(i===0?'previous':'now');
      const words=decodeRecipe(e.recipe).layers.filter(l=>l.kind==='text').map(l=>l.text);
      img.alt='Press v'+(i+2)+' · '+role+' · '+words.join(' / ');
      img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(renderRecipe(e.recipe));
    }
  }
  select.addEventListener('change',compare);compare();
} catch(err){byId('status').textContent='The prints could not be opened. '+err.message;}

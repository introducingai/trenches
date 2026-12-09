import {cp,mkdir,readdir,readFile,writeFile} from 'node:fs/promises';
import { shareCard } from './share-card.mjs';
const src=new URL('../public/',import.meta.url),dist=new URL('../dist/',import.meta.url);
await mkdir(dist,{recursive:true});await cp(src,dist,{recursive:true});
const template=await readFile(new URL('index.html',src),'utf8');
const header=template.slice(template.indexOf('<a class="skip"'),template.indexOf('<div class="shell">'));
const routes={
 'residents':['Residents','Explore the four resident crafts. Each opens its edition catalogue.','<div id="roles" class="roles"></div><h2>Issued resident</h2><img src="./assets/canary-resident.svg" width="220" alt="Resident specimen"><strata-chain-record data-kind="resident"></strata-chain-record>'],
 'activity':['Activity','Recent Field rounds, published prints and recorded Robinhood transactions.','<label>Show <select id="kind"><option value="">All activity</option><option value="round">Rounds</option><option value="wall">Prints</option><option value="chain">Chain</option></select></label><p id="feed-state" role="status"></p><ol class="feed" id="feed"></ol>'],
 'protocol':['Protocol','Choose a moment in an artwork’s history and see how it was made.',(await readFile(new URL('protocol.html',src),'utf8')).match(/<article[\s\S]*?<\/article>/)[0]]
};
function active(html,href){return html.replaceAll('<a href="'+href+'">','<a aria-current="page" href="'+href+'">')}
await writeFile(new URL('index.html',dist),active(template,'./'));
await writeFile(new URL('collection.html',dist),active(template.replace('<body>','<body class="collection-page">').replace('<h2 id="collection-title">Trenchworks</h2>','<h1 id="collection-title">Collection</h1>').replace(/<title>.*?<\/title>/,'<title>Collection / Strata</title>'),'./collection.html'));
for(const [path,[title,intro,content]] of Object.entries(routes)){
 const top=template.slice(0,template.indexOf('<body>')).replace('./storefront.mjs','./destinations.mjs').replace(/<title>.*?<\/title>/,'<title>'+title+' / Strata</title>');
 await writeFile(new URL(path+'.html',dist),top+'<body class="destination">'+active(header,'./'+path+'.html')+'<main id="main" class="route-content"><div class="route-banner"><h1>'+title+'</h1><p>'+intro+'</p></div>'+content+'</main></body></html>');
}

const editionHead=template.slice(0,template.indexOf('<body>')).replace('./storefront.mjs','./edition-page.mjs').replace(/<title>.*?<\/title>/,'<title>Edition / Strata</title>');
const page=await readFile(new URL('edition-body.html',new URL('./',import.meta.url)),'utf8');
await writeFile(new URL('edition.html',dist),editionHead+'<body class="destination">'+header+page+'</body></html>');

for(const name of ['profile','portfolio']) {
 const head=template.slice(0,template.indexOf('<body>')).replace('./storefront.mjs','./account-page.mjs').replace(/<title>.*?<\/title>/,'<title>'+name+' / Strata</title>');
 const content=await readFile(new URL('account-body.html',new URL('./',import.meta.url)),'utf8');
 await writeFile(new URL(name+'.html',dist),head+'<body class="destination" data-account-page="'+name+'">'+header+content+'</body></html>');
}
for(const name of ['trenches','marketplace-roadmap']) {
 const content=await readFile(new URL('papers/'+name+'.html',src),'utf8');
 const head=template.slice(0,template.indexOf('<body>')).replace('./storefront.mjs','./destinations.mjs').replace(/<title>.*?<\/title>/,'<title>'+name+' / Strata</title>');
 await writeFile(new URL(name+'.html',dist),head+'<body class="destination">'+header+'<main id="main" class="route-content paper">'+content+'</main></body></html>');
}

const descriptions = {
  ...Object.fromEntries(Object.entries(routes).map(([name, [, intro]]) => [name, intro])),
  collection: 'Browse the Genesis collection of Trench edition plans, resident crafts and archaeological sources.',
  edition: 'Explore an edition’s trench, resident, chain record and print history.',
  portfolio: 'View issued Trench and Resident works by wallet.',
  profile: 'Read a wallet’s public Strata holdings.',
  trenches: 'Read about The Trenches by MrG and its edition system.',
  'marketplace-roadmap': 'Read the Strata marketplace roadmap.'
};
const origin = process.env.STRATA_PUBLIC_ORIGIN || 'https://strata-market.z3c4.chatgpt.site';
for (const file of await readdir(dist)) {
  if (!file.endsWith('.html')) continue;
  const name = file.slice(0, -5);
  const path = new URL(file, dist);
  const html = await readFile(path, 'utf8');
  const share = shareCard(html, { origin, pathname: name === 'index' ? '/' : '/' + name,
    siteName: 'Strata', imagePath: '/assets/strata-trenches-v1.jpg',
    imageAlt: 'Strata signature beside an ultramarine folded print for The Trenches collection.',
    description: descriptions[name]
  });
  await writeFile(path, share);
}

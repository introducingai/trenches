import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
const src=new URL('../public/',import.meta.url),dist=new URL('../dist/',import.meta.url);
await mkdir(dist,{recursive:true});await cp(src,dist,{recursive:true});
const template=await readFile(new URL('index.html',src),'utf8');
const header=template.slice(template.indexOf('<a class="skip"'),template.indexOf('<div class="shell">'));
const routes={
 'residents':['Residents','Explore the four resident crafts. Each opens its edition catalogue.','<div id="roles" class="roles"></div><h2>Issued resident</h2><img src="./assets/canary-resident.svg" width="220" alt="Resident specimen"><strata-chain-record data-kind="resident"></strata-chain-record>'],
 'activity':['Activity','Recent Field rounds, published prints and recorded Robinhood transactions.','<label>Show <select id="kind"><option value="">All activity</option><option value="round">Rounds</option><option value="wall">Prints</option><option value="chain">Chain</option></select></label><p id="feed-state" role="status"></p><ol class="feed" id="feed"></ol>'],
 'protocol':['Protocol','Read an artwork at a particular moment in its history.',(await readFile(new URL('protocol.html',src),'utf8')).match(/<dl[\s\S]*?<\/dl>/)[0]+'<img src="./assets/captionist-0852.svg" width="260" alt="Captionist print"><p><a href="./edition.html?id=3&amp;layer=1">Inspect the witnessed section of Trench #0003</a></p>']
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

const $=s=>document.querySelector(s),names='High coat|Strap coat|Windbreaker|Jersey|White suit|Patchwork|Cowl robe|Wrap robe|Folded cape|Poncho|Tabard|Split robe|Bias robe|Stole drape'.split('|')
const cut=$('#cut'),who=$('#who'),tone=$('#tone'),neck=$('#neck'),modal=$('dialog')
names.forEach((name,j)=>cut.add(new Option(name,Object.keys(cuts)[j])))
who.add(new Option('All kin',''))
kin.forEach(k=>who.add(new Option(k,k)))
for(const bed in palettes)for(const c of 'ABC')tone.add(new Option(bed+' / '+c,bed+c))
function show(){
 $('main').replaceChildren()
 for(const [j,k] of kin.entries()){
 if(who.value&&who.value!==k)continue
 for(const garment of who.value?Object.keys(cuts):[cut.value]){
 const v=dress(bases[j],{garment,collar:neck.value||cuts[garment],bed:tone.value.slice(0,-1),colourway:tone.value.slice(-1)})
 const src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(v)
 const f=document.createElement('figure')
 f.innerHTML='<button><img alt="'+k+' '+garment+'" src="'+src+'"></button><figcaption>'+ (who.value?names[Object.keys(cuts).indexOf(garment)]:k)+'<a href="'+src+'" download="'+k+'-'+garment+'.svg">SVG ↓</a></figcaption>'
 f.firstChild.onclick=()=>{modal.firstChild.src=src;modal.showModal()}
 $('main').append(f)
 }}
}
modal.onclick=()=>modal.close()
cut.onchange=()=>{who.value='';show()}
who.onchange=tone.onchange=neck.onchange=show
$('#next').onclick=()=>{cut.selectedIndex=(cut.selectedIndex+1)%names.length;cut.onchange()}
show()

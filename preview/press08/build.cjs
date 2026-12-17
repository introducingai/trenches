const fs=require('fs'),h=fs.readFileSync('Press-07.html','utf8')
require('assert').equal(require('crypto').createHash('sha256').update(h).digest('hex'),'4fc13700975117d62a3a2bfdcf0321a831da01995cd3ab3528be0929b3ed24ed')
fs.writeFileSync('Press-08.html',h.replace('</script>',()=> '\n'+fs.readFileSync(__dirname+'/atelier.js','utf8')+'\n</script>').replace('Press 07　','Press 08　').replace('url(previousBust(id))','url(baseline(id))').replace('07 · ','08 · ').replace('06 · ','07 · ').replace('07-resident-','08-resident-').replace('06-resident-','07-resident-'))

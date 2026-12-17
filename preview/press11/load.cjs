const fs=require('fs'),assert=require('assert'),h=fs.readFileSync('Press-09.html','utf8')
assert.equal(require('crypto').createHash('sha256').update(h).digest('hex'),'dfa0a5f6dc97575cdf642c1de44127b308d82f4bab967c55296bd7491ab5839c')
const p=Function(h.split('<script>')[1].split('</script>')[0]+';return people')()
module.exports=p

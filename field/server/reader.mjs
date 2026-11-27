// Formats the bundled editorial notes. Only these trusted, checked-in files are read.
export function readingPage(note) {
  const esc=value => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const inline=value => esc(value).replace(/\[([^\]]+)\]\((https:\/\/[^\s]+)\)(?=[\s.,)]|$)/g,'<a href="$2">$1</a>').replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*([^*]+)\*/g,'<em>$1</em>').replace(/`([^`]+)`/g,'<code>$1</code>');
  const blocks=note.trim().split(/\r?\n\s*\r?\n/);
  const parts=blocks.map(block=>{
    if(block.startsWith('# ')) return '<h1>'+inline(block.slice(2))+'</h1>';
    if(block.startsWith('## ')) return '<h2>'+inline(block.slice(3))+'</h2>';
    if(block.startsWith('|')) {
      const rows=block.split('\n').filter(line=>!/^\|[\s|:-]+\|$/.test(line));
      return '<div class="table"><table>'+rows.map((line,i)=>'<tr>'+line.trim().slice(1,-1).split('|').map(col=>i ? '<td>'+inline(col.trim())+'</td>' : '<th>'+inline(col.trim())+'</th>').join('')+'</tr>').join('')+'</table></div>';
    }
    if(/^\d+\. /.test(block)) return '<ol>'+block.split('\n').map(line=>'<li>'+inline(line.replace(/^\d+\. /,''))+'</li>').join('')+'</ol>';
    return '<p>'+inline(block)+'</p>';
  });
  return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(note.split('\n')[0].slice(2))+' · The Trenches</title><style>*{box-sizing:border-box}html{background:#171b19;color:#ede9d6;font:17px/1.6 system-ui}body{max-width:840px;margin:auto;padding:36px max(5vw,22px) 72px}a{color:#f8a97b;text-underline-offset:3px}h1,h2{font-family:Georgia,serif;line-height:1.12}h1{font-size:clamp(36px,7vw,68px);margin:42px 0 16px}h2{font-size:28px;margin:36px 0 12px}p,td,li{color:#dadbcf}td,th{border-top:1px solid #454841;text-align:left;vertical-align:top;padding:10px;line-height:1.4}table{border-collapse:collapse;font-size:15px}ol{padding-left:24px}li{margin:10px 0}.table{overflow:auto}nav{font-size:15px;display:flex;flex-wrap:wrap;gap:18px}</style><nav><a href="/">Live field</a><a href="/editions">Editions</a><a href="/research">Research atlas</a><a href="/product">Product brief</a><a href="/provenance">Source record</a><a href="/materials">Stone material</a></nav><main>'+parts.join('\n')+'</main></html>';
}

const $ = id => document.getElementById(id);
const studyName = work => ({vandal:'Vandal', captionist:'Captionist',billposter:'Billposter',splicer:'Splicer'}[work.character] || 'Character');
const roundName = work => Number.isInteger(work.roundNumber) ? 'Meme Surgery round ' + work.roundNumber : 'Meme Surgery round';
const workName = work => studyName(work) + ' commission · ' + roundName(work);
const winningEntries = work => work.entries.filter(entry => entry.selected && entry.imageUrl);
const artistName = entry => [entry.artist || 'Unnamed artist',entry.resident?.replace('-', ' · ')].filter(Boolean).join(' / ');
const workArtists = work => winningEntries(work).map(artistName).join(' · ');

function timeLabel(value) {
  const date = value && new Date(value);
  return date && Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat(undefined,
    {month:'short',day:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(date) : '';
}
function setImage(img,source,alt) {
  img.alt = alt;
  if (!source) img.removeAttribute('src');
  else if (img.getAttribute('src') !== source) img.src = source;
}

export function createWallView({api,onMount}) {
  const dialog = $('wall-dialog');
  let works = [];
  let more = false;
  let pending = null;
  let olderPending = false;
  let inspected = null;
  let latest = null;
  let opening = 0;
  let cursorRevision = 0;
  let lastChecked = 0;

  function renderChamber(error) {
    const button = $('inspect-hanging');
    const thumb = $('hanging-picture');
    const winners = latest ? winningEntries(latest) : [];
    if (winners.length) {
      if (thumb.dataset.id !== String(latest.id)) {
        thumb.dataset.id = String(latest.id);
        thumb.replaceChildren(...winners.map(entry => {
          const img = document.createElement('img');
          setImage(img,entry.imageUrl,'');
          return img;
        }));
      }
      thumb.hidden = button.hidden = false;
      $('hanging-status').textContent = workName(latest) + ' · ' + (winners.length > 1 ? 'Joint winners · ' : '') + workArtists(latest);
    } else {
      thumb.replaceChildren();
      delete thumb.dataset.id;
      thumb.hidden = button.hidden = true;
      $('hanging-status').textContent = error ? 'The wall could not be reached.' : 'The first winning composition has yet to be hung here.';
    }
    $('wall-retry').hidden = !error;
  }

  function updateHistory() {
    const list = $('wall-history-list');
    const children = works.map(work => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = [workName(work),workArtists(work)].filter(Boolean).join(' · ');
      if (work.id === inspected?.id) button.setAttribute('aria-current','true');
      button.addEventListener('click',() => inspect(work.id));
      item.append(button);
      return item;
    });
    list.replaceChildren(...children);
    $('wall-history').hidden = !(works.length > 1 || more || (works.length && inspected && works[0].id !== inspected.id));
    $('wall-history-more').hidden = !more;
    $('wall-history-more').disabled = olderPending;
  }

  async function refresh(force = false) {
    if (pending || (!force && Date.now() - lastChecked < 20000)) return pending;
    lastChecked = Date.now();
    pending = (async () => {
      try {
        const data = await api('/api/wall?include=pilot');
        if (!Array.isArray(data.works)) throw new Error();
        const first = data.works;
        const previous = works;
        // Keep older pages only while the returned head still overlaps them.
        const overlap = first.some(item => previous.some(row => item.id === row.id));
        if (!overlap || !previous.length) {
          ++cursorRevision;
          works = first.slice();
          more = Boolean(data.more);
        } else {
          const ids = new Set(first.map(item => item.id));
          const older = previous.filter(row => !ids.has(row.id));
          works = [...first,...older];
          if (!older.length) more = Boolean(data.more);
        }
        const work = first[0] || null;
        if (latest?.id !== work?.id) {
          latest = work;
          const winners = latest ? winningEntries(latest) : [];
          onMount(winners.length ? {...latest, winners, imageUrl:winners[0].imageUrl, imageUrls:winners.map(entry=>entry.imageUrl),title:workName(latest)} : null);
        }
        renderChamber(false);
        if (dialog.open) updateHistory();
      } catch {
        renderChamber(true);
      } finally { pending = null; }
    })();
    return pending;
  }

  async function earlier() {
    if (!more || olderPending || !works.length) return;
    olderPending = true;
    const revision = cursorRevision;
    $('wall-history-more').disabled = true;
    $('wall-history-status').textContent = 'Loading earlier works…';
    try {
      const data = await api('/api/wall?include=pilot&before='+encodeURIComponent(works.at(-1).id));
      if (revision !== cursorRevision) return;
      if (!Array.isArray(data.works)) throw new Error();
      const ids = new Set(works.map(work => work.id));
      works.push(...data.works.filter(work => !ids.has(work.id)));
      more = Boolean(data.more);
      $('wall-history-status').textContent = '';
    } catch { $('wall-history-status').textContent = 'Earlier works could not be loaded. Try again.'; }
    finally { olderPending = false; updateHistory(); }
  }

  function showWork(work) {
    inspected = work;
    $('wall-permalink').hidden = false;
    $('wall-permalink').href = '/field#chamber-wall/' + encodeURIComponent(work.id);
    const winners = winningEntries(work);
    $('wall-title').textContent = String(work.id).startsWith('pilot-') ? 'Cut Room · pilot recording' : studyName(work) + ' commission';
    const fieldRound = work.fieldRoundAtMount ?? work.fieldRound;
    const time = timeLabel(work.settledAt || work.publishedAt);
    $('wall-caption').textContent = [roundName(work),Number.isInteger(fieldRound) ? 'Hung during field round '+fieldRound : '',
      time ? (work.settledAt ? 'Settled ' : 'Hung ') + time : ''].filter(Boolean).join(' · ');
    $('wall-prompt').hidden = !work.prompt;
    $('wall-prompt').textContent = work.prompt || '';
    $('wall-study').hidden = !['vandal','captionist','billposter','splicer'].includes(work.character);
    if (!$('wall-study').hidden) {
      const params = new URLSearchParams({character:work.character});
      if (work.fit) params.set('fit',work.fit);
      $('wall-study-link').href = (['billposter','splicer'].includes(work.character) ? '/characters#'+work.character : '/characters?' + params);
      $('wall-study-link').textContent = studyName(work) + (work.fit ? ' · '+work.fit+' fit' : '') + ' · Character study';
    }
    const plates = $('wall-plates');
    plates.hidden = !winners.length;
    plates.classList.toggle('multiple',winners.length > 1);
    plates.replaceChildren(...winners.map(entry => {
      const fig = document.createElement('figure');
      const link = document.createElement('a');
      link.href = entry.imageUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      const img = document.createElement('img');
      setImage(img,entry.imageUrl,'Open the full composition by '+artistName(entry));
      const caption = document.createElement('figcaption');
      caption.textContent = artistName(entry) + (winners.length > 1 ? ' · Joint winner' : ' · Winning composition');
      link.append(img);
      fig.append(link,caption);
      if (entry.imageSha256) {
        const details = document.createElement('details');
        const summary = document.createElement('summary');
        const digest = document.createElement('code');
        summary.textContent = entry.recipeSha256 ? 'Witnessed print · verify the file' : 'Verify the exhibited file';
        digest.textContent = 'SHA-256 ' + entry.imageSha256;
        details.className = 'wall-digest';
        details.append(summary,digest);
        if (entry.recipeUrl && entry.recipeSha256) {
          const recipe = document.createElement('a');
          recipe.href = entry.recipeUrl;
          recipe.textContent = 'View the layout recipe';
          const recipeHash = document.createElement('code');
          recipeHash.textContent = 'Recipe SHA-256 ' + entry.recipeSha256;
          details.append(recipe,recipeHash);
        }
        fig.append(details);
      }
      return fig;
    }));
    $('wall-room').hidden = !work.entries.length;
    $('wall-entries').replaceChildren(...work.entries.map(entry => {
      const item = document.createElement('li');
      if (entry.imageUrl) {
        const link = document.createElement('a');
        link.href = entry.imageUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        const img = document.createElement('img');
        img.loading = 'lazy';
        setImage(img,entry.imageUrl,'Open the submission by '+artistName(entry));
        link.append(img);
        item.append(link);
      }
      const name = document.createElement('span');
      name.textContent = artistName(entry);
      const result = document.createElement('span');
      result.textContent = entry.selected ? (work.resultType === 'tie' ? 'Joint winner' : 'Winner') : 'Submitted';
      if (Number.isFinite(entry.points)) result.textContent += ' · '+entry.points+(entry.points === 1 ? ' point' : ' points');
      item.append(name,result);
      return item;
    }));
    updateHistory();
  }

  async function inspect(id) {
    const serial = ++opening;
    if (!dialog.open) dialog.showModal();
    const known = works.find(work => String(work.id) === String(id));
    if (known) { showWork(known); return; }
    inspected = null;
    $('wall-title').textContent = 'The picture wall';
    $('wall-permalink').hidden = true;
    $('wall-caption').textContent = 'Reading the round…';
    $('wall-plates').replaceChildren();
    for (const key of ['wall-plates','wall-prompt','wall-study','wall-room','wall-history']) $(key).hidden = true;
    try {
      const {work} = await api('/api/wall/'+encodeURIComponent(id));
      if (!work || String(work.id) !== String(id)) throw new Error();
      if (serial === opening && dialog.open) showWork(work);
    } catch {
      if (serial === opening && dialog.open) {
        $('wall-caption').textContent = 'This work could not be opened.';
        updateHistory();
      }
    }
  }

  $('wall-close').addEventListener('click',() => dialog.close());
  dialog.addEventListener('close',() => { ++opening; inspected = null; $('wall-history').open = false; });
  dialog.addEventListener('click',event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  for (const id of ['inspect-hanging','hanging-picture']) $(id).addEventListener('click',() => { if (latest) inspect(latest.id); });
  $('wall-history-more').addEventListener('click',earlier);
  $('wall-retry').addEventListener('click',() => refresh(true));
  return {refresh,inspect};
}

const objects = { bowl: 'soup bowl', radio: 'field radio', chair: 'folding chair', banner: 'cloth banner' };
const verbs = { place: 'place', overprint: 'overprint', relay: 'relay' };
const past = { place: 'placed', overprint: 'overprinted', relay: 'relayed' };

function materialRecord(scene, stationId) {
  const here = scene.filter(prop => prop.slotId === stationId).sort((a, b) => b.round - a.round);
  if (!here.length) return 'The chamber floor is empty.';
  const [latest, ...others] = here;
  const motif = objects[latest.motif] ?? latest.motif;
  let result = latest.round === 0
    ? latest.author + ' left the ' + motif + ' here before the first round.'
    : latest.author + ' ' + past[latest.move] + ' the ' + motif + ' in round ' + latest.round + '.';
  if (latest.originRound < latest.round) {
    const when = latest.originRound === 0 ? 'before the first round' : 'in round ' + latest.originRound;
    result += ' It first entered the field with ' + latest.originAuthor + ' ' + when + '.';
  }
  if (others.length) result += ' The chamber also holds ' + others.map(prop => 'a ' + (objects[prop.motif] ?? prop.motif)).join(', ') + '.';
  return result;
}

function archivedProposal(recent, station) {
  for (const record of recent) {
    if (record.authorId === station.id) continue;
    const proposal = record.finalists?.find(entry => entry.authorId === station.id);
    if (proposal) {
      return 'In round ' + record.round + ', ' + station.name + ' proposed to ' + verbs[proposal.move] + ' the '
        + (objects[proposal.motif] ?? proposal.motif) + '. The round selected ' + record.author + '’s edit.';
    }
  }
  return recent.length ? 'The recent rounds contain no unselected proposal by this resident.' : 'The first round has yet to enter the archive.';
}

// The register reads the live projection. It never infers a proposal from a prop’s current owner.
export function chamberRecord(state, stationId) {
  const station = state?.roster?.find(resident => resident.id === stationId);
  if (!station) return {title: 'Chamber register', status: 'Select a resident to read their chamber.', material: '', margin: ''};
  const status = station.active ? 'Performing in round ' + state.round + '.' : 'This resident is resting.';
  const change = station.active === station.nextActive ? '' : station.nextActive ? ' Joins next round.' : ' Rests next round.';
  return {
    title: station.name + '’s chamber',
    status: status + change,
    material: materialRecord(state.scene ?? [], station.id),
    margin: archivedProposal(state.recent ?? [], station)
  };
}

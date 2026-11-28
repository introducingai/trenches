import { edition } from '../../field/web/edition.mjs';
import { trenchPlate } from '../../field/web/pair-profile.mjs';
import { composePlate } from '../../field/web/resident-plates.mjs';

// Recreate the fixed November 27 bench specimen, including its original attribute
// order. The independent Pair Press catalogue uses residentBirth(3).seed instead.
export function pilotArtwork() {
  const trench = edition(3,1);
  const resident = composePlate('billposter', 3);
  return {
    plan: trenchPlate(3,1).svg,
    resident: resident.svg,
    trenchAttributes: [
      ['Form',trench.form], ['Study',trench.evidence.site], ['Stone',trench.stone],
      ['Resident','Billposter'], ['Tool','Paste brush'], ['Studio fitting',trench.module],
      ['Fitting units',trench.pieces], ['Cut width',trench.width], ['Cut depth below datum',trench.depth],
    ].map(([trait_type,value])=>({trait_type,value})),
    residentAttributes: resident.attributes,
  };
}

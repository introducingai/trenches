// Local operator queue. Only a pinned, read-only chain witness importer writes
// rows here. HTTP clients never submit witnesses. A consumed auction survives
// press ballot expiry, cleanup and process restarts.
export function localSponsors(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS supply_settlements (
    seq INTEGER PRIMARY KEY AUTOINCREMENT,
    chain TEXT NOT NULL, deployment TEXT NOT NULL, auction TEXT NOT NULL,
    tx TEXT NOT NULL, log_index INTEGER NOT NULL, witness TEXT NOT NULL,
    game TEXT UNIQUE,
    UNIQUE(chain,deployment,auction), UNIQUE(chain,tx,log_index)
  )`);
  const add=db.prepare('INSERT INTO supply_settlements(chain,deployment,auction,tx,log_index,witness) VALUES(?,?,?,?,?,?) ON CONFLICT DO NOTHING');
  const existing=db.prepare('SELECT witness,game FROM supply_settlements WHERE chain=? AND deployment=? AND auction=?');
  const next=db.prepare('SELECT witness FROM supply_settlements WHERE game IS NULL ORDER BY seq LIMIT 1');
  const take=db.prepare('UPDATE supply_settlements SET game=? WHERE chain=? AND deployment=? AND auction=? AND witness=? AND game IS NULL');
  return {
    enqueue(witness) {
      const key=[witness.chainId,witness.contract,witness.auctionRound];
      add.run(...key,witness.transactionHash,witness.logIndex,JSON.stringify(witness));
      const stored=existing.get(...key);
      if(!stored)throw Error('A different auction already used this settlement event.');
      const old=JSON.parse(stored.witness);
      if(old.blockHash!==witness.blockHash||old.transactionHash!==witness.transactionHash||old.logIndex!==witness.logIndex)
        throw Error('The auction already has a different recorded settlement.');
      return {witness:old,pressRoundId:stored.game??null};
    },
    next() {
      const head=next.get();
      return head?JSON.parse(head.witness):null;
    },
    open(witness,row) {
      const game=JSON.parse(row.round),attached=game.sponsorship;
      if(!attached || ![2,3,4].includes(game.version) || game.brief!==witness.brief ||
        JSON.stringify(attached)!==JSON.stringify({...witness,pressRoundId:row.id}))
        throw Error('The commissioned round differs from the verified auction.');
      db.exec('BEGIN IMMEDIATE');
      try {
        const reserved=take.run(row.id,witness.chainId,witness.contract,witness.auctionRound,JSON.stringify(witness));
        if(!reserved.changes){db.exec('ROLLBACK');return false;}
        db.prepare('INSERT INTO press_games(id,capability,opened,round) VALUES(?,?,?,?)')
          .run(row.id,row.capability,row.opened,row.round);
        db.exec('COMMIT');return true;
      }catch(error){
        db.exec('ROLLBACK');throw error;
      }
    }
  };
}

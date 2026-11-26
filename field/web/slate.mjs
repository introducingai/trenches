// Five places on each slate correspond to the last five settled rounds,
// oldest at the left. The flags come from the same archived finalists as the register.
export function slateRounds(recent, residentId) {
  const rows = (recent || []).slice(0,5).reverse().map(round => {
    if (round.authorId === residentId) return 'selected';
    return round.finalists?.some(entry => entry.authorId === residentId) ? 'proposed' : 'absent';
  });
  return [...Array(5 - rows.length).fill('absent'), ...rows];
}

export function addSlates(mesh, state, triangle) {
  for (const s of mesh.stations) {
    const stakes = slateRounds(state?.recent, s.id);
    // A tilted, freestanding slate on the left end of the sitting board.
    const world = (u,v,d) => [
      s.wallX+s.tx*(u-.117)+s.nx*(.187+.17*v-d),
      s.y+.192+v,
      s.wallZ+s.tz*(u-.117)+s.nz*(.187+.17*v-d)
    ];
    const quad = (p, color, mat) => {
      // Face the passage regardless of which bank contains the chamber.
      if (s.tx*s.nz-s.tz*s.nx > 0) p.reverse();
      triangle(p[0],p[1],p[2],color,mat);
      triangle(p[0],p[2],p[3],color,mat);
    };
    quad([world(-.115,0,0),world(.115,0,0),world(.115,.117,0),world(-.115,.117,0)],[.29,.27,.234],5);
    for (let j=0;j<stakes.length;j++) {
      const mark=stakes[j];
      if(mark==='absent')continue;
      const x=(j-2)*.041;
      const color=mark==='selected' ? [.92,.79,.53] : [.62,.36,.22];
      const length=mark==='selected' ? .072 : .054;
      quad([world(x-.004,.022,.002),world(x+.004,.022,.002),world(x+.015,.022+length,.002),world(x+.005,.022+length,.002)],color,5);
    }
  }
}

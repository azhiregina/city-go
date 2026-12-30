const streets = Array.from({length:25},(_,point)=>
  [point-5,point+5,point-1,point+1].filter(other=>other>=0 && other<25 &&
    (Math.abs(point-other)===5 || Math.floor(point/5)===Math.floor(other/5))));

function opening(round){
  const pairs = [
    [[6,11,17,18],[7,8,13,16]],
    [[5,6,12,18],[8,11,13,19]],
    [[6,10,16,17],[7,8,12,14]]
  ];
  const board = Array(25).fill(0);
  pairs[round%pairs.length].forEach((team,index)=>team.forEach(point=>{
    const row = Math.floor(point/5), column = point%5;
    board[Math.floor(round/3)%2 ? row*5+4-column : point] = index+1;
  }));
  return board;
}

function cluster(board,start){
  const members = new Set([start]), exits = new Set();
  for(const point of members){
    for(const near of streets[point]){
      if(!board[near]) exits.add(near);
      else if(board[near]===board[start]) members.add(near);
    }
  }
  return {team:board[start],members,exits};
}

function groups(board){
  const seen = new Set(), result = [];
  board.forEach((team,point)=>{
    if(!team || seen.has(point)) return;
    const unit = cluster(board,point);
    result.push(unit);
    for(const member of unit.members) seen.add(member);
  });
  return result;
}

function tryMove(board,point,team){
  if(board[point]) return null;
  const next = board.slice(), taken = [];
  next[point] = team;
  for(const near of streets[point]){
    if(next[near]!==3-team) continue;
    const enemy = cluster(next,near);
    if(enemy.exits.size===0){
      for(const member of enemy.members){next[member]=0; taken.push(member)}
    }
  }
  if(!cluster(next,point).exits.size) return null;
  return {point,team,next,taken};
}

function options(board,team){
  return board.map((_,point)=>tryMove(board,point,team)).filter(Boolean);
}

function value(move){
  if(move.taken.length) return 100000+move.taken.length;
  let score = 0;
  for(const unit of groups(move.next)){
    const air = unit.exits.size;
    if(unit.team===2) score -= air===1 ? 2000 : air===2 ? 10 : 0;
    else score += air===1 ? 45 : air===2 ? 8 : 0;
  }
  return score+streets[move.point].length;
}

function reply(board){
  return options(board,2).sort((left,right)=>value(right)-value(left))[0];
}

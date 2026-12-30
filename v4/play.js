const byId = id=>document.getElementById(id);
const paint = document.querySelector('canvas').getContext('2d');
const names = ['','大小姐','阿智'];
const wins = [0,0,0];
let round = -1, board, turn, timer, frame, sound = true, audio;
const cells = streets.map((_,point)=>{
  const cell = document.createElement('button');
  cell.onclick = ()=>{
    if(turn!==1 || board[point]) return;
    unlock();
    const move = tryMove(board,point,1);
    if(move) commit(move);
    else {
      cell.animate([{translate:'-4px'},{translate:'4px'},{translate:'0'}],{duration:120,iterations:2});
      announce('此处无路可退',1);
      tone(115,60,.15);
    }
  };
  byId('cells').append(cell);
  return cell;
});

function unlock(){
  const Engine = window.AudioContext || window.webkitAudioContext;
  if(!sound || !Engine) return;
  audio ??= new Engine();
  if(audio.state==='suspended') audio.resume();
}
function tone(high,low,length,delay=0,volume=.2){
  if(!audio || !sound) return;
  const voice = audio.createOscillator(), gain = audio.createGain(), start = audio.currentTime+delay;
  voice.frequency.setValueAtTime(high,start);
  voice.frequency.exponentialRampToValueAtTime(low,start+length*.55);
  gain.gain.setValueAtTime(volume,start);
  gain.gain.exponentialRampToValueAtTime(.0001,start+length);
  voice.connect(gain).connect(audio.destination);
  voice.start(start);
  voice.stop(start+length);
}
function wind(){
  if(!sound || !audio) return;
  const source=audio.createBufferSource(), filter=audio.createBiquadFilter(), gain=audio.createGain();
  source.buffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*.6),audio.sampleRate);
  const data=source.buffer.getChannelData(0);
  for(let index=0;index<data.length;index++) data[index]=Math.random()*2-1;
  const now=audio.currentTime;
  filter.type='bandpass';
  filter.frequency.setValueAtTime(2100,now);
  filter.frequency.exponentialRampToValueAtTime(330,now+.58);
  gain.gain.setValueAtTime(.01,now);
  gain.gain.linearRampToValueAtTime(.43,now+.11);
  gain.gain.exponentialRampToValueAtTime(.001,now+.6);
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start();
}
byId('sound').onclick=()=>{
  sound=!sound;
  if(!sound) audio?.suspend();
  unlock();
  byId('sound').textContent=sound?'声音开':'已静音';
  tone(660,520,.18);
};

function scatter(move){
  const colors=['#fffbe0','#ffbc37','#b15a20',move.team===1?'#167ccf':'#9223bf'];
  const bounds=paint.canvas.getBoundingClientRect();
  const grains=move.taken.flatMap(point=>{
    const rect=cells[point].getBoundingClientRect();
    const left=(rect.left+rect.width/2-bounds.left)*1000/bounds.width;
    const top=(rect.top+rect.height*.4-bounds.top)*1000/bounds.height;
    return Array.from({length:140},()=>({left,top,dx:360*Math.random()-180,dy:320*Math.random()-215,
      size:4+Math.random()*10,color:colors[Math.floor(Math.random()*4)]}));
  });
  const start=performance.now();
  function sweep(now){
    const elapsed=Math.max(0,(now-start)/600);
    paint.clearRect(0,0,1000,1000);
    if(elapsed>=1) return;
    paint.globalAlpha=Math.min(1,2-2*elapsed);
    for(const grain of grains){
      const drift=elapsed*elapsed*(grain.left>500?-240:240);
      paint.fillStyle=grain.color;
      paint.fillRect(grain.left+grain.dx*Math.sqrt(elapsed)+drift,grain.top+grain.dy*Math.sqrt(elapsed)+90*elapsed*elapsed,grain.size,grain.size*.7);
    }
    frame=requestAnimationFrame(sweep);
  }
  frame=requestAnimationFrame(sweep);
  tone(235,48,.52,0,.55);
  tone(154,51,.4,.18,.35);
  wind();
}

function draw(move){
  const danger=new Set();
  for(const group of groups(board)){
    if(!move?.taken.length && group.exits.size===1) for(const member of group.members) danger.add(member);
  }
  cells.forEach((cell,point)=>{
    const lost=move?.taken.includes(point);
    const team=lost?3-move.team:board[point];
    const latest=move?.point===point;
    cell.className=['spot',team?'unit':'',team===2?'blue':'',danger.has(point)?'danger':'',latest?'latest':''].join(' ');
    cell.setAttribute('aria-label',`${Math.floor(point/5)+1}行${point%5+1}列 ${names[board[point]]||'空街口'}`);
    const road=(dir,next)=>`<i class="street ${dir} ${board[point] && board[next]===team?'join':''}"></i>`;
    cell.innerHTML=(point%5!==4?road('row',point+1):'')+(point<20?road('col',point+5):'')+'<i class="pad"></i>';
    if(!team) return;
    const image=`<img draggable="false" alt="" src="assets/piece_${team===1?'daxiaojie':'azhi'}.png">`;
    cell.insertAdjacentHTML('beforeend',`<span class="body ${latest?'arrive':''} ${lost?'lost':''}"><span class="doll" style="--offset:${-point*.27}s">${image}${image}</span></span>`);
  });
  byId('score').textContent=`${wins[1]} : ${wins[2]}`;
}
function announce(text,team){
  byId('status').textContent=text;
  byId('status').dataset.turn=team;
}
function advance(team,passed=false){
  if(!options(board,team).length){
    if(!passed) return advance(3-team,true);
    turn=0;
    announce('两军相持 · 平局',1);
    byId('again').textContent='再来一局';
    return;
  }
  turn=team;
  announce((passed?'对方无路 · ':'')+(team===1?'轮到你了':'阿智出阵'),team);
  if(team===2) timer=setTimeout(()=>commit(reply(board)),820);
}
function commit(move){
  board=move.next;
  turn=0;
  tone(move.team===1?720:480,165,.15,.08);
  if(move.taken.length) wins[move.team]++;
  draw(move);
  if(!move.taken.length){
    timer=setTimeout(()=>advance(3-move.team),180);
    return;
  }
  announce(`${names[move.team]}胜 · 围掉 ${move.taken.length} 人`,move.team);
  byId('again').textContent='再来一局';
  scatter(move);
  timer=setTimeout(()=>{
    for(const point of move.taken){
      cells[point].className='spot';
      cells[point].querySelector('.body').remove();
    }
  },600);
}
function restart(){
  clearTimeout(timer);
  cancelAnimationFrame(frame);
  paint.clearRect(0,0,1000,1000);
  board=opening(++round);
  byId('round').textContent=`第${round+1}局`;
  byId('again').textContent='换阵重开';
  draw();
  advance(1);
}
byId('again').onclick=restart;
restart();

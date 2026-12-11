'use strict';
function winner(a,b){return (a===b)?0:((a-b+3)%3===1?1:2)}
function batch(a,b){
 let balance=0;
 for(let i=0;i<3;i++) {const w=winner(a[i],b[i]);balance+=(w===1?1:w===2?-1:0)*(i===1?2:1)}
 return balance===0?0:balance>0?1:2;
}
if(typeof module!=='undefined')module.exports={winner,batch};
if(typeof document!=='undefined'){
 const $=id=>document.getElementById(id), moves=[...document.querySelectorAll('[data-move]')];
 const lanes=[...document.querySelectorAll('[data-lane]')], laneNames=['West','Core ×2','East'], names=['Strike','Ward','Feint'];
 let mode='solo', phase, chosen, lane, first, echo, round, score, rounds, outcome;
 function empty(){chosen=[null,null,null];lane=0}
 function random3(){const x=new Uint8Array(1);do{crypto.getRandomValues(x)}while(x[0]>=255);return x[0]%3}
 function newRound(){empty();first=null;echo=mode==='solo'?Array.from({length:3},random3):null;phase='pick1'}
 function reset(next=mode){mode=next;round=1;score=[0,0];rounds=[];newRound();render()}
 function render(){
  const rival=mode==='solo'?'Echo':'Player 2', pick=phase==='pick1'||phase==='pick2';
  $('solo').setAttribute('aria-pressed',mode==='solo');$('local').setAttribute('aria-pressed',mode==='local');
  $('p1score').textContent=score[0];$('p2score').textContent=score[1];$('rival').textContent=rival;
  $('phase').textContent=phase==='over'?'Match complete':'Round '+round;
  const copy={pick1:[mode==='solo'?'Choose your move':'Player 1, choose your move',mode==='solo'?'Echo has already locked all three moves.':'Keep your choice to yourself.','Lock lineup'],handoff:['Pass to Player 2','Player 1’s lineup is locked and hidden on this screen.','Ready, Player 2'],pick2:['Player 2, choose your move','Player 1 cannot change their lineup now.','Lock and resolve'],result:[outcome===0?'Draw':outcome===1?'Player 1 wins the round':rival+' wins the round','Only the result is shown. Moves stay hidden on the ledger.','Next round'],over:[score[0]===3?'Player 1 wins the duel':rival+' wins the duel','Final score: '+score.join('–'),'Play again']};
  const [title,hint,label]=copy[phase];$('title').textContent=title;$('hint').textContent=pick?hint+' Choose one move per lane.':hint;$('action').textContent=label;
  $('moves').hidden=$('lanes').hidden=!pick;$('action').disabled=pick&&chosen.includes(null);
  for(const [i,el] of lanes.entries()){el.textContent=laneNames[i]+(pick&&chosen[i]!==null?' · '+names[chosen[i]]:'');el.setAttribute('aria-pressed',String(pick&&lane===i))}
  for(const m of moves)m.setAttribute('aria-pressed',String(pick&&Number(m.dataset.move)===chosen[lane]));
  $('history').replaceChildren(...(rounds.length?rounds.map((res,i)=>{const li=document.createElement('li');li.textContent='Round '+(i+1)+': '+(res===0?'Draw':res===1?'Player 1 won':rival+' won');return li}):[Object.assign(document.createElement('li'),{textContent:'No completed rounds yet.',className:'muted'})]));
 }
 function resolve(a,b){outcome=batch(a,b);rounds.push(outcome);if(outcome)score[outcome-1]++;empty();first=echo=null;phase=score.includes(3)?'over':'result'}
 for(const [i,l] of lanes.entries())l.addEventListener('click',()=>{lane=i;render()});
 for(const m of moves)m.addEventListener('click',()=>{chosen[lane]=Number(m.dataset.move);const next=chosen.findIndex(x=>x===null);if(next>=0)lane=next;render()});
 $('solo').onclick=()=>{if(mode!=='solo')reset('solo')};$('local').onclick=()=>{if(mode!=='local')reset('local')};$('reset').onclick=()=>reset();
 $('action').onclick=()=>{
  if(phase==='pick1'&&!chosen.includes(null)){if(mode==='solo')resolve(chosen,echo);else{first=[...chosen];empty();phase='handoff'}}
  else if(phase==='handoff'){phase='pick2'}
  else if(phase==='pick2'&&!chosen.includes(null))resolve(first,chosen);
  else if(phase==='result'){round++;newRound()}
  else if(phase==='over')reset();
  render();if($('action').disabled)moves[0].focus();
 };
 reset();
}

// 🎄 Adventskalender mit Henry. Jeden Tag ein Türchen: Bonuspunkte + Bild.
import { ADVENT_DAYS, ADVENT_ORDER, adventLoad, adventLocal, adventOpen, adventToday, henryImg } from '../core/advent.js';
import { useEffect, useState } from '../core/react.js';

var CSS = [
  '@keyframes advShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-5px) rotate(-2deg)}40%{transform:translateX(5px) rotate(2deg)}60%{transform:translateX(-4px)}80%{transform:translateX(4px)}}',
  '@keyframes advDoor{0%{transform:perspective(700px) rotateY(0)}100%{transform:perspective(700px) rotateY(-110deg)}}',
  '@keyframes advPop{0%{transform:scale(.4);opacity:0}70%{transform:scale(1.06);opacity:1}100%{transform:scale(1)}}',
  '@keyframes advFall{0%{transform:translateY(-10vh)}100%{transform:translateY(110vh)}}',
  '@keyframes advGlow{0%,100%{box-shadow:0 0 0 2px #fde68a,0 0 12px 2px rgba(253,230,138,.6)}50%{box-shadow:0 0 0 3px #fbbf24,0 0 22px 6px rgba(251,191,36,.8)}}',
].join('\n');

var DOOR_COLORS = ['#b91c1c','#166534','#9a3412','#1e3a8a','#7c2d12','#065f46'];

function Snow(){
  var flakes = [];
  for(var i=0;i<18;i++){
    flakes.push(<div key={i} style={{position:'absolute', top:0, left:((i*53)%100)+'%', color:'rgba(255,255,255,0.75)', fontSize:8+(i%4)*3,
      animation:'advFall '+(7+(i%5)*2)+'s linear '+(-(i*1.3))+'s infinite', pointerEvents:'none'}}>❄</div>);
  }
  return <div style={{position:'fixed', inset:0, overflow:'hidden', pointerEvents:'none', zIndex:0}}>{flakes}</div>;
}

function AdventApp({ player, onUpdateScore, onExit }){
  var pid = player && player.id;
  var today = adventToday();
  var [opened, setOpened] = useState(function(){ return adventLocal(pid); });
  var [shake, setShake] = useState(0);
  var [hint, setHint] = useState('');
  var [show, setShow] = useState(null);   // {day, pts, fresh}
  var [busy, setBusy] = useState(0);

  useEffect(function(){ adventLoad(pid).then(setOpened); }, [pid]);

  function tap(day){
    if(busy) return;
    if(day > today){
      setShake(day); setTimeout(function(){ setShake(0); }, 500);
      var n = day - today;
      setHint(n===1 ? 'Türchen '+day+' geht morgen auf 🐾' : 'Noch '+n+' Mal schlafen bis Türchen '+day+' 🐾');
      return;
    }
    if(opened[day]){ setShow({day:day, pts:ADVENT_DAYS[day].pts, fresh:false}); return; }
    setBusy(day);
    var img = new Image(); img.src = henryImg(day); // schon mal laden, während die Tür aufgeht
    adventOpen(pid, day).then(function(res){
      if(!res){ setBusy(0); return; }
      setTimeout(function(){
        setOpened(res.opened); setBusy(0);
        if(res.pts>0 && onUpdateScore) onUpdateScore(res.pts);
        setShow({day:day, pts:ADVENT_DAYS[day].pts, fresh:res.pts>0});
      }, 650);
    });
  }

  var count = Object.keys(opened).length;
  var total = 0; Object.keys(opened).forEach(function(k){ total += (ADVENT_DAYS[+k]||{pts:0}).pts; });

  return <div style={{maxWidth:480, margin:'0 auto', minHeight:'100vh', position:'relative', background:'linear-gradient(180deg,#0b1d3a 0%,#132c54 55%,#1d3b6b 100%)'}}>
    <style>{CSS}</style>
    <Snow/>
    <div style={{position:'sticky', top:0, zIndex:50, background:'linear-gradient(135deg,#991b1b,#7f1d1d)', padding:'12px 14px', display:'flex', alignItems:'center', gap:10, boxShadow:'0 2px 10px rgba(0,0,0,0.3)'}}>
      <button onClick={onExit} style={{background:'rgba(255,255,255,0.2)', border:'none', color:'white', padding:'5px 10px', borderRadius:8, cursor:'pointer', fontSize:14, touchAction:'manipulation'}}>←</button>
      <div style={{flex:1}}>
        <div style={{fontWeight:'bold', fontSize:15, color:'white'}}>🎄 Henrys Adventskalender</div>
        <div style={{fontSize:10.5, color:'rgba(255,255,255,0.8)'}}>{count} von 24 offen · {total} Bonuspunkte gesammelt</div>
      </div>
      <div style={{fontSize:12, color:'white', fontWeight:'bold'}}>{player&&(player.total_score||0)} Pkt</div>
    </div>

    <div style={{position:'relative', zIndex:1, padding:'12px 10px 30px'}}>
      <div style={{textAlign:'center', color:'#fde68a', fontSize:13, margin:'4px 0 12px', minHeight:18}}>
        {hint || (opened[today] ? 'Heute schon aufgemacht – morgen wartet Henry wieder! 🐶' : 'Türchen '+today+' wartet auf dich! ✨')}
      </div>
      <div style={{display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:8}}>
        {ADVENT_ORDER.map(function(day, i){
          var isOpen = !!opened[day], isToday = day===today && !isOpen, locked = day>today;
          var col = DOOR_COLORS[i % DOOR_COLORS.length];
          return <button key={day} data-door={day} onClick={function(){ tap(day); }}
            style={{position:'relative', aspectRatio:'1', padding:0, border:'none', borderRadius:10, cursor:'pointer', touchAction:'manipulation', overflow:'hidden',
              background: isOpen ? '#fff7ed' : 'transparent',
              animation: shake===day ? 'advShake .45s' : isToday ? 'advGlow 1.6s ease-in-out infinite' : 'none'}}>
            {isOpen
              ? <img src={henryImg(day)} alt={'Henry Tag '+day} loading="lazy" style={{width:'100%', height:'100%', objectFit:'cover', display:'block'}}/>
              : <div style={{position:'absolute', inset:0, background:'linear-gradient(145deg,'+col+','+col+'cc)', border:'2px dashed rgba(253,230,138,0.55)', borderRadius:10,
                  display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', transformOrigin:'left center',
                  animation: busy===day ? 'advDoor .65s ease-in forwards' : 'none', opacity: locked ? 0.72 : 1}}>
                  <span style={{fontSize:26, fontWeight:900, color:'#fde68a', textShadow:'0 2px 3px rgba(0,0,0,0.45)', fontFamily:'Georgia,serif'}}>{day}</span>
                  {locked && <span style={{fontSize:11, marginTop:-2}}>🔒</span>}
                  {isToday && <span style={{fontSize:11, marginTop:-2}}>✨</span>}
                </div>}
            {isOpen && <span style={{position:'absolute', top:3, left:4, fontSize:11, fontWeight:'bold', color:'white', background:'rgba(0,0,0,0.45)', borderRadius:6, padding:'0 5px'}}>{day}</span>}
          </button>;
        })}
      </div>
      <div style={{textAlign:'center', color:'rgba(255,255,255,0.6)', fontSize:11, marginTop:14}}>Verpasste Türchen kannst du nachholen. 🐾</div>
    </div>

    {show && <div onClick={function(){ setShow(null); setHint(''); }} style={{position:'fixed', inset:0, zIndex:300, background:'rgba(0,0,0,0.6)', display:'flex', alignItems:'center', justifyContent:'center', padding:16}}>
      <div onClick={function(e){ e.stopPropagation(); }} style={{background:'white', borderRadius:20, padding:14, width:'100%', maxWidth:380, textAlign:'center', animation:'advPop .45s ease-out', boxShadow:'0 10px 40px rgba(0,0,0,0.5)'}}>
        <div style={{fontWeight:'bold', fontSize:16, color:'#991b1b', marginBottom:8}}>🎁 {show.day}. Dezember</div>
        <img src={henryImg(show.day)} alt={'Henry Tag '+show.day} style={{width:'100%', borderRadius:14, display:'block', aspectRatio:'1', objectFit:'cover', background:'#fef3c7'}}/>
        <div style={{fontSize:14, color:'#374151', margin:'12px 4px 8px', lineHeight:1.4}}>{ADVENT_DAYS[show.day].txt}</div>
        <div data-advent-pts="1" style={{display:'inline-block', fontWeight:'bold', fontSize:show.fresh?20:13, color:show.fresh?'#15803d':'#6b7280', background:show.fresh?'#dcfce7':'#f3f4f6', borderRadius:12, padding:'6px 14px', marginBottom:10}}>
          {show.fresh ? '+'+show.pts+' Punkte! ⭐' : show.pts+' Punkte gab es dafür'}
        </div>
        <button onClick={function(){ setShow(null); setHint(''); }} style={{display:'block', width:'100%', padding:'11px', border:'none', borderRadius:12, background:'#991b1b', color:'white', fontWeight:'bold', fontSize:14, cursor:'pointer', touchAction:'manipulation'}}>Schließen</button>
      </div>
    </div>}
  </div>;
}

export { AdventApp };

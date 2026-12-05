// NaWi — Abläufe in Bewegung: die Bilder der Arbeitsblätter als Animation.
//
//   🫁 Atmung        Bauch-, Brust- oder beide Atmungen: Zwerchfell senkt sich,
//                    Rippen heben sich, Lunge wird größer, Luft strömt ein/aus
//   🔄 Gasaustausch  O₂ wandert ins Blut, CO₂ ins Lungenbläschen
//   ❤️ Herzschlag    Vorhöfe → Kammern → Arterien, Klappen öffnen und schließen
//   🔁 Kreislauf     Eri fährt einmal durch Lungen- und Körperkreislauf
//
// Jede Animation ist eine reine Funktion der Zeit f (0–1 im Zyklus). Darum
// lässt sie sich anhalten, verlangsamen und mit dem Regler Schritt für Schritt
// durchgehen; die Ablauf-Liste darunter markiert den Schritt, der gerade läuft.
import { useEffect, useRef, useState } from '../core/react.js';
import { BtnStyle, G100, G200, G400, G500, G600, G700, G900 } from '../core/theme.js';
import { BreathArt, CirculationArt, GasArt, HeartArt } from './navi-figures.jsx';

var C1 = '#be123c', C2 = '#7f1d1d';
var BLUE_D = '#1e3a8a', RED_D = '#7f1d1d';

function ease(x){ return x<=0 ? 0 : x>=1 ? 1 : x*x*(3-2*x); }
function bump(f, a, b){ if(f<=a || f>=b) return 0; return Math.sin(Math.PI*(f-a)/(b-a)); }
function win(f, a, b){ return ease((f-a)/(b-a)); }
function mix(c1, c2, t){
  var a = [1,3,5].map(function(i){ return parseInt(c1.substr(i,2),16); });
  var b = [1,3,5].map(function(i){ return parseInt(c2.substr(i,2),16); });
  return 'rgb('+a.map(function(v,i){ return Math.round(v+(b[i]-v)*t); }).join(',')+')';
}

// Punkt auf einem Linienzug bei Anteil s (0–1), nach Länge verteilt.
var lenCache = new WeakMap();
function along(pts, s){
  var c = lenCache.get(pts);
  if(!c){
    c = [0];
    for(var i=1;i<pts.length;i++) c.push(c[i-1]+Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]));
    lenCache.set(pts, c);
  }
  var L = c[c.length-1]*Math.max(0, Math.min(1, s));
  for(var k=1;k<c.length;k++) if(c[k]>=L){
    var t = (L-c[k-1])/((c[k]-c[k-1])||1);
    return [pts[k-1][0]+(pts[k][0]-pts[k-1][0])*t, pts[k-1][1]+(pts[k][1]-pts[k-1][1])*t];
  }
  return pts[pts.length-1];
}

// Zeit-Schleife: t läuft in Sekunden, slow halbiert das Tempo.
function useLoop(){
  var [t, setT] = useState(0);
  var [playing, setPlaying] = useState(true);
  var [slow, setSlow] = useState(false);
  var st = useRef({t:0, playing:true, slow:false});
  st.current.playing = playing; st.current.slow = slow;
  useEffect(function(){
    var raf, last = performance.now();
    function step(now){
      var dt = Math.min(0.05, (now-last)/1000); last = now;
      if(st.current.playing){ st.current.t += dt*(st.current.slow?0.45:1); setT(st.current.t); }
      raf = requestAnimationFrame(step);
    }
    raf = requestAnimationFrame(step);
    return function(){ cancelAnimationFrame(raf); };
  }, []);
  function seek(v){ st.current.t = v; setT(v); }
  return {t:t, playing:playing, setPlaying:setPlaying, slow:slow, setSlow:setSlow, seek:seek};
}

// Steuerleiste + Ablauf-Liste (gemeinsam für alle Animationen).
function Player({ loop, dur, steps, children }){
  var f = (loop.t % dur)/dur;
  var cycle = Math.floor(loop.t/dur);
  var cur = steps.filter(function(s){ return f>=s.from && f<s.to; })[0] || steps[0];
  return <div>
    {children(f, cycle)}
    <div style={{background:'white', borderRadius:14, border:'2px solid '+(cur.c||C1), padding:'10px 12px', margin:'8px 0', minHeight:64}}>
      {cur.head&&<div style={{fontWeight:900, fontSize:14, color:cur.c||C1, marginBottom:2}}>{cur.head}</div>}
      <div data-anim-step={steps.indexOf(cur)} style={{fontSize:15, color:G900, lineHeight:1.45, fontWeight:'bold'}}>{cur.text}</div>
    </div>
    <div style={{display:'flex', gap:8, alignItems:'center', marginBottom:8}}>
      <button data-anim-play onClick={function(){ loop.setPlaying(!loop.playing); }} style={BtnStyle(C1,'white',{padding:'10px 14px', fontSize:15, minWidth:52})}>{loop.playing?'⏸':'▶'}</button>
      <input type="range" min="0" max="1000" value={Math.round(f*1000)} aria-label="Ablauf"
        onChange={function(e){ loop.setPlaying(false); loop.seek(cycle*dur + (+e.target.value/1000)*dur*0.9999); }}
        style={{flex:1, accentColor:C1}}/>
      <button onClick={function(){ loop.setSlow(!loop.slow); }} style={BtnStyle(loop.slow?'#fef3c7':G100, loop.slow?'#92400e':G600,{padding:'10px 10px', fontSize:13})}>{loop.slow?'🐢 langsam':'🐇 normal'}</button>
    </div>
    <div style={{background:'white', borderRadius:14, border:'1px solid '+G200, padding:'8px 10px'}}>
      <div style={{fontSize:12, fontWeight:'bold', color:G500, marginBottom:4}}>Der Ablauf — antippen springt zum Schritt</div>
      {steps.map(function(s, i){
        var on = s===cur;
        return <div key={i}>
          {s.head&&(i===0||steps[i-1].head!==s.head)&&<div style={{fontSize:11.5, fontWeight:900, color:s.c||C1, marginTop:i?6:0}}>{s.head}</div>}
          <button onClick={function(){ loop.setPlaying(false); loop.seek(cycle*dur + (s.from+(s.to-s.from)*0.5)*dur); }}
            style={{display:'flex', gap:8, width:'100%', textAlign:'left', border:'none', borderRadius:8, padding:'5px 6px', margin:'1px 0', cursor:'pointer', touchAction:'manipulation',
              background:on?'#ffe4e6':'transparent', color:on?C2:G700, fontWeight:on?'bold':'normal', fontSize:12.5, lineHeight:1.4}}>
            <span style={{width:18, height:18, borderRadius:9, flexShrink:0, background:on?C1:G200, color:on?'white':G600, fontSize:10.5, display:'flex', alignItems:'center', justifyContent:'center'}}>{i+1}</span>
            <span>{s.text}</span>
          </button>
        </div>;
      })}
    </div>
  </div>;
}

// ─── Atmung ──────────────────────────────────────────────────────────────────
var BREATH_DUR = 7;
var IN = '⬇️ Einatmen', OUT = '⬆️ Ausatmen', CI = '#0e7490', CO = '#9a3412';
function breathSteps(mode){
  var ein, aus;
  if(mode==='bauch'){
    ein = ['Das Zwerchfell zieht sich zusammen, senkt sich ab und wird flacher.',
      'Die Bauchorgane werden nach unten geschoben — der Bauch wölbt sich vor.',
      'Der Brustraum wird größer, die Lunge dehnt sich nach unten aus.',
      'Unterdruck in der Lunge — Luft strömt hinein.'];
    aus = ['Das Zwerchfell entspannt sich und wölbt sich wieder nach oben.',
      'Der Brustraum wird kleiner, die Lunge wird wieder kleiner.',
      'Überdruck in der Lunge — Luft strömt heraus.'];
  } else if(mode==='brust'){
    ein = ['Die Zwischenrippenmuskeln ziehen sich zusammen.',
      'Die Rippen heben sich, der Brustkorb wird weiter.',
      'Die Lunge dehnt sich mit aus.',
      'Unterdruck in der Lunge — Luft strömt hinein.'];
    aus = ['Die Zwischenrippenmuskeln entspannen sich.',
      'Die Rippen senken sich, der Brustkorb wird enger, die Lunge kleiner.',
      'Überdruck in der Lunge — Luft strömt heraus.'];
  } else {
    ein = ['Zwerchfell UND Zwischenrippenmuskeln ziehen sich zusammen.',
      'Das Zwerchfell senkt sich, die Rippen heben sich gleichzeitig.',
      'Der Brustraum wird in alle Richtungen größer — so passt am meisten Luft hinein (z. B. beim Sport).',
      'Unterdruck in der Lunge — Luft strömt hinein.'];
    aus = ['Beide Muskeln entspannen sich.',
      'Zwerchfell wölbt sich hoch, Rippen senken sich — die Lunge wird kleiner.',
      'Überdruck in der Lunge — Luft strömt heraus.'];
  }
  var out = [];
  ein.forEach(function(t, i){ out.push({from:i*0.5/ein.length, to:(i+1)*0.5/ein.length, text:t, head:IN, c:CI}); });
  aus.forEach(function(t, i){ out.push({from:0.5+i*0.5/aus.length, to:0.5+(i+1)*0.5/aus.length, text:t, head:OUT, c:CO}); });
  out[out.length-1].to = 1.01;
  return out;
}
// Lungenvolumen im Zyklus: einatmen, kurz halten, ausatmen, kurz Pause.
function breathVol(f){ return f<0.42 ? ease(f/0.42) : f<0.5 ? 1 : f<0.92 ? 1-ease((f-0.5)/0.42) : 0; }

var AIR_L = [[190,-8],[190,78],[172,98],[150,150]], AIR_R = [[190,-8],[190,78],[208,98],[230,150]];
function BreathAnim({ mode }){
  var loop = useLoop();
  var steps = breathSteps(mode);
  var useDia = mode!=='brust', useRib = mode!=='bauch';
  return <Player loop={loop} dur={BREATH_DUR} steps={steps}>{function(f){
    var v = breathVol(f);
    var inh = f<0.42, exh = f>=0.5 && f<0.92;
    var dia = useDia ? v : 0, rib = useRib ? v : 0;
    var dome = 214 + dia*44;
    var spread = rib*8;
    var dots = [];
    for(var i=0;i<12;i++){
      var base = (i*0.37)%1;
      var p = along(i%2 ? AIR_R : AIR_L, base*0.45 + v*0.55);
      dots.push(<circle key={i} cx={p[0]} cy={p[1]} r="3.2" fill="#38bdf8" stroke="white" strokeWidth="0.8" opacity={0.9}/>);
    }
    var sign = inh ? '−' : exh ? '+' : '';
    return <div style={{display:'flex', gap:6, alignItems:'flex-start'}}>
      <svg viewBox="84 -14 212 390" style={{flex:2.2, minWidth:0, display:'block'}}>
        {/* Bauchraum mit Bauchorganen, die das Zwerchfell nach unten schiebt */}
        <path d={'M'+(100-spread)+',300 L'+(96-dia*6)+',372 L'+(284+dia*6)+',372 L'+(280+spread)+',300 Z'} fill="#fefce8" stroke={G400} strokeWidth="1.2"/>
        <BreathArt rib={rib} dia={dia} glow={{dia:useDia&&inh, rib:useRib&&inh}}/>
        <path d={'M'+(106-spread)+',304 Q190,'+(dome+12)+' '+(274+spread)+',304 L'+(276+dia*5)+',364 L'+(104-dia*5)+',364 Z'} fill="#fde68a" stroke="#ca8a04" strokeWidth="1"/>
        <text x="190" y="352" textAnchor="middle" fontSize="11" fill="#854d0e" fontWeight="bold">Bauchorgane</text>
        <path d={'M'+(100-spread)+',300 Q190,'+dome+' '+(280+spread)+',300'} fill="none" stroke={useDia&&inh?'#ea580c':'#9a3412'} strokeWidth={useDia&&inh?11:8} strokeLinecap="round"/>
        {dots}
        {sign&&<g fontSize="22" fontWeight="900" fill={inh?CI:CO} textAnchor="middle" opacity={inh?Math.min(1,f*6):1}>
          <text x="148" y="190">{sign}</text><text x="232" y="190">{sign}</text></g>}
        {(inh||exh)&&<text x="190" y="-2" textAnchor="middle" fontSize="12" fontWeight="bold" fill={inh?CI:CO}>{inh?'⬇ Luft strömt ein ⬇':'⬆ Luft strömt aus ⬆'}</text>}
        {useDia&&(inh||exh)&&<g fontSize="18" fontWeight="900" fill={inh?'#ea580c':CO} textAnchor="middle">
          <text x="150" y={dome+40}>{inh?'↓':'↑'}</text><text x="230" y={dome+40}>{inh?'↓':'↑'}</text></g>}
        {useRib&&(inh||exh)&&<g fontSize="18" fontWeight="900" fill={inh?'#dc2626':CO} textAnchor="middle">
          <text x={98-spread} y="150">{inh?'↖':'↘'}</text><text x={282+spread} y="150">{inh?'↗':'↙'}</text></g>}
      </svg>
      <SideView rib={rib} dia={dia}/>
    </div>;
  }}</Player>;
}

// Seitenansicht: Brust hebt sich (Brustatmung), Bauch wölbt sich vor (Bauchatmung).
function SideView({ rib, dia }){
  var chest = 66 + rib*9, chestY = 60 - rib*6, belly = 60 + dia*18;
  var d = 'M30,8 L46,8 L48,26 Q'+chest+','+(chestY-14)+' '+chest+','+chestY+' Q'+(chest-2)+',96 '+(58+dia*4)+',104 Q'+belly+',124 '+(belly-4)+',150 L52,176 L18,176 Q14,100 30,8 Z';
  var diaY = 104 + dia*10;
  return <div style={{flex:1, minWidth:0}}>
    <div style={{fontSize:10.5, color:G500, textAlign:'center', marginBottom:2}}>von der Seite</div>
    <svg viewBox="0 0 100 186" style={{width:'100%', display:'block'}}>
      <path d={d} fill="#fff7ed" stroke={G400} strokeWidth="1.5"/>
      <path d={'M24,40 Q'+(chest-12)+','+(chestY-8)+' '+(chest-10)+','+(chestY+16)+' Q'+(chest-14)+','+(diaY-6)+' 44,'+(diaY-4)+' Q26,'+(diaY-2)+' 24,80 Z'} fill="#fbcfe8" stroke="#be123c" strokeWidth="1"/>
      <path d={'M20,'+(diaY+6)+' Q40,'+(diaY-16+dia*12)+' '+(chest-6+dia*2)+','+(diaY-2)} fill="none" stroke={dia>0.02?'#ea580c':'#9a3412'} strokeWidth="3.5" strokeLinecap="round"/>
      <text x="80" y={chestY+4} fontSize="9" fill={G600}>Brust</text>
      <text x={belly+2} y="132" fontSize="9" fill={G600}>Bauch</text>
    </svg>
  </div>;
}

function BreathScreen(){
  var [mode, setMode] = useState('bauch');
  return <div>
    <div style={{display:'flex', gap:6, marginBottom:8}}>
      {[['bauch','🫃 Bauch­atmung'],['brust','🫁 Brust­atmung'],['beide','🏃 Beides']].map(function(m){
        var on = mode===m[0];
        return <button key={m[0]} data-breath-mode={m[0]} onClick={function(){ setMode(m[0]); }} style={{flex:1, padding:'10px 4px', borderRadius:12, fontSize:13, fontWeight:'bold', cursor:'pointer', touchAction:'manipulation',
          border:'2px solid '+(on?C1:G200), background:on?'#ffe4e6':'white', color:on?C2:G700}}>{m[1]}</button>;
      })}
    </div>
    <div style={{fontSize:12, color:G600, marginBottom:6, lineHeight:1.45}}>
      {mode==='bauch' ? <span><b style={{color:'#ea580c'}}>Orange</b> leuchtet das Zwerchfell, wenn es arbeitet. Achte auf den Bauch in der Seitenansicht!</span>
        : mode==='brust' ? <span>Die <b style={{color:'#dc2626'}}>roten Striche</b> sind die Zwischenrippenmuskeln. Achte darauf, wie die Rippen hochgehen!</span>
        : <span>Beim Sport arbeiten beide zusammen: Zwerchfell <b>und</b> Zwischenrippenmuskeln.</span>}
    </div>
    <BreathAnim key={mode} mode={mode}/>
    <div style={{fontSize:11.5, color:G500, marginTop:8, lineHeight:1.5}}>Merke: Die Lunge hat selbst keine Muskeln. Sie macht nur mit, wenn der Brustraum größer oder kleiner wird.</div>
  </div>;
}

// ─── Gasaustausch ────────────────────────────────────────────────────────────
var GAS_DUR = 8;
function capPt(s){ return [30+320*s, 166+260*s*(1-s)]; }
var GAS_STEPS = [
  {from:0, to:0.25, text:'Frische Luft mit viel Sauerstoff (O₂) kommt durch die Bronchiole ins Lungenbläschen.', c:'#0369a1'},
  {from:0.25, to:0.5, text:'O₂ wandert durch die dünne Wand ins Blut. Die roten Blutzellen nehmen es auf und werden hellrot.', c:'#b91c1c'},
  {from:0.5, to:0.75, text:'Kohlenstoffdioxid (CO₂) wandert aus dem Blut ins Lungenbläschen.', c:'#1d4ed8'},
  {from:0.75, to:1.01, text:'Die verbrauchte Luft wird ausgeatmet. Das Blut fließt sauerstoffreich weiter zum Herzen.', c:'#475569'},
];
function GasScreen(){
  var loop = useLoop();
  return <Player loop={loop} dur={GAS_DUR} steps={GAS_STEPS}>{function(f){
    var t = loop.t, el = [];
    // rote Blutzellen fließen durch die Kapillare und werden dabei rot
    for(var i=0;i<7;i++){
      var s = ((t/GAS_DUR)*0.9 + i/7) % 1, p = capPt(s);
      var ox = ease((s-0.3)/0.3);
      el.push(<ellipse key={'r'+i} cx={p[0]} cy={p[1]} rx="9" ry="5.5" fill={mix('#6d28d9','#dc2626',ox)} stroke="white" strokeWidth="1"/>);
    }
    var hi = Math.floor(f*4);
    // frische Luft herein (links), verbrauchte hinaus (rechts)
    for(var a=0;a<4;a++){
      var u = ((t/GAS_DUR)*2 + a/4) % 1;
      el.push(<circle key={'fa'+a} cx="182" cy={2+u*60} r="3.5" fill="#38bdf8" opacity={hi===0?1:0.55}/>);
      el.push(<circle key={'va'+a} cx="198" cy={62-u*60} r="3.5" fill="#94a3b8" opacity={hi===3?1:0.55}/>);
    }
    // O₂: aus dem Bläschen ins Blut, CO₂: aus dem Blut ins Bläschen
    for(var k=0;k<5;k++){
      var w = ((t/GAS_DUR)*1.6 + k/5) % 1;
      var x1 = 140+k*9, top = 140+(k%2)*14, bot = capPt((x1-30)/320)[1]-2;
      el.push(<text key={'o'+k} x={x1} y={top+(bot-top)*ease(w)} fontSize="10" fontWeight="bold" fill="#b91c1c" textAnchor="middle" opacity={(w<0.9?1:(1-w)*10)*(hi===1?1:0.6)}>O₂</text>);
      var x2 = 206+k*9, b2 = capPt((x2-30)/320)[1]-2, t2 = 130+(k%2)*16;
      el.push(<text key={'c'+k} x={x2} y={b2+(t2-b2)*ease(w)} fontSize="10" fontWeight="bold" fill="#1d4ed8" textAnchor="middle" opacity={(w<0.9?1:(1-w)*10)*(hi===2?1:0.6)}>CO₂</text>);
    }
    return <svg viewBox="0 -6 380 262" style={{width:'100%', display:'block'}}>
      <GasArt bare/>
      {el}
      <text x="16" y="150" fontSize="10" fill="#1d4ed8" fontWeight="bold">vom Herzen</text>
      <text x="300" y="150" fontSize="10" fill="#b91c1c" fontWeight="bold">zum Herzen</text>
    </svg>;
  }}</Player>;
}

// ─── Herzschlag ──────────────────────────────────────────────────────────────
var HEART_DUR = 4;
var HEART_STEPS = [
  {from:0, to:0.35, head:'1. Vorhöfe pumpen', text:'Die Vorhöfe ziehen sich zusammen. Das Blut strömt durch die offenen Segelklappen in die Kammern.', c:'#7c3aed'},
  {from:0.35, to:0.45, head:'2. Kammern pumpen', text:'Die Kammern ziehen sich zusammen. Die Segelklappen schließen sich, die Taschenklappen gehen auf.', c:C1},
  {from:0.45, to:0.75, head:'2. Kammern pumpen', text:'Rechts fließt das Blut in die Lungenarterie (zur Lunge), links in die Aorta (in den Körper). Gleichzeitig füllen sich die Vorhöfe neu.', c:C1},
  {from:0.75, to:1.01, head:'3. Kammern entspannen', text:'Die Kammern entspannen sich. Die Taschenklappen schließen sich — so kann kein Blut zurückfließen.', c:'#0f766e'},
];
// Wege des Blutes: 0 = Vene → Vorhof, 1 = Vorhof → Kammer, 2 = Kammer → Arterie
var HP = {
  r:[[[140,8],[140,98],[146,124]], [[146,126],[147,166],[154,222]], [[154,222],[176,202],[182,170],[182,62],[168,48],[108,48]]],
  r2:[[[108,330],[108,206],[122,160],[144,132]], [[146,126],[147,166],[154,222]], [[154,222],[176,202],[182,170],[182,62],[196,48],[238,48]]],
  l:[[[292,104],[262,108],[240,120]], [[240,120],[241,160],[232,222]], [[232,222],[214,200],[212,170],[212,46],[218,30],[237,22],[256,28],[262,48],[262,98]]],
  l2:[[[292,134],[262,130],[242,124]], [[240,120],[241,160],[232,222]], [[232,222],[214,200],[212,170],[212,46],[218,30],[237,22],[256,28],[262,48],[262,98]]],
};
var LEG_WIN = [[0.40,0.95],[0.03,0.33],[0.42,0.74]];
function HeartScreen(){
  var loop = useLoop();
  return <Player loop={loop} dur={HEART_DUR} steps={HEART_STEPS}>{function(f, cycle){
    var beat = {a:bump(f,0.02,0.36), v:bump(f,0.36,0.8), sail:1-win(f,0.34,0.4)+win(f,0.82,0.9), pocket:win(f,0.38,0.46)-win(f,0.76,0.84)};
    beat.sail = Math.max(0, Math.min(1, beat.sail));
    var dots = [];
    ['r','r2','l','l2'].forEach(function(side, si){
      for(var b=0;b<3;b++) for(var j=0;j<3;j++){
        var leg = (b+cycle)%3, w = LEG_WIN[leg];
        var s = win(f, w[0], w[1]);
        var p = along(HP[side][leg], s);
        var jx = [-6,5,0][j]+((b+si)%3-1)*1.5, jy = [-3,-1,6][j]+((b*2+si)%3-1)*1.5;
        var op = 1;
        if(leg===2 && f>0.74) op = 1-win(f,0.74,0.9);
        if(leg===0 && f<0.2) op = win(f,0,0.2);
        var blue = si<2;
        dots.push(<circle key={side+b+j} cx={p[0]+jx} cy={p[1]+jy} r="4" fill={blue?BLUE_D:RED_D} stroke="white" strokeWidth="1.2" opacity={op}/>);
      }
    });
    return <svg viewBox="70 0 262 336" style={{width:'100%', maxWidth:360, display:'block', margin:'0 auto'}}>
      <HeartArt beat={beat}/>
      {dots}
      <g fontSize="9.5" fontWeight="bold" textAnchor="middle">
        <text x="104" y="32" fill={BLUE_D}>zur Lunge</text>
        <text x="296" y="74" fill={RED_D}>in den Körper</text>
        <text x="306" y="150" fill={RED_D}>von der</text><text x="306" y="161" fill={RED_D}>Lunge</text>
      </g>
    </svg>;
  }}</Player>;
}

// ─── Blutkreislauf ───────────────────────────────────────────────────────────
var CIRC_DUR = 14;
var CIRC_SEGS = [
  {name:'rechte Herzhälfte', text:'Eri startet sauerstoffarm (blau) in der rechten Herzhälfte.', pts:[[164,232],[164,176]]},
  {name:'Lungenarterie', text:'Die rechte Kammer pumpt sie durch die Lungenarterie zur Lunge.', pts:[[164,176],[164,62]]},
  {name:'Lunge', text:'In den Kapillaren der Lunge gibt Eri CO₂ ab und nimmt O₂ auf — jetzt ist sie rot.', pts:[[164,62],[164,40],[216,40],[216,62]]},
  {name:'Lungenvene', text:'Sauerstoffreich fließt sie durch die Lungenvene zurück ins Herz.', pts:[[216,62],[216,176]]},
  {name:'linke Herzhälfte', text:'Die linke Herzhälfte nimmt sie auf …', pts:[[216,176],[216,212],[240,212]]},
  {name:'Aorta', text:'… und pumpt sie mit viel Druck durch die Aorta (Körperarterie) in den Körper.', pts:[[240,212],[268,212],[268,352],[248,352]]},
  {name:'Körper', text:'In den Kapillaren der Organe gibt Eri O₂ ab und nimmt CO₂ auf — jetzt ist sie wieder blau.', pts:[[248,352],[132,352]]},
  {name:'Körpervene', text:'Durch die Körpervenen (Hohlvenen) fährt sie zurück zur rechten Herzhälfte. Die Runde beginnt von vorn.', pts:[[132,352],[112,352],[112,212],[140,212],[164,232]]},
];
var CIRC_PATH = [], CIRC_STEPS = [];
(function(){
  var lens = CIRC_SEGS.map(function(sg){ var L=0; for(var i=1;i<sg.pts.length;i++) L+=Math.hypot(sg.pts[i][0]-sg.pts[i-1][0], sg.pts[i][1]-sg.pts[i-1][1]); return L; });
  var tot = lens.reduce(function(a,b){ return a+b; }, 0), acc = 0;
  CIRC_SEGS.forEach(function(sg, i){
    sg.pts.forEach(function(p, k){ if(i===0 || k>0) CIRC_PATH.push(p); });
    var lung = i<=3 ? 'Lungenkreislauf (kleiner Kreislauf)' : 'Körperkreislauf (großer Kreislauf)';
    CIRC_STEPS.push({from:acc/tot, to:(acc+lens[i])/tot, head:lung, text:sg.text, c:i<=3?'#0e7490':C1, seg:i});
    acc += lens[i];
  });
  CIRC_STEPS[CIRC_STEPS.length-1].to = 1.01;
  // Lungenkreislauf beginnt erst mit der Lungenarterie; die rechte Herzhälfte gehört zu beiden
})();
function circColor(s){
  var a = CIRC_STEPS[2], b = CIRC_STEPS[6];
  var ox = s<a.from ? 0 : s<a.to ? (s-a.from)/(a.to-a.from) : s<b.from ? 1 : s<b.to ? 1-(s-b.from)/(b.to-b.from) : 0;
  return mix('#2563eb','#dc2626',ox);
}
function CircScreen(){
  var loop = useLoop();
  return <Player loop={loop} dur={CIRC_DUR} steps={CIRC_STEPS}>{function(f){
    var dots = [];
    for(var i=1;i<18;i++){
      var s = (f + i/18) % 1, p = along(CIRC_PATH, s);
      dots.push(<circle key={i} cx={p[0]} cy={p[1]} r="3.6" fill={circColor(s)} stroke="white" strokeWidth="1" opacity="0.85"/>);
    }
    var e = along(CIRC_PATH, f), lungLoop = f < CIRC_STEPS[4].from;
    return <svg viewBox="80 0 230 390" style={{width:'100%', maxWidth:340, display:'block', margin:'0 auto'}}>
      <CirculationArt/>
      <ellipse cx="190" cy="112" rx="58" ry="78" fill="none" stroke="#0e7490" strokeWidth={lungLoop?3:0} strokeDasharray="6 5" opacity="0.8"/>
      <ellipse cx="190" cy="282" rx="102" ry="104" fill="none" stroke={C1} strokeWidth={lungLoop?0:3} strokeDasharray="6 5" opacity="0.8"/>
      {dots}
      <g transform={'translate('+e[0]+','+e[1]+')'}>
        <circle r="10" fill={circColor(f)} stroke="white" strokeWidth="2.5"/>
        <circle cx="-3.5" cy="-2" r="1.6" fill="white"/><circle cx="3.5" cy="-2" r="1.6" fill="white"/>
        <path d="M-3.5,3 Q0,6 3.5,3" fill="none" stroke="white" strokeWidth="1.3" strokeLinecap="round"/>
      </g>
    </svg>;
  }}</Player>;
}

// ─── Auswahl ─────────────────────────────────────────────────────────────────
var NAVI_ANIMS = [
  {id:'atmung', icon:'🫁', title:'Bauch- und Brustatmung', sub:'Zwerchfell, Rippen und Lunge in Bewegung'},
  {id:'gas', icon:'🔄', title:'Gasaustausch', sub:'Sauerstoff rein, Kohlenstoffdioxid raus'},
  {id:'herz', icon:'❤️', title:'Herzschlag', sub:'Vorhöfe, Kammern und Klappen'},
  {id:'kreislauf', icon:'🔁', title:'Blutkreislauf', sub:'Fahr mit Eri durch Lunge und Körper'},
];
// Welche Animation passt zu welchem Beschriftungs-Bild.
var ANIM_FOR_FIG = {atemwege:'atmung', atmung:'atmung', gasaustausch:'gas', herz:'herz', herz_profi:'herz', kreislauf:'kreislauf'};

function AnimMenu({ go, tile }){
  return <div>
    <div style={{background:'#ecfeff', border:'1px solid #a5f3fc', borderRadius:14, padding:12, marginBottom:10, fontSize:12.5, color:'#155e75', lineHeight:1.5}}>
      Hier bewegen sich die Bilder vom Arbeitsblatt. Mit ⏸ hältst du an, mit dem Regler gehst du Schritt für Schritt durch, 🐢 macht alles langsamer.
    </div>
    {NAVI_ANIMS.map(function(a){
      return <button key={a.id} data-anim={a.id} onClick={function(){ go('anim', a.id); }} style={tile()}>
        <span style={{fontSize:28}}>{a.icon}</span>
        <div style={{flex:1}}>
          <div style={{fontWeight:'bold', fontSize:14, color:G900}}>{a.title}</div>
          <div style={{fontSize:11.5, color:G500}}>{a.sub}</div>
        </div>
        <span style={{color:G400}}>▶</span>
      </button>;
    })}
  </div>;
}

function AnimScreen({ id }){
  var a = NAVI_ANIMS.filter(function(x){ return x.id===id; })[0];
  if(!a) return null;
  return <div>
    <div style={{display:'flex', alignItems:'center', gap:8, marginBottom:8}}>
      <span style={{fontSize:24}}>{a.icon}</span>
      <div style={{fontWeight:'bold', fontSize:15, color:C2}}>{a.title}</div>
    </div>
    {id==='atmung' ? <BreathScreen/> : id==='gas' ? <GasScreen/> : id==='herz' ? <HeartScreen/> : <CircScreen/>}
  </div>;
}

export { NAVI_ANIMS, ANIM_FOR_FIG, AnimMenu, AnimScreen, breathVol, along };

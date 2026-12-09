// Geschichte: „Drei Zeiten im Vergleich" — Altsteinzeit, Jungsteinzeit, Metallzeit.
//   🎬 Kleiner Film      6 gezeichnete, animierte Szenen (SVG), läuft von selbst, auf Wunsch mit Vorlesen
//   📋 Übersicht         nach Thema (Nahrung, Kleidung, …) oder nach Zeit
//   🎯 Zuordnen-Spiel    Kärtchen mit dem Finger in die richtige Zeit schieben (Antippen geht auch)
// Inhalte: G_ERAS, G_COMPARE, G_DREI, G_FILM in core/geschichte.js.
import { CREDIT, tallyAnswer } from '../core/leitner.js';
import { G_COMPARE, G_DREI, G_ERAS, G_FILM, shuffled } from '../core/geschichte.js';
import { useEffect, useRef, useState } from '../core/react.js';
import { speakLong, ttsSupported } from '../core/tts.js';
import { BtnStyle, G100, G200, G400, G500, G600, G700, G900 } from '../core/theme.js';

var C1 = '#b45309', C2 = '#78350f', CL = '#fffbeb', CB = '#fcd34d';
function eraById(id){ return G_ERAS.filter(function(e){ return e.id===id; })[0]; }
function card(extra){ return Object.assign({background:'white', borderRadius:14, border:'1px solid '+G200, padding:14, marginBottom:10, boxShadow:'0 1px 4px rgba(0,0,0,0.05)'}, extra||{}); }
function speakable(t){ return String(t).replace(/v\. ?Chr\./g,' vor Christus').replace(/ca\./g,'circa').replace(/(\d) (\d{3})(?!\d)/g,'$1$2'); }

var FILM_CSS = [
  '@keyframes gfFade{from{opacity:0}to{opacity:1}}',
  '@keyframes gfZoom{from{transform:scale(1)}to{transform:scale(1.06)}}',
  '@keyframes gfSnow{from{transform:translateY(-20px)}to{transform:translateY(200px)}}',
  '@keyframes gfFlicker{0%,100%{transform:scaleY(1) scaleX(1)}50%{transform:scaleY(1.18) scaleX(0.9)}}',
  '@keyframes gfWalk{from{transform:translateX(-60px)}to{transform:translateX(200px)}}',
  '@keyframes gfBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.5px)}}',
  '@keyframes gfSun{from{transform:translateY(40px)}to{transform:translateY(0)}}',
  '@keyframes gfMelt{from{transform:scaleY(1)}to{transform:scaleY(0.35)}}',
  '@keyframes gfGrow{from{transform:scale(0.1)}to{transform:scale(1)}}',
  '@keyframes gfSway{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}',
  '@keyframes gfHammer{0%,60%,100%{transform:rotate(-50deg)}75%{transform:rotate(15deg)}}',
  '@keyframes gfSpark{0%,70%{opacity:0;transform:translate(0,0)}75%{opacity:1}100%{opacity:0;transform:translate(var(--dx),-14px)}}',
  '@keyframes gfCart{from{transform:translateX(-90px)}to{transform:translateX(360px)}}',
  '@keyframes gfTrunk{0%,100%{transform:rotate(0deg)}50%{transform:rotate(8deg)}}',
  '.gf-scene{animation:gfFade .9s ease-out}',
  '.gf-zoom{animation:gfZoom 10s ease-out forwards; transform-origin:50% 60%}',
  '.gf-fb{transform-box:fill-box}',
  '.gf-snow{animation:gfSnow linear infinite}',
  '.gf-flame{animation:gfFlicker .45s ease-in-out infinite; transform-box:fill-box; transform-origin:50% 100%}',
  '.gf-walk{animation:gfWalk 11s linear infinite}',
  '.gf-bob{animation:gfBob .55s ease-in-out infinite}',
  '.gf-sun{animation:gfSun 6s ease-out forwards}',
  '.gf-melt{animation:gfMelt 8s ease-in-out forwards; transform-box:fill-box; transform-origin:50% 100%}',
  '.gf-grow{animation:gfGrow 5s ease-out forwards; transform-box:fill-box; transform-origin:50% 100%}',
  '.gf-sway{animation:gfSway 2.4s ease-in-out infinite; transform-box:fill-box; transform-origin:50% 100%}',
  '.gf-hammer{animation:gfHammer 1.1s ease-in infinite; transform-box:view-box}',
  '.gf-spark{animation:gfSpark 1.1s ease-out infinite}',
  '.gf-cart{animation:gfCart 14s linear infinite}',
  '.gf-trunk{animation:gfTrunk 2s ease-in-out infinite; transform-box:fill-box; transform-origin:0% 0%}',
  '@keyframes gdShake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}',
  '.gd-shake{animation:gdShake .3s ease-in-out 2}',
  '@media (prefers-reduced-motion: reduce){.gf-scene *{animation-duration:0s!important; animation-iteration-count:1!important}}',
].join('\n');

// ─── Bausteine der Szenen ────────────────────────────────────────────────────
// Kleidung: fell (Altsteinzeit), wolle (Jungsteinzeit, gefärbt), kelte (karierter Stoff + Gold).
function Person({ x, y, s, dress, tool, ring, flip, hammer }){
  s = s || 1;
  var body = dress==='fell' ? '#8b5a2b' : dress==='wolle' ? '#2563eb' : dress==='rot' ? '#b91c1c' : '#15803d';
  return <g transform={'translate('+x+','+y+') scale('+(flip?-s:s)+','+s+')'}>
    <line x1="-4" y1="0" x2="-5" y2="16" stroke="#7c4a1e" strokeWidth="3" strokeLinecap="round"/>
    <line x1="4" y1="0" x2="5" y2="16" stroke="#7c4a1e" strokeWidth="3" strokeLinecap="round"/>
    <path d="M-9 2 L-7 -22 Q0 -26 7 -22 L9 2 Z" fill={body}/>
    {dress==='fell'&&<path d="M-9 2 l3 -4 l3 4 l3 -4 l3 4 l3 -4 l3 4" fill="none" stroke="#5c3a1a" strokeWidth="1.2"/>}
    {dress==='wolle'&&<rect x="-8" y="-9" width="16" height="3" fill="#facc15"/>}
    {dress==='kelte'&&<g stroke="#065f46" strokeWidth="1"><line x1="-6" y1="-20" x2="-6" y2="1"/><line x1="0" y1="-23" x2="0" y2="2"/><line x1="6" y1="-20" x2="6" y2="1"/><line x1="-8" y1="-12" x2="8" y2="-12"/><line x1="-8" y1="-4" x2="8" y2="-4"/></g>}
    <circle cx="0" cy="-30" r="7" fill="#f2c79b"/>
    <path d="M-7 -32 Q0 -42 7 -32 Q4 -36 0 -36 Q-4 -36 -7 -32 Z" fill="#4a2c12"/>
    <circle cx="2.5" cy="-30" r="1" fill="#1f2937"/>
    {ring&&<path d="M-6 -23 Q0 -18 6 -23" fill="none" stroke="#facc15" strokeWidth="2.6" strokeLinecap="round"/>}
    {tool==='speer'&&<g><line x1="9" y1="-14" x2="24" y2="-46" stroke="#7c4a1e" strokeWidth="2"/><path d="M24 -46 l-1 -9 l5 7 Z" fill="#6b7280"/></g>}
    {tool==='sichel'&&<g><line x1="9" y1="-12" x2="14" y2="-20" stroke="#7c4a1e" strokeWidth="2"/><path d="M14 -20 Q24 -26 20 -36" fill="none" stroke="#9ca3af" strokeWidth="2.4"/></g>}
    {tool==='bündel'&&<ellipse cx="-11" cy="-16" rx="6" ry="8" fill="#a16207"/>}
    {tool==='schwert'&&<g><line x1="10" y1="-10" x2="10" y2="-38" stroke="#9ca3af" strokeWidth="2.6"/><line x1="6" y1="-12" x2="14" y2="-12" stroke="#a16207" strokeWidth="2"/></g>}
    {hammer&&<g className="gf-hammer" style={{transformOrigin:'8px -14px'}}><line x1="8" y1="-14" x2="22" y2="-24" stroke="#7c4a1e" strokeWidth="2.2"/><rect x="19" y="-29" width="8" height="6" rx="1" fill="#4b5563" transform="rotate(-35 23 -26)"/></g>}
  </g>;
}
function Mammoth({ x, y }){
  return <g transform={'translate('+x+','+y+')'}>
    <ellipse cx="0" cy="-22" rx="30" ry="20" fill="#6b3f1d"/>
    <circle cx="-26" cy="-30" r="13" fill="#6b3f1d"/>
    <path className="gf-trunk" d="M-36 -26 Q-44 -8 -38 4" fill="none" stroke="#6b3f1d" strokeWidth="6" strokeLinecap="round"/>
    <path d="M-32 -20 Q-46 -14 -44 -26" fill="none" stroke="#f5f5f4" strokeWidth="3" strokeLinecap="round"/>
    <rect x="-20" y="-8" width="8" height="16" fill="#5a3418"/><rect x="-2" y="-8" width="8" height="16" fill="#5a3418"/><rect x="14" y="-8" width="8" height="16" fill="#5a3418"/>
    <circle cx="-30" cy="-33" r="1.6" fill="#111"/>
    <path d="M-10 -40 q4 -4 8 0 q4 -4 8 0 q4 -4 8 0" fill="none" stroke="#4a2a12" strokeWidth="2"/>
  </g>;
}
function Fire({ x, y }){
  return <g transform={'translate('+x+','+y+')'}>
    <line x1="-9" y1="2" x2="9" y2="-2" stroke="#78350f" strokeWidth="3"/><line x1="-9" y1="-2" x2="9" y2="2" stroke="#78350f" strokeWidth="3"/>
    <path className="gf-flame" d="M0 -20 C7 -12 8 -6 6 -1 L-6 -1 C-8 -6 -6 -12 0 -20 Z" fill="#f97316"/>
    <path className="gf-flame" d="M0 -12 C4 -7 4 -4 3 -1 L-3 -1 C-4 -4 -3 -7 0 -12 Z" fill="#fde047" style={{animationDelay:'.2s'}}/>
  </g>;
}
function Tent({ x, y }){
  return <g transform={'translate('+x+','+y+')'}>
    <path d="M-26 0 L0 -40 L26 0 Z" fill="#a0703a"/><path d="M-8 0 L0 -18 L8 0 Z" fill="#3f2a14"/>
    <line x1="-4" y1="-46" x2="2" y2="-36" stroke="#5c3a1a" strokeWidth="2"/><line x1="4" y1="-46" x2="-2" y2="-36" stroke="#5c3a1a" strokeWidth="2"/>
    <path d="M-20 -8 l6 -2 M14 -10 l6 2 M-12 -22 l6 -1" stroke="#7c5228" strokeWidth="1.2"/>
  </g>;
}
function Tree({ x, y, s, grow, delay }){
  return <g transform={'translate('+x+','+y+') scale('+(s||1)+')'}>
    <g className={grow?'gf-grow':''} style={{animationDelay:(delay||0)+'s'}}>
      <rect x="-2.5" y="-14" width="5" height="14" fill="#7c4a1e"/>
      <path d="M0 -44 L14 -14 L-14 -14 Z" fill="#166534"/><path d="M0 -54 L11 -30 L-11 -30 Z" fill="#15803d"/>
    </g>
  </g>;
}
function Longhouse({ x, y, s }){
  return <g transform={'translate('+x+','+y+') scale('+(s||1)+')'}>
    <rect x="-34" y="-22" width="68" height="22" fill="#b7865a"/>
    <path d="M-30 -22 l0 22 M-18 -22 l0 22 M-6 -22 l0 22 M6 -22 l0 22 M18 -22 l0 22 M30 -22 l0 22" stroke="#9a6b40" strokeWidth="1"/>
    <path d="M-42 -20 L-26 -44 L26 -44 L42 -20 Z" fill="#d6a645"/>
    <path d="M-36 -26 L36 -26 M-31 -33 L31 -33 M-27 -40 L27 -40" stroke="#b9892f" strokeWidth="1"/>
    <rect x="-6" y="-14" width="12" height="14" fill="#4a2c12"/>
  </g>;
}
function Sheep({ x, y, flip }){
  return <g transform={'translate('+x+','+y+') scale('+(flip?-1:1)+',1)'}>
    <line x1="-5" y1="-2" x2="-5" y2="5" stroke="#1f2937" strokeWidth="2"/><line x1="5" y1="-2" x2="5" y2="5" stroke="#1f2937" strokeWidth="2"/>
    <ellipse cx="0" cy="-6" rx="11" ry="7" fill="#f8fafc" stroke="#d1d5db"/>
    <ellipse cx="12" cy="-9" rx="4" ry="3.2" fill="#1f2937"/>
  </g>;
}
function Grain({ x, y, n, grow }){
  var out = [];
  for(var i=0;i<n;i++) out.push(<g key={i} transform={'translate('+(x+i*7)+','+y+')'}>
    <g className={grow?'gf-grow':'gf-sway'} style={{animationDelay:(grow?i*0.25:i*0.15)+'s'}}>
      <line x1="0" y1="0" x2="0" y2="-16" stroke="#a16207" strokeWidth="1.3"/>
      <ellipse cx="0" cy="-18" rx="2" ry="4.5" fill="#eab308"/>
    </g>
  </g>);
  return <g>{out}</g>;
}
function Pot({ x, y }){
  return <g transform={'translate('+x+','+y+')'}><path d="M-7 0 Q-11 -8 -6 -14 L6 -14 Q11 -8 7 0 Z" fill="#c2410c"/><path d="M-7 -9 Q0 -6 7 -9" stroke="#fde68a" strokeWidth="1" fill="none"/></g>;
}
function Snow(){
  var flakes = [];
  for(var i=0;i<28;i++){
    var x = (i*37)%320, d = 4 + (i%5), delay = -((i*0.71)%d);
    flakes.push(<circle key={i} className="gf-snow" cx={x} cy={0} r={1+(i%3)*0.6} fill="white" opacity="0.9" style={{animationDuration:d+'s', animationDelay:delay+'s'}}/>);
  }
  return <g>{flakes}</g>;
}
function Sky({ top, bottom, id }){
  return <g>
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top}/><stop offset="1" stopColor={bottom}/></linearGradient></defs>
    <rect x="0" y="0" width="320" height="180" fill={'url(#'+id+')'}/>
  </g>;
}

// ─── Die sechs Szenen ────────────────────────────────────────────────────────
function SceneEis(){
  return <g>
    <Sky id="gfs1" top="#9fb4c7" bottom="#dbe5ee"/>
    <path d="M0 110 L50 60 L90 95 L140 50 L200 100 L250 65 L320 105 L320 180 L0 180 Z" fill="#eef4f9"/>
    <path d="M140 50 L128 64 L152 64 Z M50 60 L42 70 L58 70 Z M250 65 L240 76 L260 76 Z" fill="white"/>
    <rect x="0" y="130" width="320" height="50" fill="#f8fafc"/>
    <Tent x={60} y={140}/>
    <Fire x={105} y={142}/>
    <Person x={128} y={140} dress="fell" tool="speer"/>
    <Person x={88} y={142} s={0.75} dress="fell" flip/>
    <Mammoth x={250} y={146}/>
    <Snow/>
  </g>;
}
function SceneWandern(){
  return <g>
    <Sky id="gfs2" top="#f9c98b" bottom="#fde9c9"/>
    <circle cx="260" cy="70" r="18" fill="#fb923c" opacity="0.85"/>
    <path d="M0 120 Q80 95 160 118 T320 112 L320 180 L0 180 Z" fill="#cbd5c0"/>
    <rect x="0" y="140" width="320" height="40" fill="#b8c4a8"/>
    <Tree x={40} y={140} s={0.8}/><Tree x={290} y={138} s={0.9}/>
    <g className="gf-walk">
      <g className="gf-bob"><Person x={60} y={150} dress="fell" tool="speer"/></g>
      <g className="gf-bob" style={{animationDelay:'.25s'}}><Person x={32} y={152} s={0.85} dress="fell" tool="bündel"/></g>
      <g className="gf-bob" style={{animationDelay:'.1s'}}><Person x={10} y={154} s={0.6} dress="fell"/></g>
    </g>
  </g>;
}
function SceneTauwetter(){
  return <g>
    <Sky id="gfs3" top="#7dd3fc" bottom="#e0f2fe"/>
    <g className="gf-sun"><circle cx="270" cy="45" r="16" fill="#fde047"/></g>
    <path className="gf-melt" d="M20 120 L80 50 L130 90 L180 40 L250 120 Z" fill="#f1f5f9"/>
    <path d="M0 118 Q80 108 160 116 T320 112 L320 180 L0 180 Z" fill="#86efac"/>
    <rect x="0" y="146" width="320" height="34" fill="#4ade80"/>
    <Tree x={30} y={146} grow/><Tree x={70} y={148} s={0.8} grow delay={1}/><Tree x={290} y={146} grow delay={0.5}/><Tree x={255} y={150} s={0.7} grow delay={1.6}/>
    <Grain x={140} y={160} n={7} grow/>
    <Person x={118} y={160} s={0.9} dress="fell"/>
  </g>;
}
function SceneDorf(){
  return <g>
    <Sky id="gfs4" top="#93c5fd" bottom="#eff6ff"/>
    <circle cx="40" cy="35" r="13" fill="#fde047"/>
    <path d="M0 105 Q100 90 200 104 T320 98 L320 180 L0 180 Z" fill="#a3e635"/>
    <rect x="0" y="130" width="320" height="50" fill="#84cc16"/>
    <Longhouse x={70} y={128} s={0.85}/><Longhouse x={160} y={110} s={0.55}/>
    <rect x="200" y="132" width="110" height="34" fill="#a16207" opacity="0.35"/>
    <Grain x={205} y={152} n={15}/><Grain x={209} y={166} n={14}/>
    <Person x={128} y={160} dress="wolle" tool="sichel"/>
    <Person x={40} y={164} s={0.8} dress="rot"/>
    <Pot x={60} y={166}/><Pot x={74} y={166}/>
    <Sheep x={160} y={168}/><Sheep x={182} y={162} flip/>
  </g>;
}
function SceneSchmied(){
  var sparks = [-14, -6, 4, 12, 18].map(function(dx, i){
    return <circle key={i} className="gf-spark" cx={196} cy={140} r="1.6" fill="#fde047" style={{'--dx':dx+'px', animationDelay:(i*0.03)+'s'}}/>;
  });
  return <g>
    <Sky id="gfs5" top="#7c2d12" bottom="#fdba74"/>
    <path d="M0 120 L60 50 L120 120 Z" fill="#57534e"/>
    <path d="M44 120 Q60 92 76 120 Z" fill="#1c1917"/>
    <g transform="translate(92,128)"><rect x="-12" y="-10" width="24" height="10" fill="#78350f"/><circle cx="-7" cy="2" r="4" fill="#44403c"/><circle cx="7" cy="2" r="4" fill="#44403c"/><circle cx="-5" cy="-12" r="4" fill="#9a3412"/><circle cx="3" cy="-13" r="4" fill="#7c2d12"/><circle cx="8" cy="-11" r="3" fill="#a8a29e"/></g>
    <rect x="0" y="130" width="320" height="50" fill="#78716c"/>
    <g transform="translate(262,150)"><rect x="-22" y="-26" width="44" height="26" rx="3" fill="#57534e"/><rect x="-14" y="-18" width="28" height="12" fill="#1c1917"/></g>
    <Fire x={262} y={144}/>
    <g transform="translate(196,152)"><path d="M-16 -12 L16 -12 L12 -6 L6 -6 L6 6 L10 12 L-10 12 L-6 6 L-6 -6 L-12 -6 Z" fill="#374151"/><rect x="-8" y="-15" width="14" height="3" fill="#f97316"/></g>
    {sparks}
    <Person x={168} y={164} dress="rot" hammer/>
    <text x="160" y="24" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#fff7ed">Kupfer + Zinn = Bronze</text>
  </g>;
}
function SceneKelten(){
  return <g>
    <Sky id="gfs6" top="#60a5fa" bottom="#dbeafe"/>
    <path d="M0 110 Q90 60 190 82 T320 90 L320 180 L0 180 Z" fill="#65a30d"/>
    <path d="M70 92 Q140 64 220 80 L220 96 Q140 82 70 106 Z" fill="#a8a29e"/>
    <path d="M70 92 Q140 64 220 80" fill="none" stroke="#57534e" strokeWidth="2" strokeDasharray="5 3"/>
    <Longhouse x={120} y={84} s={0.35}/><Longhouse x={165} y={80} s={0.3}/><Longhouse x={195} y={84} s={0.28}/>
    <ellipse cx="275" cy="132" rx="34" ry="14" fill="#4d7c0f"/>
    <text x="275" y="116" textAnchor="middle" fontSize="8" fill="#1a2e05">Hügelgrab</text>
    <rect x="0" y="146" width="320" height="34" fill="#a3a33a" opacity="0.6"/>
    <g className="gf-cart"><g transform="translate(0,160)">
      <ellipse cx="-24" cy="-12" rx="12" ry="6" fill="#78350f"/><rect x="-14" y="-20" width="6" height="8" fill="#78350f"/><circle cx="-10" cy="-21" r="4" fill="#78350f"/>
      <line x1="-30" y1="-8" x2="-30" y2="2" stroke="#5c2c0c" strokeWidth="2"/><line x1="-18" y1="-8" x2="-18" y2="2" stroke="#5c2c0c" strokeWidth="2"/>
      <line x1="-36" y1="-10" x2="-48" y2="-10" stroke="#7c4a1e" strokeWidth="2"/>
      <rect x="-76" y="-20" width="28" height="12" fill="#a16207"/><circle cx="-70" cy="-4" r="5" fill="#44403c"/><circle cx="-54" cy="-4" r="5" fill="#44403c"/>
      <rect x="-72" y="-28" width="8" height="8" fill="#d97706"/><rect x="-62" y="-27" width="9" height="7" fill="#9ca3af"/>
    </g></g>
    <Person x={110} y={166} dress="kelte" ring/>
    <Person x={140} y={168} s={0.85} dress="rot" tool="schwert"/>
    <text x="110" y="124" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#1e3a8a">Fürst</text>
  </g>;
}
var SCENES = {eis:SceneEis, wandern:SceneWandern, tauwetter:SceneTauwetter, dorf:SceneDorf, schmied:SceneSchmied, kelten:SceneKelten};

// ─── Film-Player ─────────────────────────────────────────────────────────────
var SCENE_MS = 9500;
function FilmPlayer(){
  var [idx, setIdx] = useState(0);
  var [playing, setPlaying] = useState(false);
  var [sound, setSound] = useState(false);
  var [started, setStarted] = useState(0);
  var cancelRef = useRef(null);
  var sc = G_FILM[idx], era = eraById(sc.era);
  var Scene = SCENES[sc.scene];

  function stopVoice(){ if(cancelRef.current){ var c = cancelRef.current; cancelRef.current = null; c(); } }
  function goTo(i){ stopVoice(); setIdx(i); setStarted(Date.now()); }
  function next(){ if(idx < G_FILM.length-1) goTo(idx+1); else { stopVoice(); setPlaying(false); } }

  useEffect(function(){
    if(!playing) { stopVoice(); return; }
    var alive = true, t = null;
    if(sound && ttsSupported()){
      cancelRef.current = speakLong(speakable(sc.title+'. '+sc.text), {onEnd:function(){ if(alive) t = setTimeout(next, 900); }});
    } else t = setTimeout(next, SCENE_MS);
    return function(){ alive = false; clearTimeout(t); stopVoice(); };
  }, [idx, playing, sound]);
  useEffect(function(){ return stopVoice; }, []);

  function play(){ if(!playing && idx===G_FILM.length-1) setIdx(0); setStarted(Date.now()); setPlaying(!playing); }
  return <div style={card({padding:0, overflow:'hidden'})} data-film="1">
    <div style={{position:'relative', background:'#000'}}>
      <svg viewBox="0 0 320 180" width="100%" style={{display:'block'}} key={idx} className="gf-scene" role="img" aria-label={sc.title}>
        <g className={playing?'gf-zoom':''}><Scene/></g>
        <rect x="0" y="0" width="320" height="18" fill="rgba(0,0,0,0.35)"/>
        <text x="8" y="13" fontSize="10" fontWeight="bold" fill="white">{era.icon} {era.label}</text>
        <text x="312" y="13" fontSize="10" textAnchor="end" fill="white">{sc.year}</text>
      </svg>
      {!playing&&<button data-film-play="1" onClick={play} aria-label="Film abspielen" style={{position:'absolute', inset:0, background:'rgba(0,0,0,0.15)', border:'none', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center'}}>
        <span style={{width:58, height:58, borderRadius:29, background:'rgba(255,255,255,0.92)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:26, boxShadow:'0 2px 10px rgba(0,0,0,0.3)'}}>▶</span>
      </button>}
    </div>
    <div style={{display:'flex', gap:3, padding:'6px 10px 0'}}>
      {G_FILM.map(function(f, i){
        var e = eraById(f.era);
        return <button key={i} data-film-dot={i} onClick={function(){ goTo(i); }} aria-label={'Szene '+(i+1)} style={{flex:1, height:7, border:'none', borderRadius:4, cursor:'pointer', padding:0,
          background:i<idx?e.color:i===idx?e.color:G200, opacity:i===idx?1:i<idx?0.55:1, position:'relative', overflow:'hidden'}}>
          {i===idx&&playing&&!sound&&<span key={started} style={{position:'absolute', left:0, top:0, bottom:0, background:'rgba(255,255,255,0.45)', animation:'gfBar '+SCENE_MS+'ms linear forwards'}}/>}
        </button>;
      })}
    </div>
    <div style={{padding:'8px 12px 12px'}}>
      <div style={{fontWeight:'bold', fontSize:15, color:era.color}} data-film-title="1">{sc.title}</div>
      <div style={{fontSize:13.5, color:G700, lineHeight:1.5, marginTop:3, minHeight:60}}>{sc.text}</div>
      <div style={{display:'flex', gap:6, marginTop:8, alignItems:'center'}}>
        <button onClick={function(){ if(idx>0) goTo(idx-1); }} disabled={idx===0} style={BtnStyle(G100,G600,{padding:'8px 12px', opacity:idx===0?0.4:1})}>◀</button>
        <button data-film-toggle="1" onClick={play} style={BtnStyle(era.color,'white',{flex:1, padding:'8px', fontSize:14})}>{playing ? '⏸ Pause' : idx===G_FILM.length-1 && started ? '↺ Nochmal' : '▶ Abspielen'}</button>
        <button data-film-next="1" onClick={function(){ if(idx<G_FILM.length-1) goTo(idx+1); }} disabled={idx===G_FILM.length-1} style={BtnStyle(G100,G600,{padding:'8px 12px', opacity:idx===G_FILM.length-1?0.4:1})}>▶</button>
        {ttsSupported()&&<button onClick={function(){ setSound(!sound); }} aria-label="Vorlesen an/aus" style={BtnStyle(sound?C1:'white',sound?'white':C1,{padding:'8px 10px', border:'1px solid '+CB})}>{sound?'🔊':'🔈'}</button>}
      </div>
      <div style={{fontSize:11, color:G400, marginTop:5}}>Szene {idx+1} von {G_FILM.length}{ttsSupported() ? ' · 🔈 antippen: Funke erzählt mit' : ''}</div>
    </div>
  </div>;
}

// ─── Übersicht ───────────────────────────────────────────────────────────────
function EraTimeline(){
  return <div style={{display:'flex', borderRadius:12, overflow:'hidden', marginBottom:10, border:'1px solid '+G200}}>
    {G_ERAS.map(function(e, i){
      return <div key={e.id} style={{flex:i===0?1.3:1, background:e.light, padding:'7px 6px', textAlign:'center', borderLeft:i?'1px solid '+G200:'none'}}>
        <div style={{fontSize:18}}>{e.icon}</div>
        <div style={{fontSize:12, fontWeight:'bold', color:e.color}}>{e.label}</div>
        <div style={{fontSize:10, color:G600}}>{e.when}</div>
      </div>;
    })}
  </div>;
}
function CompareByTopic(){
  return <div data-compare="topic">{G_COMPARE.map(function(r){
    return <div key={r.key} style={card({padding:10})}>
      <div style={{fontWeight:'bold', fontSize:14, color:G900, marginBottom:6}}>{r.icon} {r.label}</div>
      {G_ERAS.map(function(e){
        return <div key={e.id} style={{display:'flex', gap:8, alignItems:'flex-start', background:e.light, borderLeft:'4px solid '+e.color, borderRadius:8, padding:'6px 8px', marginBottom:4}}>
          <span style={{fontSize:15, flexShrink:0}} title={e.label}>{e.icon}</span>
          <div style={{fontSize:13, color:G900, lineHeight:1.4}}><b style={{color:e.color, fontSize:11.5}}>{e.label}: </b>{r[e.id]}</div>
        </div>;
      })}
    </div>;
  })}</div>;
}
function CompareByEra({ era }){
  var e = eraById(era);
  return <div data-compare="era" style={card({padding:10, background:e.light, border:'2px solid '+e.color})}>
    <div style={{fontWeight:900, fontSize:16, color:e.color, marginBottom:8}}>{e.icon} {e.label} <span style={{fontWeight:'normal', fontSize:12, color:G600}}>· {e.when}</span></div>
    {G_COMPARE.map(function(r){
      return <div key={r.key} style={{display:'flex', gap:8, padding:'6px 0', borderTop:'1px solid rgba(0,0,0,0.06)'}}>
        <span style={{fontSize:17, width:22, flexShrink:0}}>{r.icon}</span>
        <div style={{fontSize:13, lineHeight:1.4}}><b style={{color:G700}}>{r.label}: </b>{r[era]}</div>
      </div>;
    })}
  </div>;
}
function VergleichScreen({ go }){
  var [mode, setMode] = useState('topic');
  var tabs = [{id:'topic', label:'Nach Thema'}].concat(G_ERAS.map(function(e){ return {id:e.id, label:e.icon+' '+e.label.replace('steinzeit','-St.').replace('Metallzeit','Metall')}; }));
  return <div>
    <style>{FILM_CSS+'\n@keyframes gfBar{from{width:0}to{width:100%}}'}</style>
    <div style={{fontSize:13, color:G600, marginBottom:8, lineHeight:1.45}}>🎬 Schau dir zuerst den kleinen Film an: So hat sich das Leben von der Altsteinzeit bis zu den Kelten verändert.</div>
    <FilmPlayer/>
    <button data-vergleich-game="1" onClick={function(){ go('game', 'drei'); }} style={{display:'flex', alignItems:'center', gap:10, width:'100%', padding:'12px 14px', marginBottom:12, borderRadius:14, cursor:'pointer', textAlign:'left',
      border:'2px solid '+CB, background:'linear-gradient(135deg,'+CL+',#fef3c7)'}}>
      <span style={{fontSize:28}}>🎯</span>
      <div style={{flex:1}}><div style={{fontWeight:'bold', fontSize:14, color:C2}}>Zuordnen-Spiel</div><div style={{fontSize:12, color:C1}}>Schiebe die Kärtchen in die richtige Zeit</div></div>
      <span style={{color:C1}}>›</span>
    </button>
    <div style={{fontWeight:'bold', fontSize:14, color:C2, margin:'4px 0 6px'}}>📋 Die drei Zeiten auf einen Blick</div>
    <EraTimeline/>
    <div style={{display:'flex', gap:4, marginBottom:10, flexWrap:'wrap'}}>
      {tabs.map(function(t){
        var on = mode===t.id;
        return <button key={t.id} data-compare-tab={t.id} onClick={function(){ setMode(t.id); }} style={{flex:'1 1 auto', padding:'7px 8px', borderRadius:16, fontSize:12, fontWeight:'bold', cursor:'pointer',
          border:'1.5px solid '+(on?C1:G200), background:on?C1:'white', color:on?'white':G700}}>{t.label}</button>;
      })}
    </div>
    {mode==='topic' ? <CompareByTopic/> : <CompareByEra era={mode}/>}
    <div style={card({background:CL, border:'1px solid '+CB, fontSize:13, color:C2, lineHeight:1.5})}>
      <b>💡 Merksatz:</b> Altsteinzeit = <b>nehmen</b>, was die Natur gibt. Jungsteinzeit = <b>anbauen, züchten, bleiben</b>. Metallzeit = <b>schmieden, handeln, herrschen</b>.
    </div>
  </div>;
}

// ─── Zuordnen-Spiel (Drag & Drop) ────────────────────────────────────────────
var PER_ERA = 4;
function makeRound(){
  var out = [];
  G_ERAS.forEach(function(e){ out = out.concat(shuffled(G_DREI.filter(function(it){ return it[1]===e.id; })).slice(0, PER_ERA)); });
  return shuffled(out).map(function(it, i){ return {id:i, text:it[0], era:it[1]}; });
}
function DreiGame({ onResult, onAgain }){
  var [items, setItems] = useState(makeRound);
  var [placed, setPlaced] = useState({});   // id -> true (richtig abgelegt)
  var [missed, setMissed] = useState({});   // id -> Anzahl Fehlversuche
  var [sel, setSel] = useState(null);       // angetippte Karte
  var [drag, setDrag] = useState(null);     // {id, x, y, dx, dy, moved}
  var [hover, setHover] = useState(null);
  var [msg, setMsg] = useState(null);
  var [shake, setShake] = useState(null);
  var sent = useRef(false), msgT = useRef(null);
  var left = items.filter(function(it){ return !placed[it.id]; });
  var done = left.length===0;
  var firstTry = items.filter(function(it){ return !missed[it.id]; }).length;

  useEffect(function(){ if(done && !sent.current){ sent.current = true; onResult(firstTry); } }, [done]);

  function say(t, good){ setMsg({t:t, good:good}); clearTimeout(msgT.current); msgT.current = setTimeout(function(){ setMsg(null); }, good?900:2200); }
  function drop(id, zone){
    var it = items[id];
    if(!it || placed[id] || !zone) return;
    var good = it.era===zone;
    tallyAnswer(good, false, CREDIT.choice);
    if(good){
      var pl = Object.assign({}, placed); pl[id] = true; setPlaced(pl); setSel(null);
      say(['✅ Richtig!','✅ Genau!','✅ Super!'][id%3], true);
    } else {
      var m = Object.assign({}, missed); m[id] = (m[id]||0)+1; setMissed(m);
      setShake(id); setTimeout(function(){ setShake(null); }, 650);
      say('❌ „'+it.text+'“ gehört nicht in die '+eraById(zone).label+'. Versuch es nochmal!', false);
    }
  }
  function zoneAt(x, y){
    var el = document.elementFromPoint(x, y);
    while(el && el!==document.body){ if(el.dataset && el.dataset.zone) return el.dataset.zone; el = el.parentNode; }
    return null;
  }
  function onDown(e, it){
    if(placed[it.id]) return;
    var r = e.currentTarget.getBoundingClientRect();
    try{ e.currentTarget.setPointerCapture(e.pointerId); }catch(err){}
    setDrag({id:it.id, x:e.clientX, y:e.clientY, sx:e.clientX, sy:e.clientY, dx:e.clientX-r.left, dy:e.clientY-r.top, w:r.width, moved:false});
  }
  function onMove(e){
    if(!drag) return;
    var moved = drag.moved || Math.abs(e.clientX-drag.sx)+Math.abs(e.clientY-drag.sy) > 8;
    setDrag(Object.assign({}, drag, {x:e.clientX, y:e.clientY, moved:moved}));
    if(moved) setHover(zoneAt(e.clientX, e.clientY));
  }
  function onUp(e){
    if(!drag) return;
    var d = drag; setDrag(null); setHover(null);
    if(d.moved) drop(d.id, zoneAt(e.clientX, e.clientY));
    else setSel(sel===d.id ? null : d.id);
  }
  function again(){ sent.current = false; setItems(makeRound()); setPlaced({}); setMissed({}); setSel(null); setMsg(null); if(onAgain) onAgain(); }

  if(done) return <div style={card({textAlign:'center'})} data-game-done="1">
    <style>{FILM_CSS}</style>
    <div style={{fontSize:44}}>{firstTry===items.length?'🏆':firstTry>=items.length*0.7?'👍':'💪'}</div>
    <div style={{fontWeight:900, fontSize:18, color:C2}}>{firstTry} von {items.length} beim ersten Versuch richtig</div>
    <div style={{fontSize:13, color:G600, margin:'4px 0 10px'}}>Alle Kärtchen liegen in der richtigen Zeit.</div>
    <button onClick={again} style={BtnStyle(C1,'white',{width:'100%', padding:'12px', fontSize:14, marginTop:6})}>Nochmal mit neuen Kärtchen</button>
  </div>;

  var dragIt = drag && drag.moved ? items[drag.id] : null;
  return <div onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={function(){ setDrag(null); setHover(null); }} data-drei="1">
    <style>{FILM_CSS}</style>
    <div style={{fontSize:13, color:G600, marginBottom:8, lineHeight:1.45}}>Schiebe jedes Kärtchen mit dem Finger in die richtige Zeit. Oder tippe erst das Kärtchen an und dann die Zeit.</div>
    <div style={{display:'flex', gap:5, marginBottom:10}}>
      {G_ERAS.map(function(e){
        var inZone = items.filter(function(it){ return placed[it.id] && it.era===e.id; });
        var hot = hover===e.id || (sel!=null && !drag);
        return <div key={e.id} data-zone={e.id} onClick={function(){ if(sel!=null) drop(sel, e.id); }}
          style={{flex:1, minHeight:150, borderRadius:12, padding:5, background:e.light, cursor:sel!=null?'pointer':'default',
            border:(hover===e.id?'3px solid ':'2px dashed ')+e.color, boxShadow:hot&&hover===e.id?'0 0 0 3px '+e.color+'44':'none', transition:'box-shadow .15s'}}>
          <div style={{textAlign:'center', marginBottom:4}}>
            <div style={{fontSize:20}}>{e.icon}</div>
            <div style={{fontSize:11, fontWeight:'bold', color:e.color, lineHeight:1.1}}>{e.label}</div>
          </div>
          {inZone.map(function(it){
            return <div key={it.id} data-placed={it.era} style={{fontSize:10.5, background:'white', border:'1px solid '+e.color, borderRadius:7, padding:'3px 4px', marginBottom:3, color:G900, lineHeight:1.2, textAlign:'center'}}>✓ {it.text}</div>;
          })}
        </div>;
      })}
    </div>
    <div style={{minHeight:26, marginBottom:6}}>
      {msg&&<div style={{fontSize:13, fontWeight:'bold', color:msg.good?'#166534':'#991b1b', background:msg.good?'#f0fdf4':'#fef2f2', borderRadius:8, padding:'5px 9px'}}>{msg.t}</div>}
    </div>
    <div style={{display:'flex', justifyContent:'space-between', fontSize:12, color:G500, marginBottom:6}}><span>Noch {left.length} Kärtchen</span><span>✅ {items.length-left.length}</span></div>
    <div style={{display:'flex', flexWrap:'wrap', gap:7}}>
      {left.map(function(it){
        var isSel = sel===it.id, isDrag = drag && drag.id===it.id && drag.moved;
        return <div key={it.id} data-chip-era={it.era} data-chip-id={it.id} className={shake===it.id?'gd-shake':''}
          onPointerDown={function(e){ onDown(e, it); }}
          style={{padding:'10px 12px', borderRadius:14, fontSize:13.5, fontWeight:'bold', cursor:'grab', touchAction:'none', userSelect:'none', WebkitUserSelect:'none',
            background:isSel?'#fef3c7':'white', border:'2px solid '+(isSel?C1:shake===it.id?'#dc2626':CB), color:G900, opacity:isDrag?0.3:1,
            boxShadow:isSel?'0 0 0 3px #fcd34d88':'0 1px 3px rgba(0,0,0,0.08)'}}>{it.text}</div>;
      })}
    </div>
    {dragIt&&<div style={{position:'fixed', left:drag.x-drag.dx, top:drag.y-drag.dy, width:drag.w, pointerEvents:'none', zIndex:999, padding:'10px 12px', borderRadius:14, fontSize:13.5, fontWeight:'bold',
      background:'#fef3c7', border:'2px solid '+C1, color:G900, boxShadow:'0 8px 20px rgba(0,0,0,0.25)', transform:'rotate(-3deg)', boxSizing:'border-box'}}>{dragIt.text}</div>}
  </div>;
}

export { VergleichScreen, DreiGame };

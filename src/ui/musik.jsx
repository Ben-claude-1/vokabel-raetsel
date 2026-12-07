// Musik (Klasse 7) — Mini-App für die Klassenarbeit nach der „Check-Liste Musik".
//
// Aufbau wie NaWi (roter Faden):
//   📖 Zeitreise mit Fis     Hörspiel-Geschichte in 9 Stationen zu Bach, mit Tönen,
//                            Klavier, Metronom und Fragen nach jedem Absatz
//   🏋️ Übungsraum            7 Übungen (Bassschlüssel, Oktaven, Kreuz & B, Tasten,
//                            Ganz/Halb, Takt-Werkstatt, Noten & Pausen); ⭐ nach 3 Runden ≥ 80 %
//   🗂️ Lernkarten · 🧠 Wissens-Check · 💡 Merk-Tricks
//   🎮 Spiele                Notenwort-Rätsel, Hör-Detektiv, Melodie nachspielen,
//                            Memory, Wahr/Falsch-Blitz, Bachs Lebensweg
//   🏆 Probe-Klassenarbeit   ab 75 % Fortschritt, mit Note
// Inhalte und Logik: core/musik.js. Töne: WebAudio (kein Download nötig).
import { CREDIT, tallyAnswer } from '../core/leitner.js';
import { kaDaysUntil, kaSubject } from '../core/ka-meta.js';
import {
  CLEF_BOTTOM, DRILL_GOOD, DRILL_NEEDED, M_BACHWEG, M_CARDS, M_DRILLS, M_MELODIES, M_QUESTIONS, M_STATIONS, M_TIPS, M_TOPICS, M_WORDS,
  SYM_BEATS, SYM_NAME, UNLOCK_PCT, baseName, cardBox, checkTyped, drillRound, drillState, emptyProgress, freqOf, genBass, genFehlt, genOktave,
  genSchritt, genTaktart, genTaste, genVorzeichen, genWert, mNorm, midiOf, musikGrade, musikLoad, musikProgress, musikSave, parseNote,
  pcOfName, pick, pickCards, pickQuestions, questionById, recordCard, recordQuestion, shuffled, typedVariant, uniqueGen, wordNotes,
} from '../core/musik.js';
import { useEffect, useMemo, useRef, useState } from '../core/react.js';
import { speakLong, ttsSupported } from '../core/tts.js';
import { BtnStyle, G100, G200, G400, G500, G600, G700, G900, GR, RE } from '../core/theme.js';

var C1 = '#6d28d9', C2 = '#3b0764', CL = '#f5f3ff', CB = '#ddd6fe', GOLD = '#f59e0b';
var GAME_CAP_PER_DAY = 3;

function today(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function card(extra){ return Object.assign({background:'white', borderRadius:14, border:'1px solid '+G200, padding:14, marginBottom:10, boxShadow:'0 1px 4px rgba(0,0,0,0.05)'}, extra||{}); }
function tile(extra){ return Object.assign({display:'flex', alignItems:'center', gap:12, width:'100%', padding:'12px 14px', marginBottom:8, borderRadius:14, border:'1px solid '+G200, background:'white', cursor:'pointer', textAlign:'left', touchAction:'manipulation', boxShadow:'0 1px 4px rgba(0,0,0,0.06)'}, extra||{}); }

// ─── Töne (WebAudio) ─────────────────────────────────────────────────────────
var actx = null;
function audio(){
  try {
    if(!actx){ var C = window.AudioContext || window.webkitAudioContext; if(!C) return null; actx = new C(); }
    if(actx.state==='suspended') actx.resume();
    return actx;
  } catch(e){ return null; }
}
// Klavierähnlicher Ton: Grundton + zwei leise Obertöne, kurzer Anschlag, Ausklingen.
function tone(midi, at, dur, vol){
  var c = audio(); if(!c) return;
  var t = c.currentTime + (at||0), f = freqOf(midi);
  [[1,'triangle',1],[2,'sine',0.35],[3,'sine',0.15]].forEach(function(h){
    var o = c.createOscillator(), g = c.createGain();
    o.type = h[1]; o.frequency.value = f*h[0];
    var v = (vol||0.22)*h[2];
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t+0.012); g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t+dur+0.05);
  });
}
function click(at, accent){
  var c = audio(); if(!c) return;
  var t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
  o.type = 'square'; o.frequency.value = accent ? 1760 : 1046;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(accent?0.25:0.1, t+0.004); g.gain.exponentialRampToValueAtTime(0.0001, t+0.07);
  o.connect(g); g.connect(c.destination); o.start(t); o.stop(t+0.1);
}
function toMidi(n){ if(typeof n==='number') return n; var p = parseNote(n); return p ? midiOf(p) : null; }
// Liste von Tönen ('c4', 'h4b', Midi-Zahl, null = Pause) nacheinander spielen.
function playNotes(list, step){
  step = step || 0.5; var t = 0;
  (list||[]).forEach(function(n){ var m = toMidi(n); if(m!=null) tone(m, t, step*1.7); t += step; });
  return t;
}
// Tonnamen einer Melodie → Midi, jeweils der nächstgelegene Ton (kleinster Sprung).
function melodyMidi(names){
  var prev = 65, out = [];
  names.forEach(function(nm){
    var pc = pcOfName(nm), best = null;
    for(var m=55; m<=84; m++) if(m%12===pc && (best==null || Math.abs(m-prev) < Math.abs(best-prev))) best = m;
    out.push(best); prev = best;
  });
  return out;
}

// ─── Vorlesen (wie NaWi, eigener Schalter) ───────────────────────────────────
var activeStop = null;
function stopReading(){ if(activeStop){ var f = activeStop; activeStop = null; f(); } }
var AUTO_KEY = 'musik_fis_autoread';
function autoReadOn(){ try{ return localStorage.getItem(AUTO_KEY)==='1'; }catch(e){ return false; } }
function setAutoRead(on){ try{ localStorage.setItem(AUTO_KEY, on?'1':'0'); }catch(e){} }
function useReader(){
  var [on, setOn] = useState(false);
  var mine = useRef(null);
  function stop(){ if(mine.current && activeStop===mine.current) stopReading(); }
  function start(text, opts){
    stopReading();
    var cancel = null;
    var self = function(){ if(cancel) cancel(); setOn(false); };
    mine.current = self; activeStop = self;
    setOn(true);
    cancel = speakLong(text, Object.assign({}, opts||{}, {onEnd:function(){ if(activeStop===self) activeStop = null; setOn(false); }}));
  }
  useEffect(function(){ return stop; }, []);
  return {on:on, start:start, stop:stop};
}
function ReadButton({ text, label, style }){
  var r = useReader();
  if(!ttsSupported() || !text) return null;
  return <button type="button" aria-label={r.on ? 'Vorlesen stoppen' : 'Vorlesen'} data-read={r.on?'on':'off'}
    onClick={function(e){ e.stopPropagation(); if(r.on) r.stop(); else r.start(text); }}
    style={Object.assign({border:'1px solid '+(r.on?C1:CB), background:r.on?C1:'white', color:r.on?'white':C1, borderRadius:16,
      padding:label?'4px 10px':'3px 8px', fontSize:label?12.5:14, lineHeight:1.2, cursor:'pointer', touchAction:'manipulation', flexShrink:0, fontWeight:'bold'}, style||{})}>
    {r.on ? '⏹' : '🔊'}{label ? ' '+(r.on ? 'Stopp' : label) : ''}
  </button>;
}
var FIS_VOICE = {pitch:1.15};
// Symbole fürs Vorlesen in Wörter (die Systemstimme kennt ♯/♭/′ nicht).
function speakable(t){
  return String(t).replace(/♯/g,' Kreuz').replace(/♭/g,' B').replace(/([a-h])″/g,'$1 zwei Strich').replace(/([a-h])′/g,'$1 Strich')
    .replace(/⊔/g,'eckige Klammer').replace(/(\d)\/4/g,'$1 Viertel');
}
function PlayButton({ notes, label, step, style }){
  if(!notes || !notes.length) return null;
  return <button type="button" data-play="1" onClick={function(e){ e.stopPropagation(); stopReading(); playNotes(notes, step); }}
    style={Object.assign({border:'1px solid '+CB, background:'white', color:C1, borderRadius:16, padding:'5px 12px', fontSize:13, fontWeight:'bold', cursor:'pointer', touchAction:'manipulation'}, style||{})}>
    🎵 {label||'Anhören'}</button>;
}

// ─── Notensystem (SVG) ───────────────────────────────────────────────────────
// items: {n:'g4', v:'q'} Note · {r:'h'} Pause · {bar:true} Taktstrich · {gap:true} Lücke „?“
function Staff({ clef, items, time, end, color, maxWidth }){
  clef = clef || 'treble';
  var TOP = 30, BOT = TOP+40, b = CLEF_BOTTOM[clef] || CLEF_BOTTOM.treble;
  var x0 = (clef==='none' ? 14 : 46) + (time ? 24 : 0), x = x0, xs = [];
  (items||[]).forEach(function(it){ if(it.bar){ xs.push(x+2); x += 16; } else { xs.push(x+14); x += 38; } });
  var W = Math.max(x + (end ? 16 : 8), 110), H = 112;
  function yOf(d){ return BOT - (d-b)*5; }
  var line3 = yOf(b+4), line4 = yOf(b+6), col = color || G900;
  var els = [];
  for(var i=0;i<5;i++) els.push(<line key={'l'+i} x1={4} x2={W-4} y1={TOP+i*10} y2={TOP+i*10} stroke={G700} strokeWidth={1}/>);
  if(clef==='bass'){
    els.push(<g key="clef"><circle cx={13} cy={line4} r={3.6} fill={G900}/>
      <path d={'M13 '+line4+' C 13 '+(line4-13)+', 33 '+(line4-13)+', 33 '+(line4+1)+' C 33 '+(line4+15)+', 22 '+(line4+26)+', 8 '+(line4+33)} fill="none" stroke={G900} strokeWidth={3}/>
      <circle cx={39} cy={line4-5} r={2.2} fill={G900}/><circle cx={39} cy={line4+5} r={2.2} fill={G900}/></g>);
  } else if(clef==='treble'){
    els.push(<text key="clef" x={4} y={BOT+13} fontSize={62} fill={G900} style={{fontFamily:'"Apple Symbols","Noto Music","Segoe UI Symbol",serif'}}>𝄞</text>);
  }
  if(time){ var tp = time.split('/');
    els.push(<text key="t1" x={x0-20} y={TOP+18} fontSize={21} fontWeight="bold" textAnchor="middle" fill={G900} style={{fontFamily:'Georgia,serif'}}>{tp[0]}</text>);
    els.push(<text key="t2" x={x0-20} y={TOP+38} fontSize={21} fontWeight="bold" textAnchor="middle" fill={G900} style={{fontFamily:'Georgia,serif'}}>{tp[1]}</text>);
  }
  (items||[]).forEach(function(it, k){
    var cx = xs[k], c = it.c || col;
    if(it.bar){ els.push(<line key={'b'+k} x1={cx} x2={cx} y1={TOP} y2={BOT} stroke={G900} strokeWidth={1.4}/>); return; }
    if(it.gap){ els.push(<g key={'g'+k}><rect x={cx-12} y={TOP+4} width={24} height={32} rx={5} fill="#fef9c3" stroke={GOLD} strokeWidth={1.6} strokeDasharray="4 3"/>
      <text x={cx} y={TOP+27} fontSize={18} fontWeight="bold" textAnchor="middle" fill="#92400e">?</text></g>); return; }
    if(it.r){
      var r = it.r, R = null;
      if(r==='w') R = <rect x={cx-7} y={line4} width={14} height={5} fill={c}/>;
      if(r==='h') R = <rect x={cx-7} y={line3-5} width={14} height={5} fill={c}/>;
      if(r==='q') R = <path d={'M'+(cx-2)+' '+(TOP+5)+' L'+(cx+4)+' '+(TOP+13)+' L'+(cx-2)+' '+(TOP+20)+' L'+(cx+4)+' '+(TOP+27)+' Q'+(cx-7)+' '+(TOP+24)+' '+(cx)+' '+(TOP+35)} fill="none" stroke={c} strokeWidth={2.8} strokeLinejoin="round"/>;
      if(r==='e') R = <g><circle cx={cx-3} cy={line3-5} r={2.8} fill={c}/><path d={'M'+(cx-3)+' '+(line3-3)+' Q'+(cx+1)+' '+(line3-2)+' '+(cx+4)+' '+(line3-8)+' L'+(cx-2)+' '+(line3+12)} fill="none" stroke={c} strokeWidth={1.9}/></g>;
      els.push(<g key={'r'+k} data-sym={'r'+r}>{R}</g>); return;
    }
    var pn = parseNote(it.n); if(!pn) return;
    var d = pn.o*7 + pn.l, cy = yOf(d), v = it.v || 'w', hollow = v==='w' || v==='h';
    for(var lg=b-2; lg>=d; lg-=2) els.push(<line key={'lg'+k+'-'+lg} x1={cx-11} x2={cx+11} y1={yOf(lg)} y2={yOf(lg)} stroke={G900} strokeWidth={1.3}/>);
    for(var lh=b+10; lh<=d; lh+=2) els.push(<line key={'lh'+k+'-'+lh} x1={cx-11} x2={cx+11} y1={yOf(lh)} y2={yOf(lh)} stroke={G900} strokeWidth={1.3}/>);
    var g = [];
    if(pn.acc) g.push(<text key="a" x={cx-19} y={cy+6} fontSize={17} fill={c}>{pn.acc>0?'♯':'♭'}</text>);
    g.push(<ellipse key="h" cx={cx} cy={cy} rx={v==='w'?7:6.2} ry={4.5} transform={'rotate(-20 '+cx+' '+cy+')'} fill={hollow?'white':c} stroke={c} strokeWidth={v==='w'?2.4:1.6}/>);
    if(v!=='w'){
      var down = d >= b+4, sx = down ? cx-5.6 : cx+5.6, sy = down ? cy+32 : cy-32;
      g.push(<line key="s" x1={sx} x2={sx} y1={cy} y2={sy} stroke={c} strokeWidth={1.5}/>);
      if(v==='e') g.push(<path key="f" d={down ? 'M'+sx+' '+sy+' C '+(sx+2)+' '+(sy-8)+', '+(sx+11)+' '+(sy-10)+', '+(sx+8)+' '+(sy-22) : 'M'+sx+' '+sy+' C '+(sx+2)+' '+(sy+8)+', '+(sx+11)+' '+(sy+10)+', '+(sx+8)+' '+(sy+22)} fill="none" stroke={c} strokeWidth={2}/>);
    }
    els.push(<g key={'n'+k} data-note={it.n}>{g}</g>);
  });
  if(end) els.push(<g key="end"><line x1={W-10} x2={W-10} y1={TOP} y2={BOT} stroke={G900} strokeWidth={1.2}/><line x1={W-5} x2={W-5} y1={TOP} y2={BOT} stroke={G900} strokeWidth={3.5}/></g>);
  return <svg viewBox={'0 0 '+W+' '+H} data-staff={clef} style={{width:'100%', maxWidth:maxWidth||Math.min(440, W*1.6), display:'block', margin:'0 auto'}}>{els}</svg>;
}
function symItems(s){ return s.charAt(0)==='n' ? [{n:'h4', v:s.charAt(1)}] : [{r:s.charAt(1)}]; }

// ─── Klavier (SVG) ───────────────────────────────────────────────────────────
// Tippen spielt den Ton und meldet die Midi-Nummer. marks: {midi: Farbe}
var WHITE_SEMI = [0,2,4,5,7,9,11];
function Piano({ octaves, onTap, marks, labels, from }){
  octaves = octaves || 2; from = from || 60;
  var nW = octaves*7 + 1, ww = 30, bw = 18, H = 110, W = nW*ww;
  var whites = [], blacks = [];
  for(var i=0;i<nW;i++){
    var m = from + Math.floor(i/7)*12 + WHITE_SEMI[i%7];
    whites.push({m:m, x:i*ww, l:'cdefgah'.charAt(i%7)});
    if([0,1,3,4,5].indexOf(i%7)>=0 && i<nW-1) blacks.push({m:m+1, x:(i+1)*ww - bw/2, nm:baseName(i%7, 1)+'/'+baseName((i%7)+1, -1)});
  }
  function tap(m, e){ e.preventDefault(); tone(m, 0, 0.9); if(onTap) onTap(m); }
  marks = marks || {};
  return <svg viewBox={'0 0 '+W+' '+(H+2)} data-piano="1" style={{width:'100%', maxWidth:W*1.25, display:'block', margin:'0 auto', touchAction:'manipulation', userSelect:'none'}}>
    {whites.map(function(k){ return <g key={k.m} data-key={k.m} onPointerDown={function(e){ tap(k.m, e); }} style={{cursor:'pointer'}}>
      <rect x={k.x+0.5} y={0.5} width={ww-1} height={H} rx={3} fill={marks[k.m]||'white'} stroke={G400}/>
      {labels&&<text x={k.x+ww/2} y={H-8} fontSize={12} textAnchor="middle" fill={G600} fontWeight="bold">{k.l}</text>}
    </g>; })}
    {blacks.map(function(k){ return <g key={k.m} data-key={k.m} onPointerDown={function(e){ tap(k.m, e); }} style={{cursor:'pointer'}}>
      <rect x={k.x} y={0.5} width={bw} height={H*0.62} rx={2} fill={marks[k.m]||'#1f2937'} stroke="#111"/>
      {labels==='all'&&<text x={k.x+bw/2} y={H*0.62-6} fontSize={6.5} textAnchor="middle" fill="white">{k.nm}</text>}
    </g>; })}
  </svg>;
}

// ─── Metronom zum Mitzählen ──────────────────────────────────────────────────
function Metronome({ beats, bars, bpm, auto, onEnd }){
  bars = bars || 2; bpm = bpm || 96;
  var [cur, setCur] = useState(-1);
  var timers = useRef([]);
  function stop(){ timers.current.forEach(clearTimeout); timers.current = []; setCur(-1); }
  function start(){
    stop(); stopReading();
    var step = 60/bpm, n = beats*bars;
    for(var i=0;i<n;i++){
      click(i*step, i%beats===0);
      (function(i){ timers.current.push(setTimeout(function(){ setCur(i); }, i*step*1000)); })(i);
    }
    timers.current.push(setTimeout(function(){ setCur(-1); if(onEnd) onEnd(); }, n*step*1000+150));
  }
  useEffect(function(){ if(auto) start(); return stop; }, []);
  return <div style={{display:'flex', alignItems:'center', gap:10, flexWrap:'wrap'}}>
    <button type="button" data-metro="1" onClick={start} style={{border:'1px solid '+CB, background:'white', color:C1, borderRadius:16, padding:'5px 12px', fontSize:13, fontWeight:'bold', cursor:'pointer', touchAction:'manipulation'}}>🥁 {auto?'Nochmal':'Mitzählen'}</button>
    {beats>0&&!auto&&<div style={{display:'flex', gap:5}}>
      {Array.from({length:beats}).map(function(_, i){ var on = cur>=0 && cur%beats===i;
        return <span key={i} style={{width:26, height:26, borderRadius:13, display:'flex', alignItems:'center', justifyContent:'center', fontWeight:'bold', fontSize:13,
          background:on?(i===0?C1:'#a78bfa'):G100, color:on?'white':G500, transform:on&&i===0?'scale(1.2)':'none', transition:'transform .08s'}}>{i+1}</span>; })}
    </div>}
  </div>;
}

// ─── Fragen ──────────────────────────────────────────────────────────────────
function questionSpeech(q, order){
  var t = q.q;
  if(q.t==='mc' && order) t += ' ' + order.map(function(i, k){ return 'Möglichkeit '+(k+1)+'. '+q.o[i]+'.'; }).join(' ');
  if(q.t==='tf') t += ' Stimmt das, oder stimmt das nicht?';
  if(q.t==='order' && order) t += ' Die Begriffe. ' + order.map(function(i){ return q.a[i]+'.'; }).join(' ');
  return speakable(t);
}
function Figure({ fig }){
  if(!fig) return null;
  if(fig.staff) return <div style={{margin:'0 0 10px', background:'#fffdf7', borderRadius:10, border:'1px solid #f5efe0', padding:'4px 6px'}}><Staff clef={fig.staff.clef} items={fig.staff.items} time={fig.staff.time} end={fig.staff.end}/></div>;
  if(fig.sym) return <div style={{margin:'0 0 10px', background:'#fffdf7', borderRadius:10, border:'1px solid #f5efe0', padding:'4px 6px'}}><Staff clef="treble" items={symItems(fig.sym)} maxWidth={200}/></div>;
  if(fig.keys){ var marks = {}; fig.keys.forEach(function(n){ marks[toMidi(n)] = '#c4b5fd'; });
    return <div style={{margin:'0 0 10px'}}><Piano octaves={2} marks={marks} labels={true}/></div>; }
  return null;
}
function SmartQuestion({ p, q, onDone }){
  var [qq] = useState(function(){ return typedVariant(p, q); });
  return <QuestionCard q={qq} onDone={onDone}/>;
}
var NOTE_BTNS = ['c','d','e','f','g','a','h'];
function QuestionCard({ q, onDone, compact }){
  var [ans, setAns] = useState(null);
  var [input, setInput] = useState('');
  var [picked, setPicked] = useState([]);
  var [tapped, setTapped] = useState(null);
  var order = useMemo(function(){
    if(q.t==='mc') return q.keepOrder ? q.o.map(function(_,i){ return i; }) : shuffled(q.o.map(function(_,i){ return i; }));
    if(q.t==='order') return shuffled(q.a.map(function(_,i){ return i; }));
    return null;
  }, [q.id]);
  var inputRef = useRef(null);
  useEffect(function(){ if(q.t==='type' && inputRef.current) inputRef.current.focus({preventScroll:true}); }, [q.id]);

  function finish(ok, extra){
    tallyAnswer(ok, !!(extra&&extra.skip), q.t==='type'||q.t==='order' ? CREDIT.typed : CREDIT.choice);
    setAns(Object.assign({ok:ok}, extra||{}));
    if(q.play && q.t!=='key') setTimeout(function(){ playNotes(q.play); }, 150);
  }
  function pickOrder(i){
    if(ans) return;
    var n = picked.concat([i]); setPicked(n);
    if(n.length===q.a.length) finish(n.every(function(x, k){ return x===k; }));
  }
  var showRight = q.t==='type' ? (q.show||q.a[0]) : q.t==='note' ? q.a : q.t==='key' ? q.a : null;
  var fb = ans && <div style={{marginTop:12, padding:'10px 12px', borderRadius:10, background:ans.ok?'#f0fdf4':'#fef2f2', border:'1px solid '+(ans.ok?'#86efac':'#fca5a5')}}>
    <div style={{fontWeight:'bold', fontSize:14, color:ans.ok?'#166534':'#991b1b', marginBottom:4}}>
      {ans.ok ? (ans.typo ? '✅ Richtig! (Achte auf die Schreibweise)' : ['✅ Super!','✅ Richtig!','✅ Genau!','✅ Stark!'][Math.floor(Math.random()*4)]) : '❌ Nicht ganz.'}
    </div>
    {showRight&&(!ans.ok||ans.typo)&&<div style={{fontSize:13, marginBottom:4}}>Richtig: <b>{showRight}</b></div>}
    {q.t==='order'&&!ans.ok&&<div style={{fontSize:12, marginBottom:4}}>Richtig: <b>{q.a.join(' → ')}</b></div>}
    <div style={{display:'flex', gap:8, alignItems:'flex-start'}}>
      <div style={{flex:1, fontSize:12.5, color:G600, lineHeight:1.45}}>{q.x}</div>
      <ReadButton text={speakable((showRight&&(!ans.ok||ans.typo) ? 'Richtig ist: '+showRight+'. ' : '')+(q.x||''))}/>
    </div>
    {q.play&&<div style={{marginTop:6}}><PlayButton notes={q.play}/></div>}
    <button onClick={function(){ onDone(ans.ok); }} style={BtnStyle(C1,'white',{width:'100%', padding:'11px', fontSize:15, marginTop:10})}>Weiter ▶</button>
  </div>;

  var keyMarks = {};
  if(q.t==='key' && tapped!=null){
    keyMarks[tapped] = ans && ans.ok ? '#86efac' : '#fca5a5';
    if(ans && !ans.ok){ var want = pcOfName(q.a); for(var m=60;m<=84;m++) if(m%12===want) keyMarks[m] = '#86efac'; }
  }

  return <div style={card(compact?{padding:12}:null)} data-q={q.id}>
    <div style={{fontSize:11, color:G400, marginBottom:4}}>{(M_TOPICS[q.topic]||{}).icon} {(M_TOPICS[q.topic]||{}).label}</div>
    <div style={{display:'flex', gap:8, alignItems:'flex-start', marginBottom:10}}>
      <div style={{flex:1, fontSize:15.5, fontWeight:'bold', color:G900, lineHeight:1.4}}>{q.q}</div>
      <ReadButton text={questionSpeech(q, order)}/>
    </div>
    {q.fromMc&&<div style={{fontSize:12, color:'#0e7490', background:'#ecfeff', border:'1px solid #a5f3fc', borderRadius:8, padding:'5px 9px', marginBottom:10}}>✍️ Das kannst du schon! Schreib die Antwort jetzt selbst auf.</div>}
    <Figure fig={q.fig}/>

    {q.t==='mc'&&order.map(function(i){
      var isA = i===q.a, chosen = ans && ans.given===i;
      var bg = !ans ? 'white' : isA ? '#dcfce7' : chosen ? '#fee2e2' : 'white';
      var bd = !ans ? G200 : isA ? GR : chosen ? RE : G200;
      return <button key={i} data-opt={i===q.a?'right':'wrong'} disabled={!!ans} onClick={function(){ finish(i===q.a, {given:i}); }}
        style={{display:'block', width:'100%', textAlign:'left', padding:'11px 12px', marginBottom:7, borderRadius:10, border:'2px solid '+bd, background:bg, fontSize:14, color:G900, cursor:ans?'default':'pointer', touchAction:'manipulation'}}>{q.o[i]}</button>;
    })}

    {q.t==='tf'&&<div style={{display:'flex', gap:8}}>
      {[true,false].map(function(v){
        var chosen = ans && ans.given===v, isA = v===q.a;
        return <button key={String(v)} data-opt={v===q.a?'right':'wrong'} disabled={!!ans} onClick={function(){ finish(v===q.a, {given:v}); }}
          style={{flex:1, padding:'14px 8px', borderRadius:12, fontSize:15, fontWeight:'bold', cursor:ans?'default':'pointer', touchAction:'manipulation',
            border:'2px solid '+(!ans?G200:isA?GR:chosen?RE:G200), background:!ans?'white':isA?'#dcfce7':chosen?'#fee2e2':'white'}}>
          {v ? '👍 Stimmt' : '👎 Stimmt nicht'}</button>;
      })}
    </div>}

    {q.t==='note'&&<div style={{display:'flex', gap:5}}>
      {NOTE_BTNS.map(function(l){
        var isA = l===q.a, chosen = ans && ans.given===l;
        return <button key={l} data-opt={isA?'right':'wrong'} disabled={!!ans} onClick={function(){ finish(isA, {given:l}); }}
          style={{flex:1, padding:'13px 0', borderRadius:10, fontSize:18, fontWeight:'bold', cursor:ans?'default':'pointer', touchAction:'manipulation',
            border:'2px solid '+(!ans?G200:isA?GR:chosen?RE:G200), background:!ans?'white':isA?'#dcfce7':chosen?'#fee2e2':'white', color:G900}}>{l}</button>;
      })}
    </div>}

    {q.t==='key'&&<div>
      <Piano octaves={2} marks={keyMarks} labels={!!ans} onTap={function(m){ if(ans) return; setTapped(m); finish(m%12===pcOfName(q.a), {given:m}); }}/>
      {!ans&&<div style={{fontSize:11, color:G400, textAlign:'center', marginTop:4}}>Tippe auf die richtige Taste</div>}
    </div>}

    {q.t==='type'&&<div>
      <input ref={inputRef} value={input} disabled={!!ans} onChange={function(e){ setInput(e.target.value); }}
        onKeyDown={function(e){ if(e.key==='Enter' && input.trim() && !ans){ var r=checkTyped(q,input); finish(!!r,{typo:r==='typo'}); } }}
        autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="Antwort eintippen"
        style={{width:'100%', boxSizing:'border-box', padding:'11px 12px', borderRadius:10, border:'2px solid '+G200, fontSize:16}}/>
      {!ans&&<div style={{display:'flex', gap:8, marginTop:8}}>
        <button onClick={function(){ finish(false,{skip:true}); }} style={BtnStyle(G100,G600,{flex:1, padding:'10px'})}>🤷 Weiß nicht</button>
        <button disabled={!input.trim()} onClick={function(){ var r=checkTyped(q,input); finish(!!r,{typo:r==='typo'}); }} style={BtnStyle(C1,'white',{flex:2, padding:'10px', fontSize:14, opacity:input.trim()?1:0.5})}>Prüfen ✔</button>
      </div>}
    </div>}

    {q.t==='order'&&<div>
      <div style={{minHeight:40, padding:8, borderRadius:10, background:G100, marginBottom:8, display:'flex', flexWrap:'wrap', gap:5, alignItems:'center'}}>
        {picked.length===0&&<span style={{fontSize:12, color:G400}}>Tippe die Begriffe der Reihe nach an …</span>}
        {picked.map(function(i, k){
          var bad = ans && i!==k;
          return <span key={k} onClick={function(){ if(!ans) setPicked(picked.slice(0,k)); }}
            style={{padding:'5px 9px', borderRadius:14, fontSize:12.5, fontWeight:'bold', background:ans?(bad?'#fee2e2':'#dcfce7'):'white', border:'1px solid '+(ans?(bad?RE:GR):G200), cursor:ans?'default':'pointer'}}>{k+1}. {q.a[i]}</span>;
        })}
      </div>
      {!ans&&<div style={{display:'flex', flexWrap:'wrap', gap:6}}>
        {order.filter(function(i){ return picked.indexOf(i)<0; }).map(function(i){
          return <button key={i} data-ord={i} onClick={function(){ pickOrder(i); }} style={{padding:'9px 12px', borderRadius:16, border:'2px solid '+G200, background:'white', fontSize:13.5, fontWeight:'bold', cursor:'pointer', touchAction:'manipulation'}}>{q.a[i]}</button>;
        })}
      </div>}
      {!ans&&picked.length>0&&<div style={{fontSize:11, color:G400, marginTop:6}}>Vertippt? Tippe oben auf einen Begriff, um ab dort neu zu wählen.</div>}
    </div>}

    {fb}
  </div>;
}

// Takt-Baukasten: Noten/Pausen antippen, bis der Takt genau voll ist.
var BUILD_BTNS = [['nw','𝅝','ganze Note'],['nh','𝅗𝅥','halbe Note'],['nq','♩','Viertel'],['ne','♪','Achtel'],['rw','','ganze Pause'],['rh','','halbe Pause'],['rq','𝄽','Viertelpause'],['re','𝄾','Achtelpause']];
function BuildCard({ q, onDone }){
  var [seq, setSeq] = useState([]);
  var [ans, setAns] = useState(null);
  var needRest = useMemo(function(){ return Math.random()<0.5; }, [q.id]);
  var sum = seq.reduce(function(a, s){ return a + SYM_BEATS[s]; }, 0);
  var MEL = ['g4','a4','h4','c5','a4','f4','e4','d5'];
  function add(s){
    if(ans) return;
    var n = seq.concat([s]), tot = sum + SYM_BEATS[s];
    setSeq(n);
    if(tot > q.beats){ tallyAnswer(false, false, CREDIT.typed); setAns({ok:false, why:'Zu viel! '+fmtBeats(tot)+' statt '+q.beats+' Viertel.'}); return; }
    if(tot === q.beats){
      var hasRest = n.some(function(x){ return x.charAt(0)==='r'; });
      var ok = !needRest || hasRest;
      tallyAnswer(ok, false, CREDIT.typed);
      setAns({ok:ok, why: ok ? 'Genau '+q.beats+' Viertel — der Takt ist voll!' : 'Der Takt ist voll, aber es fehlt die Pause.'});
      if(ok){ var t=0, step=60/96; n.forEach(function(x){ if(x.charAt(0)==='n') tone(midiOf(parseNote(MEL[t%MEL.length])), t*step, 0.5); t += SYM_BEATS[x]; }); }
    }
  }
  var items = seq.map(function(s, i){ return s.charAt(0)==='n' ? {n:MEL[i%MEL.length], v:s.charAt(1)} : {r:s.charAt(1)}; });
  return <div style={card()} data-q={q.id}>
    <div style={{fontSize:11, color:G400, marginBottom:4}}>🥁 Takt-Werkstatt</div>
    <div style={{fontSize:15.5, fontWeight:'bold', color:G900, lineHeight:1.4, marginBottom:8}}>Baue einen {q.beats}/4-Takt{needRest?' mit mindestens einer Pause':''}.</div>
    <div style={{background:'#fffdf7', borderRadius:10, border:'1px solid #f5efe0', padding:'4px 6px', marginBottom:8}}>
      <Staff clef="treble" time={q.beats+'/4'} items={items.length?items.concat([{bar:true}]):[{gap:true}]}/>
    </div>
    <div style={{height:12, borderRadius:6, background:G100, marginBottom:8, overflow:'hidden', position:'relative'}}>
      <div style={{height:'100%', width:Math.min(100, sum/q.beats*100)+'%', background:sum>q.beats?RE:sum===q.beats?GR:'#a78bfa', transition:'width .2s'}}/>
      <div style={{position:'absolute', inset:0, fontSize:9.5, fontWeight:'bold', textAlign:'center', color:G700, lineHeight:'12px'}}>{fmtBeats(sum)} von {q.beats} Vierteln</div>
    </div>
    {!ans&&<div style={{display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:6}}>
      {BUILD_BTNS.map(function(b){ return <button key={b[0]} data-sym-btn={b[0]} onClick={function(){ add(b[0]); }}
        style={{padding:'4px 2px', borderRadius:10, border:'2px solid '+G200, background:'white', cursor:'pointer', touchAction:'manipulation'}}>
        <Staff clef="none" items={symItems(b[0])} maxWidth={70}/>
        <div style={{fontSize:10, color:G600, marginTop:-4}}>{b[2]}</div></button>; })}
    </div>}
    {!ans&&seq.length>0&&<button onClick={function(){ setSeq(seq.slice(0,-1)); }} style={BtnStyle(G100,G600,{width:'100%', padding:'8px', marginTop:8})}>↩ Letzte entfernen</button>}
    {ans&&<div style={{marginTop:10, padding:'10px 12px', borderRadius:10, background:ans.ok?'#f0fdf4':'#fef2f2', border:'1px solid '+(ans.ok?'#86efac':'#fca5a5')}}>
      <div style={{fontWeight:'bold', fontSize:14, color:ans.ok?'#166534':'#991b1b'}}>{ans.ok?'✅ ':'❌ '}{ans.why}</div>
      <div style={{fontSize:12.5, color:G600, marginTop:4}}>Ganze = 4, Halbe = 2, Viertel = 1, Achtel = ½ — Pausen genauso.</div>
      <button onClick={function(){ onDone(ans.ok); }} style={BtnStyle(C1,'white',{width:'100%', padding:'11px', fontSize:15, marginTop:10})}>Weiter ▶</button>
    </div>}
  </div>;
}
function fmtBeats(b){ return b===Math.floor(b) ? String(b) : (Math.floor(b)||'')+'½'; }
function AnyQuestion({ q, p, onDone }){
  if(q.t==='build') return <BuildCard q={q} onDone={onDone}/>;
  return p ? <SmartQuestion p={p} q={q} onDone={onDone}/> : <QuestionCard q={q} onDone={onDone}/>;
}

// ─── Startseite ──────────────────────────────────────────────────────────────
function nextStep(p){
  for(var i=0;i<M_STATIONS.length;i++){
    var s = M_STATIONS[i];
    if(!(p.st[s.n] && p.st[s.n].done)) return {label:'Station '+s.n+': '+s.title, go:['station', s.n]};
  }
  for(var j=0;j<M_DRILLS.length;j++){
    var d = M_DRILLS[j], ds = drillState(p, d.id);
    if(ds.good < DRILL_NEEDED) return {label:'Übungsraum: '+d.title+' ('+ds.good+'/'+DRILL_NEEDED+' ⭐-Runden)', go:['drill', d.id]};
  }
  return {label:'Wissens-Check: 10 Fragen', go:['quiz']};
}
function TreasureChest({ prog, onOpen }){
  var pct = Math.min(100, Math.round(prog.pct/UNLOCK_PCT*100));
  if(prog.unlocked){
    return <button onClick={onOpen} className="musik-pulse" style={{width:'100%', border:'none', borderRadius:18, padding:'16px 14px', marginBottom:12, cursor:'pointer', textAlign:'left',
      background:'linear-gradient(135deg,#fde68a,#f59e0b 60%,#d97706)', boxShadow:'0 4px 18px rgba(245,158,11,0.45)', display:'flex', alignItems:'center', gap:12}}>
      <span style={{fontSize:44}}>🎁</span>
      <div style={{flex:1}}>
        <div style={{fontWeight:900, fontSize:17, color:'#78350f'}}>Probe-Klassenarbeit freigeschaltet!</div>
        <div style={{fontSize:12.5, color:'#78350f'}}>Teste dich wie in der echten Arbeit — mit Note.{!prog.reached && <span> Ab {UNLOCK_PCT} % Lernfortschritt gibt es 100 Bonuspunkte.</span>}</div>
      </div>
      <span style={{fontSize:22, color:'#78350f'}}>›</span>
    </button>;
  }
  return <button onClick={onOpen} data-chest="locked" style={{width:'100%', border:'2px dashed '+GOLD, borderRadius:18, padding:'14px', marginBottom:12, cursor:'pointer', textAlign:'left', background:'linear-gradient(135deg,#fffbeb,#fef3c7)', display:'block'}}>
    <div style={{display:'flex', alignItems:'center', gap:12}}>
      <span style={{fontSize:40}}>🔒</span>
      <div style={{flex:1}}>
        <div style={{fontWeight:900, fontSize:15.5, color:'#92400e'}}>Geheime Probe-Klassenarbeit</div>
        <div style={{fontSize:12, color:'#92400e'}}>Bei {UNLOCK_PCT} % Lernfortschritt springt die Schatzkiste auf — plus 100 Bonuspunkte! 💰</div>
      </div>
    </div>
    <div style={{height:14, borderRadius:7, background:'#fde68a', marginTop:10, overflow:'hidden', position:'relative'}}>
      <div style={{height:'100%', width:pct+'%', borderRadius:7, background:'linear-gradient(90deg,#f59e0b,#ea580c)', transition:'width .6s'}}/>
      <div style={{position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, fontWeight:'bold', color:'#78350f'}}>{prog.pct} % von {UNLOCK_PCT} %</div>
    </div>
  </button>;
}
function MusikHome({ p, go }){
  var prog = musikProgress(p);
  var meta = kaSubject('musik') || {};
  var days = meta.date ? kaDaysUntil(meta.date) : null;
  var d = (meta.date||'').split('-');
  var stDone = M_STATIONS.filter(function(s){ return p.st[s.n] && p.st[s.n].done; }).length;
  var stars = M_DRILLS.filter(function(x){ return drillState(p, x.id).good>=DRILL_NEEDED; }).length;
  var nx = nextStep(p);
  return <div>
    <div style={card({background:'linear-gradient(135deg,'+CL+',#ede9fe)', border:'1px solid '+CB, display:'flex', alignItems:'center', gap:12})}>
      <span style={{fontSize:34}}>📅</span>
      <div style={{flex:1}}>
        {meta.tentative
          ? <div><div style={{fontWeight:'bold', fontSize:14, color:C2}}>Musik-Arbeit: Termin folgt</div><div style={{fontSize:12.5, color:C1}}>Alles von der Check-Liste ist hier drin — fang schon mal an!</div></div>
          : <div><div style={{fontWeight:'bold', fontSize:14, color:C2}}>Klassenarbeit am {d[2]}.{d[1]}.</div>
              <div style={{fontSize:12.5, color:C1}}>{days>1 ? 'Noch '+days+' Tage — jeden Tag ein bisschen!' : days===1 ? 'Morgen ist es so weit — du schaffst das! 💪' : days===0 ? 'Heute ist die Arbeit — viel Erfolg! 🍀' : 'Die Arbeit ist geschafft. Wiederholen schadet nie!'}</div></div>}
      </div>
    </div>
    <TreasureChest prog={prog} onOpen={function(){ go('test'); }}/>
    <button data-next="1" onClick={function(){ go.apply(null, nx.go); }} style={tile({background:'linear-gradient(135deg,#ecfeff,#cffafe)', border:'1px solid #67e8f9'})}>
      <span style={{fontSize:26}}>👉</span>
      <div style={{flex:1}}><div style={{fontWeight:'bold', fontSize:13.5, color:'#155e75'}}>Als Nächstes</div><div style={{fontSize:12, color:'#0e7490'}}>{nx.label}</div></div>
      <span style={{color:'#0e7490'}}>›</span>
    </button>
    {[
      {id:'story', icon:'📖', title:'Zeitreise mit Fis', sub:'Hörspiel zu Bach · '+stDone+'/'+M_STATIONS.length+' Stationen', bar:prog.story},
      {id:'drills', icon:'🏋️', title:'Übungsraum', sub:'Noten lesen, Klavier, Takte bauen · '+stars+'/'+M_DRILLS.length+' ⭐', bar:prog.drills},
      {id:'cards', icon:'🗂️', title:'Lernkarten', sub:'Karte umdrehen · '+M_CARDS.filter(function(c){ return cardBox(p,c.id)>=2; }).length+'/'+M_CARDS.length+' sicher'},
      {id:'quiz', icon:'🧠', title:'Wissens-Check', sub:'10 Fragen — deine schwächsten zuerst', bar:prog.knowledge},
      {id:'games', icon:'🎮', title:'Spiele', sub:'Notenwörter, Hör-Detektiv, Melodien, Memory …'},
      {id:'tips', icon:'💡', title:'Merk-Tricks', sub:'Eselsbrücken für die Arbeit'},
    ].map(function(it){
      return <button key={it.id} data-tile={it.id} onClick={function(){ go(it.id); }} style={tile()}>
        <span style={{fontSize:26, flexShrink:0}}>{it.icon}</span>
        <div style={{flex:1}}>
          <div style={{fontWeight:'bold', fontSize:13.5, color:G900}}>{it.title}</div>
          <div style={{fontSize:11.5, color:G500}}>{it.sub}</div>
          {it.bar!=null&&<div style={{height:5, borderRadius:3, background:G100, marginTop:5}}><div style={{height:'100%', width:it.bar+'%', borderRadius:3, background:C1}}/></div>}
        </div>
        <span style={{color:G400}}>›</span>
      </button>;
    })}
    <div style={{fontSize:11, color:G400, textAlign:'center', marginTop:6}}>Fortschritt gesamt: {prog.pct} % · Geschichte {prog.story} % · Übungen {prog.drills} % · Wissen {prog.knowledge} %</div>
  </div>;
}

// ─── Geschichte: Zeitreise mit Fis ───────────────────────────────────────────
function FisFace({ size }){
  size = size || 42;
  return <svg viewBox="0 0 42 42" width={size} height={size} style={{flexShrink:0}}>
    <circle cx="21" cy="21" r="20" fill={CL} stroke={CB}/>
    <line x1="29" y1="25" x2="29" y2="4" stroke={C2} strokeWidth="2.4"/>
    <path d="M29 4 C 31 10, 38 11, 36 18" fill="none" stroke={C2} strokeWidth="2.4"/>
    <ellipse cx="21" cy="27" rx="9.5" ry="7" transform="rotate(-20 21 27)" fill={C2}/>
    <circle cx="18" cy="26" r="2" fill="white"/><circle cx="24" cy="24.5" r="2" fill="white"/>
    <circle cx="18.4" cy="26.3" r="0.9" fill={C2}/><circle cx="24.4" cy="24.8" r="0.9" fill={C2}/>
    <path d="M18 30 Q 21 32.5 25 29" fill="none" stroke="white" strokeWidth="1.2"/>
  </svg>;
}
function StoryMap({ p, go }){
  return <div>
    <div style={card({background:CL, border:'1px solid '+CB})}>
      <div style={{display:'flex', gap:10, alignItems:'center'}}>
        <FisFace size={46}/>
        <div style={{fontSize:13, color:C2, lineHeight:1.45}}><b>Fis, das Notenmännchen</b>, wohnt in Bachs Orgel in Leipzig. Reise mit ihm durch Bachs Leben — und lerne unterwegs alles für die Musik-Arbeit. Mit Tönen zum Anhören!</div>
      </div>
    </div>
    {M_STATIONS.map(function(s, i){
      var done = p.st[s.n] && p.st[s.n].done;
      var open = i===0 || (p.st[M_STATIONS[i-1].n] && p.st[M_STATIONS[i-1].n].done) || done;
      return <div key={s.n}>
        {i>0&&<div style={{width:4, height:14, background:open?C1:G200, margin:'-4px 0 4px 33px', borderRadius:2}}/>}
        <button data-station={s.n} disabled={!open} onClick={function(){ go('station', s.n); }} style={tile({opacity:open?1:0.5, cursor:open?'pointer':'default', border:'2px solid '+(done?'#86efac':open?'#c4b5fd':G200), background:done?'#f0fdf4':'white'})}>
          <span style={{width:40, height:40, borderRadius:20, background:done?GR:open?C1:G400, color:'white', display:'flex', alignItems:'center', justifyContent:'center', fontSize:20, flexShrink:0}}>{done?'✓':open?s.icon:'🔒'}</span>
          <div style={{flex:1}}>
            <div style={{fontSize:11, color:G400}}>Station {s.n}</div>
            <div style={{fontWeight:'bold', fontSize:14, color:G900}}>{s.title}</div>
            {done&&<div style={{fontSize:11, color:'#166534'}}>Geschafft · {Math.round((p.st[s.n].best||0)*100)} % beim ersten Versuch</div>}
          </div>
          {open&&<span style={{color:G400}}>›</span>}
        </button>
      </div>;
    })}
  </div>;
}
function FisReader({ text, auto }){
  var r = useReader();
  useEffect(function(){ if(auto && ttsSupported()) r.start(text, FIS_VOICE); }, []);
  if(!ttsSupported()) return null;
  return <button type="button" data-read={r.on?'on':'off'} onClick={function(){ if(r.on) r.stop(); else r.start(text, FIS_VOICE); }}
    style={{border:'1px solid '+C1, background:r.on?C1:'white', color:r.on?'white':C1, borderRadius:16, padding:'5px 12px', fontSize:13, fontWeight:'bold', cursor:'pointer', touchAction:'manipulation'}}>
    {r.on ? '⏹ Stopp' : '🔊 Fis liest vor'}</button>;
}
function StationPlayer({ station, p, update, award, go }){
  var [idx, setIdx] = useState(0);
  var [phase, setPhase] = useState('read');
  var [queue, setQueue] = useState([]);
  var [retry, setRetry] = useState([]);
  var [stats, setStats] = useState({first:0, total:0, pts:0});
  var [qKey, setQKey] = useState(0);
  var [auto, setAuto] = useState(autoReadOn);
  var topRef = useRef(null);
  var text = station.text, ask = station.ask;
  var wasDone = !!(p.st[station.n] && p.st[station.n].done);
  useEffect(function(){ if(phase!=='read') stopReading(); }, [phase]);
  useEffect(function(){ if(topRef.current) topRef.current.scrollIntoView({block:'start'}); }, [idx, phase]);

  function afterRead(){ var qs = ask[idx] || []; if(qs.length){ setQueue(qs.slice()); setPhase('ask'); } else advance(); }
  function advance(){
    if(idx < text.length-1){ setIdx(idx+1); setPhase('read'); return; }
    if(retry.length){ setQueue(retry.slice()); setRetry([]); setPhase('retry'); return; }
    finish();
  }
  function finish(){
    setPhase('done');
    var best = stats.total ? stats.first/stats.total : 1, bonus = wasDone ? 5 : 20;
    award(bonus);
    setStats(function(s){ return Object.assign({}, s, {pts:s.pts+bonus}); });
    update(function(pp){
      var st = Object.assign({}, pp.st), old = st[station.n] || {};
      st[station.n] = {done:true, best:Math.max(old.best||0, best), times:(old.times||0)+1, last:Date.now()};
      return Object.assign({}, pp, {st:st});
    });
  }
  function answered(ok){
    var id = queue[0];
    update(function(pp){ return recordQuestion(pp, id, ok); });
    if(phase==='ask'){
      setStats(function(s){ return {first:s.first+(ok?1:0), total:s.total+1, pts:s.pts+(ok?3:0)}; });
      if(ok) award(3); else setRetry(function(r){ return r.concat([id]); });
    } else if(ok){ award(1); setStats(function(s){ return Object.assign({}, s, {pts:s.pts+1}); }); }
    var rest = queue.slice(1);
    setQKey(qKey+1);
    if(rest.length){ setQueue(rest); return; }
    if(phase==='retry'){ finish(); return; }
    advance();
  }
  var totalQ = ask.reduce(function(n,a){ return n+a.length; }, 0);
  var progressPct = Math.round((idx / text.length) * 100);
  var fig = station.fig && station.fig[idx], play = station.play && station.play[idx], beat = station.beat && station.beat[idx], piano = station.piano && station.piano[idx];

  return <div ref={topRef}>
    <div style={{display:'flex', alignItems:'center', gap:8, marginBottom:10}}>
      <span style={{fontSize:24}}>{station.icon}</span>
      <div style={{flex:1}}>
        <div style={{fontSize:11, color:G400}}>Station {station.n} von {M_STATIONS.length}</div>
        <div style={{fontWeight:'bold', fontSize:15, color:C2}}>{station.title}</div>
      </div>
    </div>
    <div style={{height:6, borderRadius:3, background:G100, marginBottom:12}}><div style={{height:'100%', width:(phase==='done'?100:progressPct)+'%', borderRadius:3, background:C1, transition:'width .4s'}}/></div>

    {phase==='read'&&<div>
      {idx>0&&<div style={{fontSize:12, color:G400, marginBottom:8, lineHeight:1.4, maxHeight:60, overflow:'hidden', WebkitMaskImage:'linear-gradient(#000,transparent)'}}>{text[idx-1]}</div>}
      <div style={{display:'flex', gap:10, alignItems:'flex-start'}}>
        <FisFace/>
        <div style={{flex:1, background:CL, border:'1px solid '+CB, borderRadius:'4px 16px 16px 16px', padding:'12px 14px', fontSize:15, lineHeight:1.55, color:G900}}>
          {text[idx]}
          {fig&&<div style={{marginTop:10, background:'white', borderRadius:10, padding:'4px 6px'}}><Staff clef={fig.staff.clef} items={fig.staff.items} time={fig.staff.time} end={fig.staff.end}/></div>}
          {piano&&<div style={{marginTop:10}}><Piano octaves={2} labels={true}/><div style={{fontSize:11, color:G500, textAlign:'center', marginTop:3}}>Probier die Tasten aus!</div></div>}
          <div style={{display:'flex', gap:8, alignItems:'center', marginTop:10, flexWrap:'wrap'}}>
            <FisReader key={station.n+'-'+idx} text={text[idx]} auto={auto}/>
            {play&&<PlayButton notes={play} label="Töne anhören"/>}
            {beat&&<Metronome key={'m'+idx} beats={beat}/>}
          </div>
          {ttsSupported()&&<label style={{display:'flex', alignItems:'center', gap:5, fontSize:12, color:G600, cursor:'pointer', marginTop:8}}>
            <input type="checkbox" checked={auto} onChange={function(e){ setAutoRead(e.target.checked); setAuto(e.target.checked); }}/> Fis liest immer vor</label>}
        </div>
      </div>
      <button data-weiter="1" onClick={afterRead} style={BtnStyle(C1,'white',{width:'100%', padding:'13px', fontSize:15, marginTop:14})}>
        {(ask[idx]||[]).length ? 'Weiter — Fis hat eine Frage ❓' : 'Weiter ▶'}</button>
    </div>}

    {(phase==='ask'||phase==='retry')&&queue.length>0&&<div>
      <div style={{fontSize:12, color:C1, fontWeight:'bold', marginBottom:6}}>{phase==='retry' ? '🔁 Fis fragt nochmal nach — die waren knifflig:' : '🎵 Fis fragt:'}</div>
      <SmartQuestion key={qKey+'-'+queue[0]} p={p} q={questionById(queue[0])} onDone={answered}/>
    </div>}

    {phase==='done'&&<div style={card({textAlign:'center'})} data-done="1">
      <div style={{fontSize:44}}>🎉</div>
      <div style={{fontWeight:900, fontSize:18, color:C2, marginBottom:4}}>Station geschafft!</div>
      <div style={{fontSize:13, color:G600, marginBottom:4}}>{stats.first} von {totalQ} Fragen beim ersten Versuch richtig</div>
      <div style={{fontSize:14, fontWeight:'bold', color:GOLD, marginBottom:12}}>+{stats.pts} Punkte</div>
      {station.n < M_STATIONS.length
        ? <button onClick={function(){ go('station', station.n+1); }} style={BtnStyle(C1,'white',{width:'100%', padding:'12px', fontSize:14, marginBottom:8})}>Weiter zu Station {station.n+1} ▶</button>
        : <div style={{fontSize:13, color:'#166534', fontWeight:'bold', marginBottom:8}}>Die Zeitreise ist komplett! 🏁 Jetzt ab in den Übungsraum.</div>}
      <button onClick={function(){ go('story'); }} style={BtnStyle(G100,G600,{width:'100%', padding:'10px'})}>Zur Übersicht</button>
    </div>}
  </div>;
}

// ─── Übungsraum ──────────────────────────────────────────────────────────────
function Stars({ n, of }){
  var out=[]; for(var i=0;i<of;i++) out.push(<span key={i} style={{fontSize:13, opacity:i<n?1:0.25}}>⭐</span>);
  return <span>{out}</span>;
}
function DrillMenu({ p, go }){
  return <div>
    <div style={card({background:'#ecfeff', border:'1px solid #a5f3fc', fontSize:12.5, color:'#155e75', lineHeight:1.5})}>
      <b>So geht's:</b> Jede Übung hat immer neue Aufgaben. Eine Runde mit mindestens {Math.round(DRILL_GOOD*100)} % richtig gibt einen Stern — bei {DRILL_NEEDED} Sternen hast du die Übung gemeistert.
    </div>
    {M_DRILLS.map(function(d){
      var s = drillState(p, d.id);
      return <button key={d.id} data-drill={d.id} onClick={function(){ go('drill', d.id); }} style={tile({border:'2px solid '+(s.good>=DRILL_NEEDED?'#86efac':G200), background:s.good>=DRILL_NEEDED?'#f0fdf4':'white'})}>
        <span style={{fontSize:26, width:32, textAlign:'center'}}>{d.icon}</span>
        <div style={{flex:1}}>
          <div style={{fontWeight:'bold', fontSize:14, color:G900}}>{d.title}</div>
          <div style={{fontSize:11.5, color:G500}}>{d.sub}</div>
          <div style={{marginTop:2}}><Stars n={Math.min(s.good, DRILL_NEEDED)} of={DRILL_NEEDED}/>{s.best>0&&<span style={{fontSize:11, color:G400, marginLeft:6}}>beste Runde {Math.round(s.best*100)} %</span>}</div>
        </div>
        <span style={{color:G400}}>›</span>
      </button>;
    })}
  </div>;
}
function DrillScreen({ id, p, update, award, go }){
  var def = M_DRILLS.filter(function(d){ return d.id===id; })[0];
  var [list, setList] = useState(function(){ return drillRound(def); });
  var [i, setI] = useState(0);
  var [ok, setOk] = useState(0);
  var [res, setRes] = useState(null);
  var topRef = useRef(null);
  useEffect(function(){ if(topRef.current) topRef.current.scrollIntoView({block:'start'}); }, [i]);
  function restart(){ setList(drillRound(def)); setI(0); setOk(0); setRes(null); }
  function done(good){
    var nOk = ok + (good?1:0);
    if(good) setOk(nOk);
    if(list[i].id && questionById(list[i].id)) update(function(pp){ return recordQuestion(pp, list[i].id, good); });
    if(i+1 < list.length){ setI(i+1); return; }
    var pct = nOk/list.length, isGood = pct >= DRILL_GOOD;
    var before = drillState(p, id);
    var mastered = isGood && before.good+1 === DRILL_NEEDED;
    var pts = nOk + (isGood ? 5 : 0) + (mastered ? 15 : 0);
    award(pts);
    update(function(pp){
      var dd = Object.assign({}, pp.drills), cur = Object.assign({good:0, best:0, plays:0}, dd[id]);
      cur.plays++; cur.best = Math.max(cur.best, pct); if(isGood) cur.good++; cur.last = Date.now();
      dd[id] = cur; return Object.assign({}, pp, {drills:dd});
    });
    setRes({pct:pct, ok:nOk, good:isGood, mastered:mastered, pts:pts, stars:Math.min(DRILL_NEEDED, before.good + (isGood?1:0))});
    setI(i+1);
  }
  if(res) return <div style={card({textAlign:'center'})} data-drill-done="1">
    <div style={{fontSize:44}}>{res.mastered?'🏆':res.good?'⭐':'💪'}</div>
    <div style={{fontWeight:900, fontSize:18, color:C2}}>{res.ok} von {list.length} richtig</div>
    <div style={{fontSize:13, color:G600, margin:'4px 0'}}>{res.mastered ? 'Übung gemeistert! Super!' : res.good ? 'Stern verdient!' : 'Für einen Stern brauchst du '+Math.ceil(DRILL_GOOD*list.length)+' richtige. Gleich nochmal?'}</div>
    <div style={{margin:'4px 0'}}><Stars n={res.stars} of={DRILL_NEEDED}/></div>
    <div style={{fontSize:14, fontWeight:'bold', color:GOLD, margin:'6px 0 12px'}}>+{res.pts} Punkte</div>
    <button onClick={restart} style={BtnStyle(C1,'white',{width:'100%', padding:'12px', fontSize:14, marginBottom:8})}>Nochmal eine Runde</button>
    <button onClick={function(){ go('drills'); }} style={BtnStyle(G100,G600,{width:'100%', padding:'10px'})}>Andere Übung</button>
  </div>;
  return <div ref={topRef}>
    <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', fontSize:12, color:G500, marginBottom:6}}>
      <span>{def.icon} {def.title} · Aufgabe {i+1} von {list.length}</span><span>✅ {ok}</span>
    </div>
    <div style={{height:5, borderRadius:3, background:G100, marginBottom:8}}><div style={{height:'100%', width:(i/list.length*100)+'%', borderRadius:3, background:C1}}/></div>
    <AnyQuestion key={i+'-'+list[i].id} q={list[i]} onDone={done}/>
  </div>;
}

// ─── Wissens-Check ───────────────────────────────────────────────────────────
function QuizScreen({ p, update, award }){
  var [topic, setTopic] = useState(null);
  var [list, setList] = useState(null);
  var [i, setI] = useState(0);
  var [ok, setOk] = useState(0);
  function start(t){ setTopic(t); setList(pickQuestions(p, 10, t)); setI(0); setOk(0); }
  if(!list) return <div>
    <div style={{fontSize:13, color:G600, marginBottom:10}}>Wähle ein Thema — oder alles gemischt. Fragen, die du noch nicht sicher kannst, kommen zuerst.</div>
    <button data-quiz="all" onClick={function(){ start(null); }} style={tile({background:CL, border:'2px solid #c4b5fd'})}><span style={{fontSize:24}}>🎲</span><div style={{fontWeight:'bold', fontSize:14}}>Alles gemischt</div></button>
    {Object.keys(M_TOPICS).map(function(k){
      var qs = M_QUESTIONS.filter(function(q){ return q.topic===k; });
      var sure = qs.filter(function(q){ return ((p.q[q.id]||{}).ok||0)>=2; }).length;
      return <button key={k} onClick={function(){ start(k); }} style={tile({padding:'10px 14px'})}>
        <span style={{fontSize:22}}>{M_TOPICS[k].icon}</span>
        <div style={{flex:1}}><div style={{fontWeight:'bold', fontSize:13}}>{M_TOPICS[k].label}</div><div style={{fontSize:11, color:G500}}>{sure}/{qs.length} sicher</div></div>
        <span style={{color:G400}}>›</span>
      </button>;
    })}
  </div>;
  if(i>=list.length) return <div style={card({textAlign:'center'})}>
    <div style={{fontSize:40}}>{ok>=list.length*0.8?'🏆':ok>=list.length*0.5?'👍':'💪'}</div>
    <div style={{fontWeight:900, fontSize:18, color:C2}}>{ok} von {list.length} richtig</div>
    <div style={{fontSize:13, color:GOLD, fontWeight:'bold', margin:'6px 0 12px'}}>+{ok*2} Punkte</div>
    <button onClick={function(){ start(topic); }} style={BtnStyle(C1,'white',{width:'100%', padding:'12px', fontSize:14, marginBottom:8})}>Nochmal 10 Fragen</button>
    <button onClick={function(){ setList(null); }} style={BtnStyle(G100,G600,{width:'100%', padding:'10px'})}>Anderes Thema</button>
  </div>;
  return <div>
    <div style={{display:'flex', justifyContent:'space-between', fontSize:12, color:G500, marginBottom:6}}><span>Frage {i+1} von {list.length}</span><span>✅ {ok}</span></div>
    <SmartQuestion key={i+'-'+list[i].id} p={p} q={list[i]} onDone={function(good){
      var id = list[i].id;
      update(function(pp){ return recordQuestion(pp, id, good); });
      if(good){ setOk(ok+1); award(2); }
      setI(i+1);
    }}/>
  </div>;
}

// ─── Lernkarten ──────────────────────────────────────────────────────────────
var BOX_NAMES = ['Neu / Nochmal', 'Fach 1', 'Fach 2 (sicher)', 'Fach 3 (Profi)'];
var BOX_COLORS = ['#fecaca', '#fde68a', '#bbf7d0', '#86efac'];
function CardsScreen({ p, update, award }){
  var [topic, setTopic] = useState(null);
  var [list, setList] = useState(null);
  var [i, setI] = useState(0);
  var [flip, setFlip] = useState(false);
  var [known, setKnown] = useState(0);
  var [again, setAgain] = useState([]);
  function start(t, cards){ setTopic(t); setList(cards || pickCards(p, 12, t)); setI(0); setFlip(false); setKnown(0); setAgain([]); }
  function boxCount(cards){ var n=[0,0,0,0]; cards.forEach(function(c){ n[cardBox(p,c.id)]++; }); return n; }
  if(!list){
    var all = boxCount(M_CARDS);
    return <div>
      <div style={{fontSize:13, color:G600, marginBottom:10, lineHeight:1.45}}>Lies die Vorderseite, überlege dir die Antwort — dann tippe auf die Karte. Sei ehrlich: <b>„Wusste ich“</b> schiebt die Karte ein Fach weiter, <b>„Nochmal“</b> zurück an den Anfang.</div>
      <div style={card({display:'flex', gap:6, padding:10})}>
        {all.map(function(n, b){ return <div key={b} style={{flex:1, textAlign:'center', background:BOX_COLORS[b], borderRadius:8, padding:'6px 2px'}}>
          <div style={{fontWeight:900, fontSize:17, color:G900}}>{n}</div><div style={{fontSize:9.5, color:G700}}>{BOX_NAMES[b]}</div></div>; })}
      </div>
      <button onClick={function(){ start(null); }} style={tile({background:CL, border:'2px solid #c4b5fd'})}><span style={{fontSize:24}}>🎲</span><div><div style={{fontWeight:'bold', fontSize:14}}>Alles gemischt</div><div style={{fontSize:11, color:G500}}>12 Karten, unsichere zuerst</div></div></button>
      {Object.keys(M_TOPICS).map(function(k){
        var cs = M_CARDS.filter(function(c){ return c.topic===k; });
        if(!cs.length) return null;
        var sure = cs.filter(function(c){ return cardBox(p,c.id)>=2; }).length;
        return <button key={k} onClick={function(){ start(k); }} style={tile({padding:'10px 14px'})}>
          <span style={{fontSize:22}}>{M_TOPICS[k].icon}</span>
          <div style={{flex:1}}><div style={{fontWeight:'bold', fontSize:13}}>{M_TOPICS[k].label}</div><div style={{fontSize:11, color:G500}}>{sure}/{cs.length} sicher</div></div>
          <span style={{color:G400}}>›</span>
        </button>;
      })}
    </div>;
  }
  if(i>=list.length) return <div style={card({textAlign:'center'})}>
    <div style={{fontSize:40}}>{known===list.length?'🏆':known>=list.length*0.6?'👍':'💪'}</div>
    <div style={{fontWeight:900, fontSize:18, color:C2}}>{known} von {list.length} gewusst</div>
    {again.length>0&&<button onClick={function(){ start(topic, shuffled(again)); }} style={BtnStyle(GOLD,'white',{width:'100%', padding:'12px', fontSize:14, margin:'8px 0'})}>🔁 Nur die {again.length} unsicheren nochmal</button>}
    <button onClick={function(){ start(topic); }} style={BtnStyle(C1,'white',{width:'100%', padding:'12px', fontSize:14, marginBottom:8})}>Neue Karten</button>
    <button onClick={function(){ setList(null); }} style={BtnStyle(G100,G600,{width:'100%', padding:'10px'})}>Anderes Thema</button>
  </div>;
  var c = list[i], box = cardBox(p, c.id);
  function rate(good){
    var res = recordCard(p, c.id, good);
    update(function(pp){ return recordCard(pp, c.id, good); });
    tallyAnswer(good, false, CREDIT.choice);
    if(good){ setKnown(known+1); if(res.cards[c.id].up) award(1); } else setAgain(again.concat([c]));
    setFlip(false); setI(i+1);
  }
  return <div>
    <div style={{display:'flex', justifyContent:'space-between', fontSize:12, color:G500, marginBottom:6}}>
      <span>Karte {i+1} von {list.length}</span>
      <span style={{background:BOX_COLORS[box], borderRadius:8, padding:'1px 8px', color:G700}}>{BOX_NAMES[box]}</span>
    </div>
    <div onClick={function(){ setFlip(!flip); }} data-card={c.id} style={{perspective:1000, cursor:'pointer', touchAction:'manipulation', marginBottom:12}}>
      <div style={{position:'relative', minHeight:230, transition:'transform 0.45s', transformStyle:'preserve-3d', transform:flip?'rotateY(180deg)':'none'}}>
        <div style={card({position:'absolute', inset:0, margin:0, backfaceVisibility:'hidden', WebkitBackfaceVisibility:'hidden', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', textAlign:'center', background:'linear-gradient(135deg,white,'+CL+')', border:'2px solid '+CB})}>
          <div style={{fontSize:11, color:C1, marginBottom:10}}>{M_TOPICS[c.topic].icon} {M_TOPICS[c.topic].label}</div>
          <div style={{fontWeight:'bold', fontSize:19, color:C2, lineHeight:1.35}}>{c.f}</div>
          {!flip&&<ReadButton key={c.id+'f'} text={speakable(c.f)} style={{marginTop:12}}/>}
          <div style={{fontSize:11.5, color:G400, marginTop:12}}>👆 Antippen zum Umdrehen</div>
        </div>
        <div style={card({position:'absolute', inset:0, margin:0, backfaceVisibility:'hidden', WebkitBackfaceVisibility:'hidden', transform:'rotateY(180deg)', display:'flex', flexDirection:'column', justifyContent:'center', background:'#f0fdf4', border:'2px solid #86efac', overflow:'auto'})}>
          <div style={{fontSize:11, color:'#166534', marginBottom:6, textAlign:'center'}}>{c.f}</div>
          <div style={{fontSize:15.5, color:G900, lineHeight:1.5, whiteSpace:'pre-line', textAlign:'center'}}>{c.b}</div>
          {flip&&<div style={{textAlign:'center', marginTop:10}}><ReadButton key={c.id+'b'} text={speakable(c.b)}/></div>}
        </div>
      </div>
    </div>
    {flip
      ? <div style={{display:'flex', gap:8}}>
          <button onClick={function(){ rate(false); }} style={BtnStyle('#fee2e2','#991b1b',{flex:1, padding:'14px', fontSize:15, fontWeight:'bold'})}>🔁 Nochmal</button>
          <button onClick={function(){ rate(true); }} style={BtnStyle('#16a34a','white',{flex:1, padding:'14px', fontSize:15, fontWeight:'bold'})}>✅ Wusste ich</button>
        </div>
      : <button onClick={function(){ setFlip(true); }} style={BtnStyle(C1,'white',{width:'100%', padding:'14px', fontSize:15})}>Umdrehen 🔄</button>}
  </div>;
}

// ─── Spiele ──────────────────────────────────────────────────────────────────
var GAMES = [
  {id:'words', icon:'🔤', title:'Notenwort-Rätsel', sub:'Lies die Noten im Bassschlüssel — welches Wort ist es?'},
  {id:'hear', icon:'👂', title:'Hör-Detektiv', sub:'Ganz- oder Halbton? Welche Taktart? Nur hören!'},
  {id:'melody', icon:'🎹', title:'Melodie nachspielen', sub:'B-A-C-H, Alle meine Entchen … auf dem Klavier'},
  {id:'memory', icon:'🃏', title:'Musik-Memory', sub:'Zeichen und Namen finden'},
  {id:'blitz', icon:'⚡', title:'Wahr-oder-Falsch-Blitz', sub:'60 Sekunden, so viele wie möglich'},
  {id:'bachweg', icon:'🗺️', title:'Bachs Lebensweg', sub:'Tippe die Städte in der richtigen Reihenfolge'},
];
var LOWER_BETTER = {memory:1, bachweg:1};
function GamesMenu({ p, go }){
  return <div>{GAMES.map(function(g){
    var st = (p.games||{})[g.id] || {};
    return <button key={g.id} data-game={g.id} onClick={function(){ go('game', g.id); }} style={tile()}>
      <span style={{fontSize:28}}>{g.icon}</span>
      <div style={{flex:1}}>
        <div style={{fontWeight:'bold', fontSize:14, color:G900}}>{g.title}</div>
        <div style={{fontSize:11.5, color:G500}}>{g.sub}</div>
        {st.best!=null&&<div style={{fontSize:11, color:GOLD, fontWeight:'bold'}}>🏅 Rekord: {st.best}{g.id==='memory'?' Züge':g.id==='bachweg'?' Fehler':''}</div>}
      </div>
      <span style={{color:G400}}>›</span>
    </button>;
  })}</div>;
}
function GameEnd({ big, title, sub, onAgain }){
  return <div style={card({textAlign:'center'})} data-game-done="1">
    <div style={{fontSize:44}}>{big}</div>
    <div style={{fontWeight:900, fontSize:18, color:C2}}>{title}</div>
    {sub&&<div style={{fontSize:13, color:G600, margin:'4px 0 10px'}}>{sub}</div>}
    <button onClick={onAgain} style={BtnStyle(C1,'white',{width:'100%', padding:'12px', fontSize:14, marginTop:6})}>Nochmal spielen</button>
  </div>;
}

// Notenwort-Rätsel: Wort aus Noten im Bassschlüssel lesen und eintippen.
function WordsGame({ onResult }){
  var [round, setRound] = useState(0);
  var words = useMemo(function(){ return shuffled(M_WORDS).slice(0, 6).map(function(w){ return {w:w, notes:wordNotes(w)}; }); }, [round]);
  var [i, setI] = useState(0);
  var [input, setInput] = useState('');
  var [ans, setAns] = useState(null);
  var [ok, setOk] = useState(0);
  if(i>=words.length) return <GameEnd big={ok===words.length?'🏆':'🎼'} title={ok+' von '+words.length+' Wörtern erkannt'} sub="Tipp: Das b ist ein h mit ♭ davor." onAgain={function(){ setRound(round+1); setI(0); setOk(0); setAns(null); setInput(''); }}/>;
  var cur = words[i];
  function check(){
    if(ans || !input.trim()) return;
    var good = mNorm(input).replace(/ /g,'') === cur.w;
    tallyAnswer(good, false, CREDIT.typed);
    setAns({ok:good}); if(good) setOk(ok+1);
    playNotes(cur.notes, 0.4);
  }
  function next(){
    var n = i+1; setI(n); setAns(null); setInput('');
    if(n>=words.length) onResult(ok);
  }
  return <div>
    <div style={{display:'flex', justifyContent:'space-between', fontSize:12, color:G500, marginBottom:6}}><span>Wort {i+1} von {words.length}</span><span>✅ {ok}</span></div>
    <div style={card()}>
      <div style={{fontSize:14.5, fontWeight:'bold', color:G900, marginBottom:6}}>Welches Wort steht hier im <span style={{color:C1}}>Bassschlüssel</span>?</div>
      <div style={{background:'#fffdf7', borderRadius:10, border:'1px solid #f5efe0', padding:'4px 6px', marginBottom:10}}>
        <Staff clef="bass" items={cur.notes.map(function(n){ return {n:n, v:'q'}; })}/>
      </div>
      <input value={input} disabled={!!ans} onChange={function(e){ setInput(e.target.value); }} onKeyDown={function(e){ if(e.key==='Enter') check(); }}
        autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="Wort eintippen" data-word-input="1"
        style={{width:'100%', boxSizing:'border-box', padding:'11px 12px', borderRadius:10, border:'2px solid '+G200, fontSize:18, letterSpacing:2}}/>
      {!ans&&<button onClick={check} disabled={!input.trim()} style={BtnStyle(C1,'white',{width:'100%', padding:'11px', fontSize:15, marginTop:8, opacity:input.trim()?1:0.5})}>Prüfen ✔</button>}
      {ans&&<div style={{marginTop:10, padding:'10px 12px', borderRadius:10, background:ans.ok?'#f0fdf4':'#fef2f2', border:'1px solid '+(ans.ok?'#86efac':'#fca5a5')}}>
        <div style={{fontWeight:'bold', fontSize:14, color:ans.ok?'#166534':'#991b1b'}}>{ans.ok?'✅ Richtig: ':'❌ Das Wort ist: '}<span style={{letterSpacing:2}}>{cur.w.toUpperCase()}</span></div>
        <div style={{fontSize:12.5, color:G600, marginTop:4}}>Noten: {cur.notes.map(function(n){ var p = parseNote(n); return p.o<=2 ? baseName(p.l,p.acc).toUpperCase() : baseName(p.l,p.acc); }).join(' – ')}</div>
        <button onClick={next} style={BtnStyle(C1,'white',{width:'100%', padding:'11px', fontSize:15, marginTop:10})}>Weiter ▶</button>
      </div>}
    </div>
  </div>;
}

// Hör-Detektiv: Halb-/Ganzton und Taktart nur nach Gehör.
function makeHearRound(){
  return shuffled([0,1,2,3,4,5,6,7]).map(function(k){
    if(k<5){
      var l = pick([0,1,2,3,4,5,6]), half = Math.random()<0.5;
      var m1 = midiOf({l:l, o:4, acc:0}), m2 = m1 + (half?1:2);
      return {kind:'step', notes:[m1, m2], a:half?1:0, o:['Ganztonschritt','Halbtonschritt']};
    }
    var b = pick([2,3,4]);
    return {kind:'takt', beats:b, a:b-2, o:['2/4-Takt','3/4-Takt','4/4-Takt']};
  });
}
function playHear(r){
  stopReading();
  if(r.kind==='step') playNotes(r.notes, 0.7);
  else { var step = 60/110; for(var i=0;i<r.beats*3;i++) click(i*step, i%r.beats===0); }
}
function HearGame({ onResult }){
  var [list, setList] = useState(makeHearRound);
  var [i, setI] = useState(0);
  var [ans, setAns] = useState(null);
  var [ok, setOk] = useState(0);
  if(i>=list.length) return <GameEnd big={ok>=7?'🏆':'👂'} title={ok+' von '+list.length+' richtig gehört'} onAgain={function(){ setList(makeHearRound()); setI(0); setOk(0); setAns(null); }}/>;
  var r = list[i];
  function choose(k){ if(ans) return; var good = k===r.a; tallyAnswer(good, false, CREDIT.choice); setAns({k:k, ok:good}); if(good) setOk(ok+1); }
  function next(){ var n=i+1; setI(n); setAns(null); if(n>=list.length) onResult(ok); }
  return <div>
    <div style={{display:'flex', justifyContent:'space-between', fontSize:12, color:G500, marginBottom:6}}><span>Rätsel {i+1} von {list.length}</span><span>✅ {ok}</span></div>
    <div style={card({textAlign:'center'})}>
      <div style={{fontSize:14.5, fontWeight:'bold', color:G900, marginBottom:10}}>{r.kind==='step' ? 'Hör genau hin: Ganztonschritt oder Halbtonschritt?' : 'Wo ist die betonte Eins? Welche Taktart hörst du?'}</div>
      <button data-hear-play="1" onClick={function(){ playHear(r); }} style={BtnStyle(C1,'white',{padding:'16px 26px', fontSize:18, borderRadius:30, marginBottom:12})}>{r.kind==='step'?'🎵':'🥁'} Abspielen</button>
      <div style={{display:'flex', gap:8, flexDirection:r.o.length>2?'column':'row'}}>
        {r.o.map(function(o, k){ var isA = k===r.a, chosen = ans && ans.k===k;
          return <button key={k} data-opt={isA?'right':'wrong'} disabled={!!ans} onClick={function(){ choose(k); }}
            style={{flex:1, padding:'13px 8px', borderRadius:12, fontSize:15, fontWeight:'bold', cursor:ans?'default':'pointer', touchAction:'manipulation',
              border:'2px solid '+(!ans?G200:isA?GR:chosen?RE:G200), background:!ans?'white':isA?'#dcfce7':chosen?'#fee2e2':'white'}}>{o}</button>; })}
      </div>
      {ans&&<div style={{marginTop:10, fontSize:12.5, color:G600, lineHeight:1.45}}>
        {r.kind==='step' ? (r.a===1 ? 'Halbtonschritt: klingt eng, direkt benachbarte Tasten.' : 'Ganztonschritt: klingt offener, eine Taste liegt dazwischen.') : 'Der hohe Klick ist die Eins. Danach kamen '+(r.beats-1)+' leise Klicks → '+r.beats+'/4-Takt.'}
        <button onClick={next} style={BtnStyle(C1,'white',{width:'100%', padding:'11px', fontSize:15, marginTop:10})}>Weiter ▶</button>
      </div>}
    </div>
  </div>;
}

// Melodie nachspielen: Tonnamen der Reihe nach auf dem Klavier tippen.
function MelodyGame({ onResult }){
  var [mel, setMel] = useState(null);
  var [pos, setPos] = useState(0);
  var [err, setErr] = useState(0);
  var [flash, setFlash] = useState(null);
  var [labels, setLabels] = useState(true);
  var [doneSet, setDoneSet] = useState({});
  if(!mel) return <div>
    <div style={{fontSize:13, color:G600, marginBottom:10, lineHeight:1.45}}>Wähle eine Melodie. Oben stehen die Tonnamen — tippe sie der Reihe nach auf dem Klavier. Bei schwarzen Tasten musst du an ♯ und ♭ denken!</div>
    {M_MELODIES.map(function(m){ return <button key={m.id} data-mel={m.id} onClick={function(){ setMel(m); setPos(0); setErr(0); }} style={tile()}>
      <span style={{fontSize:24}}>{doneSet[m.id]?'✅':'🎶'}</span>
      <div style={{flex:1}}><div style={{fontWeight:'bold', fontSize:14}}>{m.title}</div><div style={{fontSize:11.5, color:G500}}>{m.notes.join(' ')}{m.tip?' · '+m.tip:''}</div></div>
      <span style={{color:G400}}>›</span></button>; })}
  </div>;
  var midis = melodyMidi(mel.notes), finished = pos>=mel.notes.length;
  function tap(m){
    if(finished) return;
    if(m%12 === midis[pos]%12){
      var n = pos+1; setPos(n); setFlash(null);
      if(n>=mel.notes.length){
        setTimeout(function(){ playNotes(midis, 0.42); }, 500);
        setDoneSet(Object.assign({}, doneSet, (function(o){ o[mel.id]=1; return o; })({})));
        onResult(err);
      }
    } else { setErr(err+1); setFlash(m); setTimeout(function(){ setFlash(null); }, 450); }
  }
  var marks = {}; if(flash!=null) marks[flash] = '#fca5a5';
  return <div>
    <div style={card()}>
      <div style={{fontWeight:'bold', fontSize:15, color:C2, marginBottom:8}}>{mel.title}</div>
      <div style={{display:'flex', flexWrap:'wrap', gap:5, marginBottom:10}}>
        {mel.notes.map(function(n, k){ return <span key={k} style={{padding:'5px 9px', borderRadius:10, fontWeight:'bold', fontSize:15,
          background:k<pos?'#dcfce7':k===pos?C1:G100, color:k===pos?'white':k<pos?'#166534':G600, border:k===pos?'none':'1px solid '+G200}}>{n}</span>; })}
      </div>
      <Piano octaves={2} from={60} labels={labels} marks={marks} onTap={tap}/>
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginTop:8, fontSize:12, color:G500}}>
        <label style={{display:'flex', gap:5, alignItems:'center'}}><input type="checkbox" checked={labels} onChange={function(e){ setLabels(e.target.checked); }}/> Buchstaben auf den Tasten</label>
        <span>Fehler: {err}</span>
      </div>
      <PlayButton notes={midis} step={0.42} label="Ganze Melodie anhören" style={{marginTop:8}}/>
    </div>
    {finished&&<GameEnd big="🎉" title={'Geschafft — '+err+' Fehler'} sub="Hör dir deine Melodie an!" onAgain={function(){ setMel(null); }}/>}
  </div>;
}

// Memory: Zeichen ↔ Name.
var MEM_TEXT = [['h + ♭','b'],['e + ♭','es'],['a + ♭','as'],['f + ♯','fis'],['Barock','1600–1750'],['J. S. Bach','1685–1750'],['Walzer','3/4-Takt'],['F-Schlüssel','Bassschlüssel'],['c′','eingestrichene Oktave'],['C','große Oktave'],['Halbtonschritt','e – f'],['Thomaskantor','Leipzig']];
function makeMemory(){
  var syms = shuffled(['nw','nh','nq','ne','rw','rh','rq','re']).slice(0,3).map(function(s){ return [{sym:s}, SYM_NAME[s]]; });
  var txt = shuffled(MEM_TEXT).slice(0,3);
  var pairs = syms.concat(txt), cards = [];
  pairs.forEach(function(pr, k){ cards.push({k:k, face:pr[0]}); cards.push({k:k, face:pr[1]}); });
  return shuffled(cards).map(function(c, i){ return Object.assign({id:i}, c); });
}
function MemoryGame({ onResult }){
  var [cards, setCards] = useState(makeMemory);
  var [open, setOpen] = useState([]);
  var [found, setFound] = useState({});
  var [moves, setMoves] = useState(0);
  var nFound = Object.keys(found).length, done = nFound*2 >= cards.length;
  function flip(c){
    if(done || found[c.k] || open.indexOf(c.id)>=0 || open.length>=2) return;
    var o = open.concat([c.id]); setOpen(o);
    if(o.length===2){
      var nm = moves+1; setMoves(nm);
      var a = cards[o[0]], b = cards[o[1]];
      setTimeout(function(){
        if(a.k===b.k){ var f = Object.assign({}, found); f[a.k]=1; setFound(f); if(Object.keys(f).length*2>=cards.length) onResult(nm); }
        setOpen([]);
      }, a.k===b.k ? 350 : 900);
    }
  }
  if(done) return <GameEnd big="🃏" title={'Alle Paare in '+moves+' Zügen!'} onAgain={function(){ setCards(makeMemory()); setOpen([]); setFound({}); setMoves(0); }}/>;
  return <div>
    <div style={{display:'flex', justifyContent:'space-between', fontSize:12, color:G500, marginBottom:6}}><span>Paare: {nFound}/{cards.length/2}</span><span>Züge: {moves}</span></div>
    <div style={{display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:8}}>
      {cards.map(function(c){
        var shown = found[c.k] || open.indexOf(c.id)>=0;
        return <button key={c.id} data-mem={c.k} onClick={function(){ flip(c); }} style={{height:92, borderRadius:12, border:'2px solid '+(found[c.k]?'#86efac':shown?C1:CB), cursor:'pointer', touchAction:'manipulation', padding:4,
          background:found[c.k]?'#f0fdf4':shown?'white':'linear-gradient(135deg,'+C1+','+C2+')', display:'flex', alignItems:'center', justifyContent:'center'}}>
          {shown ? (typeof c.face==='string' ? <span style={{fontSize:13.5, fontWeight:'bold', color:G900, lineHeight:1.25}}>{c.face}</span> : <Staff clef="none" items={symItems(c.face.sym)} maxWidth={90}/>)
            : <span style={{fontSize:28, color:'white'}}>♪</span>}
        </button>;
      })}
    </div>
  </div>;
}

// Wahr/Falsch-Blitz: 60 Sekunden.
function blitzPool(){
  var out = M_QUESTIONS.filter(function(q){ return q.t==='tf'; }).map(function(q){ return {s:q.q, a:q.a}; });
  var L = 'cdefgah';
  for(var i=0;i<7;i++){
    var a = L[i], b = L[(i+1)%7], half = (a==='e'||a==='h');
    out.push({s:a+' – '+b+' ist ein Halbtonschritt.', a:half});
    out.push({s:a+' – '+b+' ist ein Ganztonschritt.', a:!half});
  }
  [['c','cis','ces'],['f','fis','fes'],['g','gis','ges'],['d','dis','des'],['a','ais','as']].forEach(function(x){
    out.push({s:x[0]+' mit Kreuz heißt '+x[1]+'.', a:true}); out.push({s:x[0]+' mit Kreuz heißt '+x[2]+'.', a:false});
  });
  out.push({s:'h mit B heißt b.', a:true}, {s:'h mit B heißt hes.', a:false}, {s:'e mit B heißt es.', a:true}, {s:'a mit B heißt aes.', a:false},
    {s:'Eine halbe Note dauert 2 Viertel.', a:true}, {s:'Eine halbe Note dauert 3 Viertel.', a:false}, {s:'Eine Achtelnote hat ein Fähnchen.', a:true},
    {s:'Die ganze Pause liegt auf der 3. Linie.', a:false}, {s:'Die halbe Pause liegt auf der 3. Linie.', a:true}, {s:'Bach wurde 1685 geboren.', a:true},
    {s:'Bach starb 1791.', a:false}, {s:'Bach gehört zur Epoche Barock.', a:true}, {s:'Bach gehört zur Klassik.', a:false}, {s:'Die Johannespassion ist von Bach.', a:true},
    {s:'Die vier Jahreszeiten sind von Bach.', a:false}, {s:'Im 3/4-Takt passen drei Viertel in einen Takt.', a:true}, {s:'Eine ganze Note passt in einen 2/4-Takt.', a:false},
    {s:'Die unterste Linie im Bassschlüssel ist G.', a:true}, {s:'Die unterste Linie im Bassschlüssel ist E.', a:false}, {s:'c′ gehört zur eingestrichenen Oktave.', a:true},
    {s:'Die große Oktave liegt höher als die kleine.', a:false}, {s:'Bach wurde in Eisenach geboren.', a:true}, {s:'Bach starb in Weimar.', a:false});
  return shuffled(out);
}
function BlitzGame({ onResult, best }){
  var [phase, setPhase] = useState('intro');
  var [pool, setPool] = useState(blitzPool);
  var [i, setI] = useState(0);
  var [score, setScore] = useState(0);
  var [left, setLeft] = useState(60);
  var [fb, setFb] = useState(null);
  var scoreRef = useRef(0);
  useEffect(function(){
    if(phase!=='run') return;
    var t = setInterval(function(){ setLeft(function(l){ if(l<=1){ clearInterval(t); setPhase('end'); onResult(scoreRef.current); return 0; } return l-1; }); }, 1000);
    return function(){ clearInterval(t); };
  }, [phase]);
  function answer(v){
    var good = v===pool[i % pool.length].a;
    if(good){ scoreRef.current++; setScore(scoreRef.current); }
    setFb(good?'ok':'bad'); setTimeout(function(){ setFb(null); }, 250);
    setI(i+1);
  }
  if(phase==='intro') return <div style={card({textAlign:'center'})}>
    <div style={{fontSize:44}}>⚡</div>
    <div style={{fontSize:13.5, color:G700, margin:'6px 0 12px'}}>60 Sekunden: Stimmt die Aussage oder nicht? So viele richtige wie möglich!{best!=null?' Dein Rekord: '+best:''}</div>
    <button data-blitz-start="1" onClick={function(){ setPool(blitzPool()); setI(0); scoreRef.current=0; setScore(0); setLeft(60); setPhase('run'); }} style={BtnStyle(C1,'white',{width:'100%', padding:'14px', fontSize:16})}>Los! ⚡</button>
  </div>;
  if(phase==='end') return <GameEnd big={best==null||score>best?'🏆':'⚡'} title={score+' richtige Antworten'} sub={best!=null&&score>best?'Neuer Rekord!':null} onAgain={function(){ setPhase('intro'); }}/>;
  var cur = pool[i % pool.length];
  return <div>
    <div style={{display:'flex', justifyContent:'space-between', fontSize:13, fontWeight:'bold', marginBottom:6}}><span style={{color:left<=10?RE:G600}}>⏱ {left} s</span><span style={{color:'#166534'}}>✅ {score}</span></div>
    <div style={card({minHeight:110, display:'flex', alignItems:'center', justifyContent:'center', textAlign:'center', fontSize:17, fontWeight:'bold', color:G900, lineHeight:1.4,
      background:fb==='ok'?'#dcfce7':fb==='bad'?'#fee2e2':'white', transition:'background .15s'})}>{cur.s}</div>
    <div style={{display:'flex', gap:8}}>
      <button onClick={function(){ answer(true); }} style={BtnStyle('#16a34a','white',{flex:1, padding:'18px', fontSize:17})}>👍 Stimmt</button>
      <button onClick={function(){ answer(false); }} style={BtnStyle(RE,'white',{flex:1, padding:'18px', fontSize:17})}>👎 Falsch</button>
    </div>
  </div>;
}

// Bachs Lebensweg: Städte in der richtigen Reihenfolge antippen.
function BachwegGame({ onResult }){
  var [tiles, setTiles] = useState(function(){ return shuffled(M_BACHWEG); });
  var [pos, setPos] = useState(0);
  var [err, setErr] = useState(0);
  var [bad, setBad] = useState(null);
  var done = pos>=M_BACHWEG.length;
  function tap(t){
    if(done) return;
    if(t.city===M_BACHWEG[pos].city){ var n=pos+1; setPos(n); if(n>=M_BACHWEG.length) onResult(err); }
    else { setErr(err+1); setBad(t.city); setTimeout(function(){ setBad(null); }, 500); }
  }
  return <div>
    <div style={card({background:CL, border:'1px solid '+CB})}>
      <div style={{fontSize:12.5, color:C2, marginBottom:8}}>Bachs Weg von der Geburt bis zum Tod — tippe die Städte der Reihe nach an.</div>
      {M_BACHWEG.slice(0, pos).map(function(s, k){ return <div key={k} style={{display:'flex', gap:8, alignItems:'center', fontSize:13, padding:'3px 0'}}>
        <span style={{width:22, height:22, borderRadius:11, background:C1, color:'white', fontSize:11, display:'flex', alignItems:'center', justifyContent:'center', fontWeight:'bold'}}>{k+1}</span>
        <b style={{width:90}}>{s.city}</b><span style={{color:G500}}>{s.year} · {s.what}</span></div>; })}
      {!done&&<div style={{fontSize:12, color:G400, marginTop:4}}>{pos+1}. Station: ?</div>}
    </div>
    {!done&&<div style={{display:'grid', gridTemplateColumns:'repeat(2,1fr)', gap:8}}>
      {tiles.filter(function(t){ return !M_BACHWEG.slice(0,pos).some(function(s){ return s.city===t.city; }); }).map(function(t){
        return <button key={t.city} data-city={t.city} onClick={function(){ tap(t); }} style={{padding:'14px 8px', borderRadius:12, fontSize:15, fontWeight:'bold', cursor:'pointer', touchAction:'manipulation',
          border:'2px solid '+(bad===t.city?RE:G200), background:bad===t.city?'#fee2e2':'white'}}>{t.city}</button>; })}
    </div>}
    {done&&<GameEnd big={err===0?'🏆':'🗺️'} title={'Geschafft mit '+err+' Fehler'+(err===1?'':'n')} sub="Eisenach 1685 → … → Leipzig 1723–1750" onAgain={function(){ setTiles(shuffled(M_BACHWEG)); setPos(0); setErr(0); }}/>}
  </div>;
}

function GameScreen({ id, p, update, award }){
  var st = (p.games||{})[id] || {};
  function result(val){
    var day = today(), lower = !!LOWER_BETTER[id];
    var rec = id==='melody' ? null : val;
    var newBest = rec!=null && (st.best==null || (lower ? rec<st.best : rec>st.best));
    var cnt = st.day===day ? (st.cnt||0) : 0;
    if(cnt < GAME_CAP_PER_DAY){
      var pts = id==='blitz' ? Math.min(15, val) : id==='words' || id==='hear' ? val*2 : 10;
      if(newBest && st.best!=null) pts += 5;
      award(pts);
    }
    update(function(pp){
      var g = Object.assign({}, pp.games), cur = Object.assign({}, g[id]);
      cur.plays = (cur.plays||0)+1; cur.cnt = (cur.day===day ? (cur.cnt||0) : 0)+1; cur.day = day;
      if(newBest) cur.best = rec;
      g[id] = cur; return Object.assign({}, pp, {games:g});
    });
  }
  if(id==='words') return <WordsGame onResult={result}/>;
  if(id==='hear') return <HearGame onResult={result}/>;
  if(id==='melody') return <MelodyGame onResult={result}/>;
  if(id==='memory') return <MemoryGame onResult={result}/>;
  if(id==='blitz') return <BlitzGame onResult={result} best={st.best}/>;
  if(id==='bachweg') return <BachwegGame onResult={result}/>;
  return null;
}

// ─── Merk-Tricks ─────────────────────────────────────────────────────────────
function TipsScreen(){
  return <div>{M_TIPS.map(function(t, i){
    return <div key={i} style={card()}>
      <div style={{display:'flex', alignItems:'center', gap:8, marginBottom:6}}>
        <span style={{fontSize:22}}>{t.icon}</span><b style={{flex:1, fontSize:14, color:C2}}>{t.title}</b><ReadButton text={speakable(t.title+'. '+t.text)}/>
      </div>
      <div style={{fontSize:13.5, color:G700, lineHeight:1.55, whiteSpace:'pre-line'}}>{t.text}</div>
    </div>;
  })}
    <div style={card({background:CL, border:'1px solid '+CB})}>
      <b style={{fontSize:14, color:C2}}>🎹 Die Klaviatur zum Nachschauen</b>
      <div style={{marginTop:8}}><Piano octaves={2} labels="all"/></div>
    </div>
  </div>;
}

// ─── Probe-Klassenarbeit ─────────────────────────────────────────────────────
function buildTest(){
  return [
    {kind:'qs', title:'Notennamen im Bassschlüssel', qs:uniqueGen(genBass, 8)},
    {kind:'qs', title:'Stammtöne mit Kreuz und B', qs:uniqueGen(genVorzeichen, 6)},
    {kind:'qs', title:'Tasten finden', qs:uniqueGen(genTaste, 4)},
    {kind:'chroma', title:'Die chromatische Tonleiter'},
    {kind:'qs', title:'Ganz- oder Halbtonschritt?', qs:uniqueGen(genSchritt, 6)},
    {kind:'qs', title:'Oktaven', qs:uniqueGen(genOktave, 4).concat([questionById('o4')])},
    {kind:'qs', title:'Notenwerte und Pausenzeichen', qs:uniqueGen(genWert, 6)},
    {kind:'qs', title:'Taktarten', qs:uniqueGen(genTaktart, 3).concat(uniqueGen(genFehlt, 2), [{t:'build', id:'tb', topic:'takt', beats:pick([3,4])}])},
    {kind:'bach', title:'Johann Sebastian Bach'},
  ];
}
function TestQs({ sec, onScore }){
  var [i, setI] = useState(0);
  var [ok, setOk] = useState(0);
  var sent = useRef(false);
  useEffect(function(){ if(i>=sec.qs.length && !sent.current){ sent.current = true; onScore(ok, sec.qs.length); } }, [i]);
  if(i>=sec.qs.length) return <div style={card({textAlign:'center', fontSize:13, color:G600})}>Aufgabe erledigt ✓</div>;
  return <div>
    <div style={{fontSize:11.5, color:G500, marginBottom:4}}>Teil {i+1} von {sec.qs.length}</div>
    <AnyQuestion key={i} q={sec.qs[i]} onDone={function(good){ if(good) setOk(ok+1); setI(i+1); }}/>
  </div>;
}
var CHROMA_UP = ['c','cis','d','dis','e','f','fis','g','gis','a','ais','h','c'];
var CHROMA_DOWN = ['c','h','b','a','as','g','ges','f','e','es','d','des','c'];
function TestChroma({ onScore }){
  var [val, setVal] = useState({});
  var [done, setDone] = useState(false);
  function row(seq, key){
    return <div style={{display:'flex', flexWrap:'wrap', gap:4, alignItems:'center', marginBottom:10}}>
      {seq.map(function(n, k){
        var blank = n.length>1 || n==='b';
        if(!blank) return <span key={k} style={{fontWeight:'bold', fontSize:15, padding:'0 3px'}}>{n}</span>;
        var id = key+k, v = val[id]||'', right = mNorm(v)===n;
        return <input key={k} data-chroma={id} value={v} disabled={done} onChange={function(e){ var o = Object.assign({}, val); o[id] = e.target.value; setVal(o); }}
          autoCapitalize="none" autoCorrect="off" spellCheck={false}
          style={{width:44, padding:'6px 3px', textAlign:'center', fontSize:15, borderRadius:8, border:'2px solid '+(!done?G200:right?GR:RE), background:!done?'white':right?'#dcfce7':'#fee2e2'}}/>;
      })}
    </div>;
  }
  var blanks = [];
  CHROMA_UP.forEach(function(n,k){ if(n.length>1) blanks.push(['u'+k, n]); });
  CHROMA_DOWN.forEach(function(n,k){ if(n.length>1 || n==='b') blanks.push(['d'+k, n]); });
  return <div style={card()}>
    <div style={{fontSize:13.5, color:G700, marginBottom:8}}>Ergänze die Halbtonschritte. <b>Aufwärts mit Kreuz (♯):</b></div>
    {row(CHROMA_UP, 'u')}
    <div style={{fontSize:13.5, color:G700, marginBottom:8}}><b>Abwärts mit B (♭):</b></div>
    {row(CHROMA_DOWN, 'd')}
    {done&&<div style={{fontSize:12.5, color:G600, lineHeight:1.5}}>Aufwärts: {CHROMA_UP.join(' – ')}<br/>Abwärts: {CHROMA_DOWN.join(' – ')}</div>}
    {!done&&<button onClick={function(){ setDone(true); onScore(blanks.filter(function(b){ return mNorm(val[b[0]]||'')===b[1]; }).length, blanks.length); }}
      style={BtnStyle(C1,'white',{width:'100%', padding:'11px', fontSize:14, marginTop:6})}>Abgeben ✔</button>}
  </div>;
}
var BACH_WORKS = [['weihnacht'],['johannes'],['matth'],['toccata'],['brandenburg'],['h moll','hmoll'],['wohltemper'],['kunst der fuge'],['air'],['kantate'],['goldberg']];
function workOf(s){ var x = ' '+mNorm(s)+' '; for(var i=0;i<BACH_WORKS.length;i++) if(BACH_WORKS[i].some(function(w){ return x.indexOf(w)>=0; })) return i; return -1; }
var BACH_FIELDS = [
  {id:'born', label:'Geburtsjahr', a:['1685'], show:'1685'},
  {id:'died', label:'Todesjahr', a:['1750'], show:'1750'},
  {id:'bornAt', label:'Geburtsort', a:['Eisenach'], show:'Eisenach'},
  {id:'diedAt', label:'Sterbeort', a:['Leipzig'], show:'Leipzig'},
  {id:'epoch', label:'Musikepoche', a:['Barock','Barockzeit'], show:'Barock'},
  {id:'job', label:'Sein Beruf in Leipzig', kw:[['kantor']], show:'Thomaskantor'},
  {id:'w1', label:'Ein bekanntes Werk', work:true, show:'z. B. Weihnachtsoratorium'},
  {id:'w2', label:'Noch ein bekanntes Werk', work:true, show:'z. B. Johannespassion'},
];
function TestBach({ onScore }){
  var [val, setVal] = useState({});
  var [res, setRes] = useState(null);
  function grade(){
    var r = {}, w1 = workOf(val.w1||''), w2 = workOf(val.w2||'');
    BACH_FIELDS.forEach(function(f){
      if(f.work) return;
      r[f.id] = !!checkTyped({a:f.a||[], kw:f.kw||null, exact:false}, val[f.id]||'');
    });
    r.w1 = w1>=0; r.w2 = w2>=0 && w2!==w1;
    setRes(r);
    onScore(BACH_FIELDS.filter(function(f){ return r[f.id]; }).length, BACH_FIELDS.length);
  }
  return <div style={card()}>
    <div style={{fontSize:13, color:G600, marginBottom:8}}>Fülle den Steckbrief aus.</div>
    {BACH_FIELDS.map(function(f){
      var ok = res && res[f.id];
      return <div key={f.id} style={{marginBottom:8}}>
        <div style={{fontSize:12, color:G600, marginBottom:2}}>{f.label}</div>
        <input data-bach={f.id} value={val[f.id]||''} disabled={!!res} onChange={function(e){ var o = Object.assign({}, val); o[f.id] = e.target.value; setVal(o); }}
          autoCapitalize="none" autoCorrect="off" spellCheck={false}
          style={{width:'100%', boxSizing:'border-box', padding:'9px 10px', fontSize:15, borderRadius:8, border:'2px solid '+(!res?G200:ok?GR:RE), background:!res?'white':ok?'#dcfce7':'#fee2e2'}}/>
        {res&&!ok&&<div style={{fontSize:11.5, color:'#991b1b', marginTop:2}}>Richtig: {f.show}{f.id==='w2'&&workOf(val.w2||'')>=0?' (ein anderes als oben)':''}</div>}
      </div>;
    })}
    {!res&&<button onClick={grade} style={BtnStyle(C1,'white',{width:'100%', padding:'11px', fontSize:14, marginTop:4})}>Abgeben ✔</button>}
  </div>;
}
function TestScreen({ p, update, award, go }){
  var prog = musikProgress(p);
  var [phase, setPhase] = useState('intro');
  var [secs, setSecs] = useState(null);
  var [si, setSi] = useState(0);
  var [scores, setScores] = useState([]);
  var [cur, setCur] = useState(null);
  var topRef = useRef(null), claimedRef = useRef(false);
  useEffect(function(){
    if(prog.reached && !(p.bonus&&p.bonus.unlock) && !claimedRef.current){
      claimedRef.current = true; award(100);
      update(function(pp){ return Object.assign({}, pp, {bonus:Object.assign({}, pp.bonus, {unlock:Date.now()}), test:Object.assign({}, pp.test, {unlocked:true})}); });
    }
  }, [prog.reached]);
  useEffect(function(){ if(topRef.current) topRef.current.scrollIntoView({block:'start'}); }, [si, phase]);

  if(!prog.unlocked){
    var missing = [];
    if(prog.story<100) missing.push('📖 Zeitreise mit Fis zu Ende spielen ('+prog.story+' %)');
    if(prog.drills<80) missing.push('🏋️ Übungsraum: Sterne sammeln ('+prog.drills+' %)');
    if(prog.knowledge<60) missing.push('🧠 Wissens-Check und Lernkarten ('+prog.knowledge+' %)');
    return <div style={card({textAlign:'center', background:'linear-gradient(135deg,#fffbeb,#fef3c7)', border:'2px dashed '+GOLD})}>
      <div style={{fontSize:64}}>🔒</div>
      <div style={{fontWeight:900, fontSize:18, color:'#92400e'}}>Noch verschlossen!</div>
      <div style={{fontSize:13, color:'#92400e', margin:'6px 0 12px'}}>Du hast <b>{prog.pct} %</b> — bei <b>{UNLOCK_PCT} %</b> öffnet sich die Schatzkiste mit der Probe-Klassenarbeit und <b>100 Bonuspunkten</b>.</div>
      <div style={{height:16, borderRadius:8, background:'#fde68a', overflow:'hidden', marginBottom:12}}><div style={{height:'100%', width:Math.min(100,prog.pct/UNLOCK_PCT*100)+'%', background:'linear-gradient(90deg,#f59e0b,#ea580c)'}}/></div>
      <div style={{textAlign:'left', fontSize:13, color:G700, lineHeight:1.7}}>{missing.map(function(m,i){ return <div key={i}>{m}</div>; })}</div>
      <button onClick={function(){ go('home'); }} style={BtnStyle(C1,'white',{width:'100%', padding:'12px', fontSize:14, marginTop:12})}>Los, weiterlernen! 💪</button>
    </div>;
  }
  var attempts = (p.test && p.test.attempts) || [];
  if(phase==='intro') return <div ref={topRef}>
    <div style={card({textAlign:'center', background:'linear-gradient(135deg,#fde68a,#fbbf24)', border:'none'})}>
      <div style={{fontSize:56}}>🏆</div>
      <div style={{fontWeight:900, fontSize:19, color:'#78350f'}}>Probe-Klassenarbeit Musik</div>
      <div style={{fontSize:13, color:'#78350f', margin:'6px 0'}}>9 Aufgaben — alles von der Check-Liste: Bassschlüssel, Kreuz und B, Tasten, chromatische Tonleiter, Ganz-/Halbton, Oktaven, Notenwerte, Taktarten und Bach. Am Ende gibt es eine Note.</div>
      <div style={{fontSize:12, color:'#92400e'}}>Nimm dir ca. 20 Minuten Zeit. Jedes Mal kommen andere Aufgaben dran.</div>
    </div>
    {attempts.length>0&&<div style={card()}>
      <div style={{fontWeight:'bold', fontSize:13, color:G600, marginBottom:6}}>Deine bisherigen Versuche</div>
      {attempts.slice(-5).reverse().map(function(a, i){ return <div key={i} style={{display:'flex', justifyContent:'space-between', fontSize:13, padding:'3px 0'}}>
        <span>{a.date.split('-').reverse().join('.')}</span><span>{Math.round(a.pct*100)} %</span><b>Note {a.grade}</b></div>; })}
    </div>}
    <button data-test-start="1" onClick={function(){ setSecs(buildTest()); setSi(0); setScores([]); setCur(null); setPhase('run'); }} style={BtnStyle(C1,'white',{width:'100%', padding:'15px', fontSize:17})}>Arbeit starten 📝</button>
  </div>;
  if(phase==='run'){
    var sec = secs[si];
    var onScore = function(s, m){ setCur({s:s, m:m}); };
    var body = sec.kind==='qs' ? <TestQs key={si} sec={sec} onScore={onScore}/> : sec.kind==='chroma' ? <TestChroma key={si} onScore={onScore}/> : <TestBach key={si} onScore={onScore}/>;
    return <div ref={topRef}>
      <div style={{display:'flex', gap:3, marginBottom:8}}>{secs.map(function(_, k){ return <div key={k} style={{flex:1, height:5, borderRadius:3, background:k<si?GR:k===si?C1:G200}}/>; })}</div>
      <div style={{fontSize:11, color:G400}}>Aufgabe {si+1} von {secs.length}</div>
      <div style={{fontWeight:'bold', fontSize:15.5, color:C2, marginBottom:10}}>{sec.title}</div>
      {body}
      {cur&&<div style={card({marginTop:10, textAlign:'center'})}>
        <div style={{fontSize:14, fontWeight:'bold', color:cur.s===cur.m?'#166534':G700}}>{cur.s} von {cur.m} Punkten</div>
        <button data-test-next="1" onClick={function(){
          var ns = scores.concat([{kind:sec.kind, title:sec.title, s:cur.s, m:cur.m}]);
          setScores(ns); setCur(null);
          if(si+1<secs.length){ setSi(si+1); return; }
          var tot = ns.reduce(function(a,x){ return a+x.s; }, 0), max = ns.reduce(function(a,x){ return a+x.m; }, 0);
          var pct = max ? tot/max : 0, grade = musikGrade(pct), first = !attempts.length;
          award((first?50:0) + Math.round(pct*30));
          update(function(pp){ var t = Object.assign({unlocked:true, attempts:[]}, pp.test); t.attempts = (t.attempts||[]).concat([{date:today(), pct:pct, grade:grade, ts:Date.now()}]).slice(-20); return Object.assign({}, pp, {test:t}); });
          setPhase('result');
        }} style={BtnStyle(C1,'white',{width:'100%', padding:'12px', fontSize:15, marginTop:8})}>{si+1<secs.length?'Nächste Aufgabe ▶':'Arbeit abgeben 🏁'}</button>
      </div>}
    </div>;
  }
  var tot = scores.reduce(function(a,x){ return a+x.s; }, 0), max = scores.reduce(function(a,x){ return a+x.m; }, 0);
  var pct = max ? tot/max : 0, grade = musikGrade(pct);
  return <div ref={topRef} data-test-result={grade}>
    <div style={card({textAlign:'center', background:grade<=2?'linear-gradient(135deg,#dcfce7,#bbf7d0)':grade<=3?'#fef9c3':'#ffedd5', border:'none'})}>
      <div style={{fontSize:52}}>{grade<=1?'🏆':grade<=2?'🌟':grade<=3?'👍':'💪'}</div>
      <div style={{fontWeight:900, fontSize:30, color:C2}}>Note {grade}</div>
      <div style={{fontSize:14, color:G700}}>{tot} von {max} Punkten ({Math.round(pct*100)} %)</div>
      <div style={{fontSize:13, color:G600, marginTop:6}}>{grade<=2 ? 'Wow, du bist bereit für die Arbeit!' : grade<=3 ? 'Gut! Schau dir die schwächeren Aufgaben nochmal an.' : 'Kein Problem — dafür ist die Probe da. Übe die roten Bereiche und versuch es nochmal!'}</div>
    </div>
    <div style={card()}>
      {scores.map(function(x, k){ var r = x.m ? x.s/x.m : 0;
        return <div key={k} style={{display:'flex', alignItems:'center', gap:8, padding:'5px 0', borderBottom:k<scores.length-1?'1px solid '+G100:'none'}}>
          <span>{r>=0.85?'🟢':r>=0.6?'🟡':'🔴'}</span><span style={{flex:1, fontSize:12.5}}>{k+1}. {x.title}</span><b style={{fontSize:13}}>{x.s}/{x.m}</b></div>; })}
    </div>
    <button onClick={function(){ setPhase('intro'); }} style={BtnStyle(C1,'white',{width:'100%', padding:'12px', fontSize:14, marginBottom:8})}>Nochmal mit neuen Aufgaben</button>
    <button onClick={function(){ go('home'); }} style={BtnStyle(G100,G600,{width:'100%', padding:'10px'})}>Zur Musik-Startseite</button>
  </div>;
}

// ─── Rahmen ──────────────────────────────────────────────────────────────────
var TITLES = {home:'🎵 Musik', story:'📖 Zeitreise mit Fis', station:'📖 Zeitreise mit Fis', drills:'🏋️ Übungsraum', drill:'🏋️ Übungsraum',
  quiz:'🧠 Wissens-Check', cards:'🗂️ Lernkarten', games:'🎮 Spiele', game:'🎮 Spiele', tips:'💡 Merk-Tricks', test:'🏆 Probe-Klassenarbeit'};
var BACK = {cards:'home', story:'home', station:'story', drills:'home', drill:'drills', quiz:'home', games:'home', game:'games', tips:'home', test:'home'};
function notePct(pid, p){ try{ localStorage.setItem('ka_pct_musik_'+pid, String(musikProgress(p).pct)); }catch(e){} }

function MusikApp({ player, onUpdateScore, onExit, initialView }){
  var pid = player && player.id;
  var [p, setP] = useState(null);
  var [view, setView] = useState({v: TITLES[initialView] ? initialView : 'home'});
  var [toast, setToast] = useState(null);
  var pRef = useRef(null), saveT = useRef(null), dirty = useRef(false), toastT = useRef(null);
  var meta = kaSubject('musik') || {};

  useEffect(function(){
    var alive = true;
    musikLoad(pid).then(function(d){ if(alive){ pRef.current = d; setP(d); notePct(pid, d); } });
    function flush(){ if(dirty.current && pRef.current){ dirty.current=false; musikSave(pid, pRef.current, true); } }
    function onVis(){ if(document.visibilityState==='hidden') flush(); }
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', flush);
    return function(){ alive=false; clearTimeout(saveT.current); flush(); stopReading(); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pagehide', flush); };
  }, [pid]);

  function update(fn){
    var next = fn(pRef.current || emptyProgress());
    pRef.current = next; setP(next); dirty.current = true;
    notePct(pid, next);
    clearTimeout(saveT.current);
    saveT.current = setTimeout(function(){ if(dirty.current){ dirty.current=false; musikSave(pid, pRef.current, false); } }, 1500);
  }
  function award(pts){
    if(!pts || pts<0) return;
    onUpdateScore && onUpdateScore(pts);
    setToast('+'+pts); clearTimeout(toastT.current); toastT.current = setTimeout(function(){ setToast(null); }, 1200);
  }
  function go(v, arg){ stopReading(); setView({v:v, arg:arg}); window.scrollTo(0,0); }
  function back(){ stopReading(); if(view.v==='home') onExit(); else go(BACK[view.v]||'home'); }

  var body = null;
  if(!p) body = <div style={{textAlign:'center', padding:40, color:G400}}>Lade …</div>;
  else if(view.v==='home') body = <MusikHome p={p} go={go}/>;
  else if(view.v==='story') body = <StoryMap p={p} go={go}/>;
  else if(view.v==='station'){ var st = M_STATIONS.filter(function(s){ return s.n===view.arg; })[0]; body = st ? <StationPlayer key={st.n} station={st} p={p} update={update} award={award} go={go}/> : null; }
  else if(view.v==='drills') body = <DrillMenu p={p} go={go}/>;
  else if(view.v==='drill') body = <DrillScreen key={view.arg} id={view.arg} p={p} update={update} award={award} go={go}/>;
  else if(view.v==='quiz') body = <QuizScreen p={p} update={update} award={award}/>;
  else if(view.v==='games') body = <GamesMenu p={p} go={go}/>;
  else if(view.v==='game') body = <GameScreen key={view.arg} id={view.arg} p={p} update={update} award={award}/>;
  else if(view.v==='cards') body = <CardsScreen p={p} update={update} award={award}/>;
  else if(view.v==='tips') body = <TipsScreen/>;
  else if(view.v==='test') body = <TestScreen p={p} update={update} award={award} go={go}/>;

  return <div data-musik-app="1" style={{maxWidth:480, margin:'0 auto', minHeight:'100vh', display:'flex', flexDirection:'column', background:'#fbfaff'}}>
    <style>{'@keyframes musikPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.025)}} .musik-pulse{animation:musikPulse 1.6s ease-in-out infinite}'}</style>
    <div style={{background:'linear-gradient(135deg,'+C1+','+C2+')', padding:'12px 14px', display:'flex', alignItems:'center', gap:10, position:'sticky', top:0, zIndex:50}}>
      <button data-back="1" onClick={back} style={{background:'rgba(255,255,255,0.2)', border:'none', color:'white', padding:'5px 10px', borderRadius:8, cursor:'pointer', fontSize:14, touchAction:'manipulation'}}>←</button>
      <div style={{flex:1}}>
        <div style={{fontWeight:'bold', fontSize:15, color:'white'}}>{TITLES[view.v]||'Musik'}</div>
        <div style={{fontSize:10, color:'rgba(255,255,255,0.75)'}}>{meta.topic||'Musik'} · {player&&player.name}</div>
      </div>
      <div style={{fontSize:12, color:'white', fontWeight:'bold', position:'relative'}}>
        {player&&(player.total_score||0)} Pkt
        {toast&&<span style={{position:'absolute', right:0, top:18, background:GOLD, color:'white', borderRadius:10, padding:'2px 8px', fontSize:12, whiteSpace:'nowrap'}}>{toast} ⭐</span>}
      </div>
    </div>
    <div style={{flex:1, padding:'12px 10px 30px'}}>{body}</div>
  </div>;
}

export { MusikApp };

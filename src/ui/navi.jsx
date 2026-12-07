// NaWi (intern „navi“) — eigenes Fach für die Klassenarbeit „Atmung, Blut und Kreislaufsystem".
//
// Eine abgeschlossene Mini-App innerhalb der Lern-App (eigener Kopf, eigene
// Navigation, keine Sprach-Menüs):
//   📖 Die Reise von Eri   Geschichte in 8 Stationen, Fragen nach jedem Absatz
//   🖍️ Beschriften-Labor   erst Begriffe schieben, nach 2 Runden selbst tippen
//   🎬 Abläufe         Atmung, Gasaustausch, Herz, Kreislauf als Animation
//   🗂️ Lernkarten          Karteikarten zum Umdrehen, Karteikasten mit 4 Fächern
//   🧠 Wissens-Check       10 Fragen, schwächste zuerst
//   🎮 Spiele              Kreislauf-Rennen, Herz ausmalen, Wahr/Falsch-Blitz,
//                          Fehlerdetektiv, Memory, Atem-Simulator
//   💡 Merk-Tricks         Reim, Eselsbrücken
//   🏆 Probe-Klassenarbeit erst ab 75 % Fortschritt freigeschaltet
// Inhalte und Fortschrittslogik: core/navi.js, Bilder: ui/navi-figures.jsx.
import { CREDIT, tallyAnswer } from '../core/leitner.js';
import {
  DRAG_NEEDED, NAVI_BLOOD, NAVI_BREATH_SORT, NAVI_CLOZE, NAVI_DETECTIVE, NAVI_EXPLAIN, NAVI_FIGURES, NAVI_MATCH,
  NAVI_MEMORY, NAVI_QUESTIONS, NAVI_RACE, NAVI_STATIONS, NAVI_TABLE, NAVI_TEST_DATE, NAVI_TIPS, NAVI_TOPICS,
  TYPE_NEEDED, UNLOCK_PCT, daysUntilTest, emptyProgress, figMode, figState, naviCheck, naviGrade, naviKeywords,
  naviLoad, naviProgress, naviSave, parseDetective, pickQuestions, questionById, recordQuestion, shuffled, typedVariant, checkTyped,
  NAVI_CARDS, cardBox, pickCards, recordCard, NAVI_BREATH_TABLE,
  NAVI_TERMS2, NAVI_CLOZE2, parseCloze2, NAVI_FIX, NAVI_WHY, NAVI_GLOSSARY, naviNorm,
} from '../core/navi.js';
import { useEffect, useMemo, useRef, useState } from '../core/react.js';
import { speakLong, ttsSupported } from '../core/tts.js';
import { BtnStyle, G100, G200, G400, G500, G600, G700, G900, GR, RE } from '../core/theme.js';
import { BreathArt, HEART_REGIONS, HEART_REGION_NAMES, HeartArt, LabelRound, NAVI_FIG } from './navi-figures.jsx';
import { ANIM_FOR_FIG, AnimMenu, AnimScreen } from './navi-anim.jsx';

var C1 = '#be123c', C2 = '#7f1d1d', CL = '#fff1f2', GOLD = '#f59e0b';
var GAME_CAP_PER_DAY = 3; // so oft am Tag gibt ein Spiel Punkte

function today(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function card(extra){ return Object.assign({background:'white', borderRadius:14, border:'1px solid '+G200, padding:14, marginBottom:10, boxShadow:'0 1px 4px rgba(0,0,0,0.05)'}, extra||{}); }
function tile(extra){ return Object.assign({display:'flex', alignItems:'center', gap:12, width:'100%', padding:'12px 14px', marginBottom:8, borderRadius:14, border:'1px solid '+G200, background:'white', cursor:'pointer', textAlign:'left', touchAction:'manipulation', boxShadow:'0 1px 4px rgba(0,0,0,0.06)'}, extra||{}); }

// ─── Vorlesen ────────────────────────────────────────────────────────────────
// Immer nur ein Text gleichzeitig: Startet ein Knopf, hört der vorige auf.
var activeStop = null;
function stopReading(){ if(activeStop){ var f = activeStop; activeStop = null; f(); } }
var AUTO_KEY = 'nawi_eri_autoread';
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

// 🔊-Knopf: liest text vor, nochmal tippen = stopp. Klicks gehen nicht an
// umgebende Elemente (z. B. Lernkarte umdrehen).
function ReadButton({ text, opts, label, style }){
  var r = useReader();
  if(!ttsSupported() || !text) return null;
  return <button type="button" aria-label={r.on ? 'Vorlesen stoppen' : 'Vorlesen'} data-read={r.on?'on':'off'}
    onClick={function(e){ e.stopPropagation(); if(r.on) r.stop(); else r.start(text, opts); }}
    style={Object.assign({border:'1px solid '+(r.on?C1:'#fecdd3'), background:r.on?C1:'white', color:r.on?'white':C1, borderRadius:16,
      padding:label?'4px 10px':'3px 8px', fontSize:label?12.5:14, lineHeight:1.2, cursor:'pointer', touchAction:'manipulation', flexShrink:0, fontWeight:'bold'}, style||{})}>
    {r.on ? '⏹' : '🔊'}{label ? ' '+(r.on ? 'Stopp' : label) : ''}
  </button>;
}
var ERI_VOICE = {pitch:1.15};

// ─── Frage-Karte ─────────────────────────────────────────────────────────────
// Was bei einer Frage vorgelesen wird: Frage, bei Auswahl auch die Möglichkeiten.
function questionSpeech(q, order){
  var t = q.q;
  if(q.t==='mc' && order) t += ' ' + order.map(function(i, k){ return 'Möglichkeit '+(k+1)+'. '+q.o[i]+'.'; }).join(' ');
  if(q.t==='tf') t += ' Stimmt das, oder stimmt das nicht?';
  if(q.t==='order' && order) t += ' Die Begriffe. ' + order.map(function(i){ return q.a[i]+'.'; }).join(' ');
  return t;
}

// Entscheidet beim Öffnen, ob die Frage als Auswahl oder zum Eintippen kommt —
// einmal pro Frage, damit sie sich nicht mitten in der Antwort umschaltet.
function SmartQuestion({ p, q, onDone }){
  var [qq] = useState(function(){ return typedVariant(p, q); });
  return <QuestionCard q={qq} onDone={onDone}/>;
}

function QuestionCard({ q, onDone }){
  var [ans, setAns] = useState(null);       // {ok, typo, given}
  var [input, setInput] = useState('');
  var [picked, setPicked] = useState([]);
  var order = useMemo(function(){
    if(q.t==='mc') return shuffled(q.o.map(function(_,i){ return i; }));
    if(q.t==='order') return shuffled(q.a.map(function(_,i){ return i; }));
    return null;
  }, [q.id]);
  var inputRef = useRef(null);
  useEffect(function(){ if(q.t==='type' && inputRef.current) inputRef.current.focus({preventScroll:true}); }, [q.id]);

  function finish(ok, extra){
    tallyAnswer(ok, !!(extra&&extra.skip), q.t==='type'||q.t==='order' ? CREDIT.typed : CREDIT.choice);
    setAns(Object.assign({ok:ok}, extra||{}));
  }
  function pick(i){
    if(ans) return;
    var n = picked.concat([i]); setPicked(n);
    if(n.length===q.a.length) finish(n.every(function(x, k){ return x===k; }));
  }

  var fb = ans && <div style={{marginTop:12, padding:'10px 12px', borderRadius:10, background:ans.ok?'#f0fdf4':'#fef2f2', border:'1px solid '+(ans.ok?'#86efac':'#fca5a5')}}>
    <div style={{fontWeight:'bold', fontSize:14, color:ans.ok?'#166534':'#991b1b', marginBottom:4}}>
      {ans.ok ? (ans.typo ? '✅ Richtig! (Achte auf die Schreibweise)' : ['✅ Super!','✅ Richtig!','✅ Genau!','✅ Stark!'][Math.floor(Math.random()*4)]) : '❌ Nicht ganz.'}
    </div>
    {q.t==='type'&&(!ans.ok||ans.typo)&&<div style={{fontSize:13, marginBottom:4}}>Richtig: <b>{q.show||q.a[0]}</b></div>}
    {q.t==='order'&&!ans.ok&&<div style={{fontSize:12, marginBottom:4}}>Richtig: <b>{q.a.join(' → ')}</b></div>}
    <div style={{display:'flex', gap:8, alignItems:'flex-start'}}>
      <div style={{flex:1, fontSize:12.5, color:G600, lineHeight:1.45}}>{q.x}</div>
      <ReadButton text={(q.t==='type'&&(!ans.ok||ans.typo) ? 'Richtig ist: '+(q.show||q.a[0])+'. ' : '')+q.x}/>
    </div>
    <button onClick={function(){ onDone(ans.ok); }} style={BtnStyle(C1,'white',{width:'100%', padding:'11px', fontSize:15, marginTop:10})}>Weiter ▶</button>
  </div>;

  return <div style={card()}>
    <div style={{fontSize:11, color:G400, marginBottom:4}}>{(NAVI_TOPICS[q.topic]||{}).icon} {(NAVI_TOPICS[q.topic]||{}).label}</div>
    <div style={{display:'flex', gap:8, alignItems:'flex-start', marginBottom:12}}>
      <div style={{flex:1, fontSize:15.5, fontWeight:'bold', color:G900, lineHeight:1.4}}>{q.q}</div>
      <ReadButton text={questionSpeech(q, order)}/>
    </div>
    {q.fromMc&&<div style={{fontSize:12, color:'#0e7490', background:'#ecfeff', border:'1px solid #a5f3fc', borderRadius:8, padding:'5px 9px', marginBottom:10}}>✍️ Das kannst du schon! Schreib die Antwort jetzt selbst auf.</div>}

    {q.t==='mc'&&order.map(function(i){
      var isA = i===q.a, chosen = ans && ans.given===i;
      var bg = !ans ? 'white' : isA ? '#dcfce7' : chosen ? '#fee2e2' : 'white';
      var bd = !ans ? G200 : isA ? GR : chosen ? RE : G200;
      return <button key={i} disabled={!!ans} onClick={function(){ finish(i===q.a, {given:i}); }}
        style={{display:'block', width:'100%', textAlign:'left', padding:'11px 12px', marginBottom:7, borderRadius:10, border:'2px solid '+bd, background:bg, fontSize:14, color:G900, cursor:ans?'default':'pointer', touchAction:'manipulation'}}>{q.o[i]}</button>;
    })}

    {q.t==='tf'&&<div style={{display:'flex', gap:8}}>
      {[true,false].map(function(v){
        var chosen = ans && ans.given===v, isA = v===q.a;
        return <button key={String(v)} disabled={!!ans} onClick={function(){ finish(v===q.a, {given:v}); }}
          style={{flex:1, padding:'14px 8px', borderRadius:12, fontSize:15, fontWeight:'bold', cursor:ans?'default':'pointer', touchAction:'manipulation',
            border:'2px solid '+(!ans?G200:isA?GR:chosen?RE:G200), background:!ans?'white':isA?'#dcfce7':chosen?'#fee2e2':'white'}}>
          {v ? '👍 Stimmt' : '👎 Stimmt nicht'}</button>;
      })}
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
          return <button key={i} onClick={function(){ pick(i); }} style={{padding:'9px 12px', borderRadius:16, border:'2px solid '+G200, background:'white', fontSize:13.5, fontWeight:'bold', cursor:'pointer', touchAction:'manipulation'}}>{q.a[i]}</button>;
        })}
      </div>}
      {!ans&&picked.length>0&&<div style={{fontSize:11, color:G400, marginTop:6}}>Vertippt? Tippe oben auf einen Begriff, um ab dort neu zu wählen.</div>}
    </div>}

    {fb}
  </div>;
}

// ─── Startseite ──────────────────────────────────────────────────────────────
function nextStep(p){
  for(var i=0;i<NAVI_STATIONS.length;i++){
    var s = NAVI_STATIONS[i];
    if(!(p.st[s.n] && p.st[s.n].done)) return {label:'Station '+s.n+': '+s.title, go:['station', s.n]};
  }
  for(var j=0;j<NAVI_FIGURES.length;j++){
    var f = figState(p, NAVI_FIGURES[j]);
    if(f.type < TYPE_NEEDED) return {label:'Beschriften: '+NAVI_FIG[NAVI_FIGURES[j]].title+(f.drag>=DRAG_NEEDED?' (selbst tippen)':''), go:['lab', NAVI_FIGURES[j]]};
  }
  return {label:'Wissens-Check: 10 Fragen', go:['quiz']};
}

function TreasureChest({ prog, onOpen }){
  var pct = Math.min(100, Math.round(prog.pct/UNLOCK_PCT*100));
  if(prog.unlocked){
    return <button onClick={onOpen} className="navi-pulse" style={{width:'100%', border:'none', borderRadius:18, padding:'16px 14px', marginBottom:12, cursor:'pointer', textAlign:'left',
      background:'linear-gradient(135deg,#fde68a,#f59e0b 60%,#d97706)', boxShadow:'0 4px 18px rgba(245,158,11,0.45)', display:'flex', alignItems:'center', gap:12}}>
      <span style={{fontSize:44}}>🎁</span>
      <div style={{flex:1}}>
        <div style={{fontWeight:900, fontSize:17, color:'#78350f'}}>Probe-Klassenarbeit freigeschaltet!</div>
        <div style={{fontSize:12.5, color:'#78350f'}}>Teste dich wie in der echten Arbeit — mit Note.{!prog.reached && <span> Ab {UNLOCK_PCT} % Lernfortschritt gibt es 100 Bonuspunkte.</span>}</div>
      </div>
      <span style={{fontSize:22, color:'#78350f'}}>›</span>
    </button>;
  }
  return <button onClick={onOpen} style={{width:'100%', border:'2px dashed '+GOLD, borderRadius:18, padding:'14px', marginBottom:12, cursor:'pointer', textAlign:'left',
    background:'linear-gradient(135deg,#fffbeb,#fef3c7)', display:'block'}}>
    <div style={{display:'flex', alignItems:'center', gap:12}}>
      <span style={{fontSize:40, filter:'grayscale(0.2)'}}>🔒</span>
      <div style={{flex:1}}>
        <div style={{fontWeight:900, fontSize:15.5, color:'#92400e'}}>Geheime Probe-Klassenarbeit</div>
        <div style={{fontSize:12, color:'#92400e'}}>Bei {UNLOCK_PCT} % Lernfortschritt springt die Schatzkiste auf — plus 100 Bonuspunkte! 💰</div>
      </div>
    </div>
    <div style={{height:14, borderRadius:7, background:'#fde68a', marginTop:10, overflow:'hidden', position:'relative'}}>
      <div style={{height:'100%', width:pct+'%', borderRadius:7, background:'linear-gradient(90deg,#f59e0b,#ea580c)', transition:'width .6s'}}/>
      <div style={{position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, fontWeight:'bold', color:'#78350f'}}>{prog.pct} % von {UNLOCK_PCT} %</div>
    </div>
    <div style={{fontSize:11.5, color:'#9a3412', marginTop:6, fontWeight:'bold'}}>Noch {Math.max(0, UNLOCK_PCT-prog.pct)} % bis zur Schatzkiste!</div>
  </button>;
}

function NaviHome({ p, go }){
  var prog = naviProgress(p);
  var days = daysUntilTest();
  var stDone = NAVI_STATIONS.filter(function(s){ return p.st[s.n] && p.st[s.n].done; }).length;
  var figStars = NAVI_FIGURES.filter(function(id){ return figState(p,id).type>=TYPE_NEEDED; }).length;
  var nx = nextStep(p);
  var d = NAVI_TEST_DATE.split('-');
  return <div>
    <div style={card({background:'linear-gradient(135deg,'+CL+',#ffe4e6)', border:'1px solid #fecdd3', display:'flex', alignItems:'center', gap:12})}>
      <span style={{fontSize:34}}>📅</span>
      <div style={{flex:1}}>
        <div style={{fontWeight:'bold', fontSize:14, color:C2}}>Klassenarbeit am {d[2]}.{d[1]}.</div>
        <div style={{fontSize:12.5, color:C1}}>{days>1 ? 'Noch '+days+' Tage — jeden Tag ein bisschen!' : days===1 ? 'Morgen ist es so weit — du schaffst das! 💪' : days===0 ? 'Heute ist die Arbeit — viel Erfolg! 🍀' : 'Die Arbeit ist geschafft. Wiederholen schadet nie!'}</div>
      </div>
    </div>

    <TreasureChest prog={prog} onOpen={function(){ go('test'); }}/>

    <button onClick={function(){ go.apply(null, nx.go); }} style={tile({background:'linear-gradient(135deg,#ecfeff,#cffafe)', border:'1px solid #67e8f9'})}>
      <span style={{fontSize:26}}>👉</span>
      <div style={{flex:1}}><div style={{fontWeight:'bold', fontSize:13.5, color:'#155e75'}}>Als Nächstes</div><div style={{fontSize:12, color:'#0e7490'}}>{nx.label}</div></div>
      <span style={{color:'#0e7490'}}>›</span>
    </button>

    {[
      {icon:'📖', title:'Die Reise von Eri', sub:'Geschichte · '+stDone+'/'+NAVI_STATIONS.length+' Stationen', bar:prog.story, action:function(){ go('story'); }},
      {icon:'🖍️', title:'Beschriften-Labor', sub:'Herz, Lunge, Kreislauf · '+figStars+'/'+NAVI_FIGURES.length+' ⭐', bar:prog.figures, action:function(){ go('labs'); }},
      {icon:'🎬', title:'Abläufe in Bewegung', sub:'Bauch-/Brustatmung, Herzschlag, Kreislauf animiert', action:function(){ go('anims'); }},
      {icon:'🗂️', title:'Lernkarten', sub:'Karte umdrehen · '+NAVI_CARDS.filter(function(c){ return cardBox(p,c.id)>=2; }).length+'/'+NAVI_CARDS.length+' sicher', action:function(){ go('cards'); }},
      {icon:'🧠', title:'Wissens-Check', sub:'10 Fragen — deine schwächsten zuerst', bar:prog.knowledge, action:function(){ go('quiz'); }},
      {icon:'🎮', title:'Spiele', sub:'Kreislauf-Rennen, Herz ausmalen, Memory …', action:function(){ go('games'); }},
      {icon:'📚', title:'Fachbegriffe-Lexikon', sub:NAVI_GLOSSARY.length+' Begriffe: was ist das, was macht es?', action:function(){ go('lexikon'); }},
      {icon:'💡', title:'Merk-Tricks', sub:'Reime und Eselsbrücken', action:function(){ go('tips'); }},
    ].map(function(it, i){
      return <button key={i} onClick={it.action} style={tile()}>
        <span style={{fontSize:26, flexShrink:0}}>{it.icon}</span>
        <div style={{flex:1}}>
          <div style={{fontWeight:'bold', fontSize:13.5, color:G900}}>{it.title}</div>
          <div style={{fontSize:11.5, color:G500}}>{it.sub}</div>
          {it.bar!=null&&<div style={{height:5, borderRadius:3, background:G100, marginTop:5}}><div style={{height:'100%', width:it.bar+'%', borderRadius:3, background:C1}}/></div>}
        </div>
        <span style={{color:G400}}>›</span>
      </button>;
    })}
    <div style={{fontSize:11, color:G400, textAlign:'center', marginTop:6}}>Fortschritt gesamt: {prog.pct} % · Geschichte {prog.story} % · Bilder {prog.figures} % · Wissen {prog.knowledge} %</div>
  </div>;
}

// ─── Geschichte ──────────────────────────────────────────────────────────────
function StoryMap({ p, go }){
  return <div>
    <div style={card({background:CL, border:'1px solid #fecdd3'})}>
      <div style={{display:'flex', gap:10, alignItems:'center'}}>
        <span style={{fontSize:36}}>🔴</span>
        <div style={{fontSize:13, color:C2, lineHeight:1.45}}>Begleite <b>Eri</b>, eine rote Blutzelle, auf ihrer Reise durch deinen Körper. Unterwegs fragt sie dich immer wieder, was du dir gemerkt hast.</div>
      </div>
    </div>
    {NAVI_STATIONS.map(function(s, i){
      var done = p.st[s.n] && p.st[s.n].done;
      var open = i===0 || (p.st[NAVI_STATIONS[i-1].n] && p.st[NAVI_STATIONS[i-1].n].done) || done;
      return <div key={s.n}>
        {i>0&&<div style={{width:4, height:14, background:open?C1:G200, margin:'-4px 0 4px 33px', borderRadius:2}}/>}
        <button disabled={!open} onClick={function(){ go('station', s.n); }} style={tile({opacity:open?1:0.5, cursor:open?'pointer':'default', border:'2px solid '+(done?'#86efac':open?'#fda4af':G200), background:done?'#f0fdf4':'white'})}>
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

// Vorlese-Knopf in Eris Sprechblase; mit „immer vorlesen“ startet er von selbst.
function EriReader({ text, auto }){
  var r = useReader();
  useEffect(function(){ if(auto && ttsSupported()) r.start(text, ERI_VOICE); }, []);
  if(!ttsSupported()) return null;
  return <button type="button" data-read={r.on?'on':'off'} onClick={function(){ if(r.on) r.stop(); else r.start(text, ERI_VOICE); }}
    style={{border:'1px solid '+C1, background:r.on?C1:'white', color:r.on?'white':C1, borderRadius:16, padding:'5px 12px', fontSize:13, fontWeight:'bold', cursor:'pointer', touchAction:'manipulation'}}>
    {r.on ? '⏹ Stopp' : '🔊 Eri liest vor'}</button>;
}

function StationPlayer({ station, p, update, award, go }){
  var [idx, setIdx] = useState(0);
  var [phase, setPhase] = useState('read');      // read | ask | retry | done
  var [queue, setQueue] = useState([]);
  var [retry, setRetry] = useState([]);
  var [stats, setStats] = useState({first:0, total:0, pts:0});
  var [qKey, setQKey] = useState(0);
  var topRef = useRef(null);
  var text = station.text, ask = station.ask;
  var [auto, setAuto] = useState(autoReadOn);
  useEffect(function(){ if(phase!=='read') stopReading(); }, [phase]);
  var wasDone = !!(p.st[station.n] && p.st[station.n].done);

  useEffect(function(){ if(topRef.current) topRef.current.scrollIntoView({block:'start'}); }, [idx, phase]);

  function afterRead(){
    var qs = ask[idx] || [];
    if(qs.length){ setQueue(qs.slice()); setPhase('ask'); }
    else advance();
  }
  function advance(){
    if(idx < text.length-1){ setIdx(idx+1); setPhase('read'); return; }
    if(retry.length){ setQueue(retry.slice()); setRetry([]); setPhase('retry'); return; }
    finish();
  }
  function finish(){
    setPhase('done');
    var best = stats.total ? stats.first/stats.total : 1;
    var bonus = wasDone ? 5 : 20;
    award(bonus);
    setStats(function(s){ return Object.assign({}, s, {pts:s.pts+bonus}); });
    update(function(pp){
      var st = Object.assign({}, pp.st);
      var old = st[station.n] || {};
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
  var progressPct = Math.round(((idx + (phase==='read'?0:0.5)) / text.length) * 100);

  return <div ref={topRef}>
    <div style={{display:'flex', alignItems:'center', gap:8, marginBottom:10}}>
      <span style={{fontSize:24}}>{station.icon}</span>
      <div style={{flex:1}}>
        <div style={{fontSize:11, color:G400}}>Station {station.n} von {NAVI_STATIONS.length}</div>
        <div style={{fontWeight:'bold', fontSize:15, color:C2}}>{station.title}</div>
      </div>
    </div>
    <div style={{height:6, borderRadius:3, background:G100, marginBottom:12}}><div style={{height:'100%', width:(phase==='done'?100:progressPct)+'%', borderRadius:3, background:C1, transition:'width .4s'}}/></div>

    {phase==='read'&&<div>
      {idx>0&&<div style={{fontSize:12, color:G400, marginBottom:8, lineHeight:1.4, maxHeight:60, overflow:'hidden', WebkitMaskImage:'linear-gradient(#000,transparent)'}}>{text[idx-1]}</div>}
      <div style={{display:'flex', gap:10, alignItems:'flex-start'}}>
        <div style={{width:42, height:42, borderRadius:21, background:'radial-gradient(circle at 50% 50%,#fca5a5 0 30%,#dc2626 31%)', flexShrink:0, boxShadow:'0 2px 6px rgba(220,38,38,0.4)'}}/>
        <div style={{flex:1, background:CL, border:'1px solid #fecdd3', borderRadius:'4px 16px 16px 16px', padding:'12px 14px', fontSize:15, lineHeight:1.55, color:G900}}>
          {text[idx]}
          <div style={{display:'flex', gap:8, alignItems:'center', marginTop:10, flexWrap:'wrap'}}>
            <EriReader key={station.n+'-'+idx} text={text[idx]} auto={auto}/>
            {ttsSupported()&&<label style={{display:'flex', alignItems:'center', gap:5, fontSize:12, color:G600, cursor:'pointer'}}>
              <input type="checkbox" checked={auto} onChange={function(e){ setAutoRead(e.target.checked); setAuto(e.target.checked); }}/> Eri liest immer vor</label>}
          </div>
        </div>
      </div>
      <button onClick={afterRead} style={BtnStyle(C1,'white',{width:'100%', padding:'13px', fontSize:15, marginTop:14})}>
        {(ask[idx]||[]).length ? 'Weiter — Eri hat eine Frage ❓' : 'Weiter ▶'}</button>
    </div>}

    {(phase==='ask'||phase==='retry')&&queue.length>0&&<div>
      <div style={{fontSize:12, color:C1, fontWeight:'bold', marginBottom:6}}>{phase==='retry' ? '🔁 Eri fragt nochmal nach — die waren knifflig:' : '🔴 Eri fragt:'}</div>
      <SmartQuestion key={qKey+'-'+queue[0]} p={p} q={questionById(queue[0])} onDone={answered}/>
    </div>}

    {phase==='done'&&<div style={card({textAlign:'center'})}>
      <div style={{fontSize:44}}>🎉</div>
      <div style={{fontWeight:900, fontSize:18, color:C2, marginBottom:4}}>Station geschafft!</div>
      <div style={{fontSize:13, color:G600, marginBottom:4}}>{stats.first} von {totalQ} Fragen beim ersten Versuch richtig</div>
      <div style={{fontSize:14, fontWeight:'bold', color:GOLD, marginBottom:12}}>+{stats.pts} Punkte</div>
      {station.figure&&ANIM_FOR_FIG[station.figure]&&<button onClick={function(){ go('anim', ANIM_FOR_FIG[station.figure]); }} style={BtnStyle('#ecfeff','#0e7490',{width:'100%', padding:'11px', fontSize:14, marginBottom:8, border:'1px solid #67e8f9'})}>🎬 Den Ablauf in Bewegung ansehen</button>}
      {station.figure&&<button onClick={function(){ go('lab', station.figure); }} style={BtnStyle('#0e7490','white',{width:'100%', padding:'12px', fontSize:14, marginBottom:8})}>🖍️ Jetzt „{NAVI_FIG[station.figure].title}" beschriften</button>}
      {station.n < NAVI_STATIONS.length
        ? <button onClick={function(){ go('station', station.n+1); }} style={BtnStyle(C1,'white',{width:'100%', padding:'12px', fontSize:14, marginBottom:8})}>Weiter zu Station {station.n+1} ▶</button>
        : <div style={{fontSize:13, color:'#166534', fontWeight:'bold', marginBottom:8}}>Eris Reise ist komplett! 🏁</div>}
      <button onClick={function(){ go('story'); }} style={BtnStyle(G100,G600,{width:'100%', padding:'10px'})}>Zur Übersicht</button>
    </div>}
  </div>;
}

// ─── Beschriften-Labor ───────────────────────────────────────────────────────
function Dots({ n, of, color }){
  var out=[]; for(var i=0;i<of;i++) out.push(<span key={i} style={{display:'inline-block', width:10, height:10, borderRadius:5, marginRight:3, background:i<n?color:G200}}/>);
  return <span>{out}</span>;
}

function LabMenu({ p, go }){
  return <div>
    <div style={card({background:'#ecfeff', border:'1px solid #a5f3fc', fontSize:12.5, color:'#155e75', lineHeight:1.5})}>
      <b>So geht's:</b> Zuerst schiebst du die Begriffe an die richtige Stelle. Nach {DRAG_NEEDED} gelungenen Runden schreibst du sie selbst — wie in der Arbeit. Nach {TYPE_NEEDED} fehlerfreien Tipp-Runden gibt es den ⭐.
    </div>
    {NAVI_FIGURES.map(function(id){
      var f = figState(p, id), fig = NAVI_FIG[id];
      var star = f.type>=TYPE_NEEDED, typing = f.drag>=DRAG_NEEDED;
      var weak = Object.keys(f.weak||{}).filter(function(k){ return f.weak[k]>0; }).length;
      return <button key={id} onClick={function(){ go('lab', id); }} style={tile({border:'2px solid '+(star?'#fcd34d':G200), background:star?'#fffbeb':'white'})}>
        <span style={{fontSize:28}}>{fig.icon}</span>
        <div style={{flex:1}}>
          <div style={{fontWeight:'bold', fontSize:14, color:G900}}>{fig.title} {star&&'⭐'}</div>
          <div style={{fontSize:11.5, color:G500, marginTop:2}}>🧩 Schieben <Dots n={Math.min(f.drag,DRAG_NEEDED)} of={DRAG_NEEDED} color="#0e7490"/> ✍️ Tippen <Dots n={Math.min(f.type,TYPE_NEEDED)} of={TYPE_NEEDED} color={GOLD}/></div>
          <div style={{fontSize:11, color:typing?'#92400e':'#0e7490', marginTop:2}}>{star ? 'Gemeistert — zum Festigen gern wiederholen' : typing ? 'Jetzt: selbst eintippen' : 'Jetzt: Begriffe schieben'}{weak?' · '+weak+' knifflige Begriffe':''}</div>
        </div>
        <span style={{color:G400}}>›</span>
      </button>;
    })}
  </div>;
}

function LabScreen({ figId, p, update, award, go }){
  var [round, setRound] = useState(0);
  var [practice, setPractice] = useState(false);
  var [result, setResult] = useState(null);
  var f = figState(p, figId);
  var mode = practice ? 'drag' : figMode(p, figId);
  var fig = NAVI_FIG[figId];

  function onFinish(r){
    var allowed = r.total>=9 ? 2 : 1;
    var success, msg, pts = 0, unlockedTyping = false, mastered = false;
    if(practice){ success = r.errors<=allowed; msg = success ? 'Gut geübt! Jetzt wieder selbst tippen?' : 'Übung macht den Meister.'; }
    else if(mode==='drag'){
      success = r.errors<=allowed;
      if(success){ pts = 10; unlockedTyping = f.drag+1>=DRAG_NEEDED; }
      msg = success ? (unlockedTyping ? 'Klasse! Ab jetzt schreibst du die Begriffe selbst. ✍️' : 'Super! Noch '+(DRAG_NEEDED-f.drag-1)+' Runde, dann tippst du selbst.')
                    : r.errors+' Fehler — höchstens '+allowed+' dürfen es sein. Nochmal!';
    } else {
      success = r.errors===0 && !r.helpUsed;
      if(success){ pts = 15; mastered = f.type+1===TYPE_NEEDED; if(mastered) pts += 30; }
      msg = r.helpUsed ? 'Mit Wörter-Hilfe zählt die Runde nicht — probier es gleich ohne!'
        : success ? (mastered ? 'WOW! Bild gemeistert! ⭐ +30 Bonus' : f.type+1>TYPE_NEEDED ? 'Perfekt wie immer! 💪' : 'Fehlerfrei! Noch '+(TYPE_NEEDED-f.type-1)+' fehlerfreie Runde bis zum ⭐.')
        : r.errors+' von '+r.total+' noch nicht richtig. Schau dir die Lösung an und versuch es nochmal!';
    }
    if(pts) award(pts);
    if(!practice){
      update(function(pp){
        var figs = Object.assign({}, pp.fig);
        var cur = Object.assign({drag:0, type:0, weak:{}}, figs[figId]);
        var weak = Object.assign({}, cur.weak);
        r.wrong.forEach(function(id){ weak[id] = (weak[id]||0)+1; });
        if(mode==='type' && r.errors===0 && !r.helpUsed) Object.keys(weak).forEach(function(id){ weak[id] = Math.max(0, weak[id]-1); });
        if(success && mode==='drag') cur.drag++;
        if(success && mode==='type') cur.type++;
        cur.weak = weak; cur.rounds = (cur.rounds||0)+1;
        figs[figId] = cur;
        return Object.assign({}, pp, {fig:figs});
      });
    }
    setResult({success:success, msg:msg, pts:pts, mode:mode});
  }

  return <div>
    <div style={{display:'flex', alignItems:'center', gap:8, marginBottom:6}}>
      <span style={{fontSize:24}}>{fig.icon}</span>
      <div style={{flex:1}}>
        <div style={{fontWeight:'bold', fontSize:15, color:G900}}>{fig.title}</div>
        <div style={{fontSize:11.5, color:mode==='drag'?'#0e7490':'#92400e'}}>{practice ? '🧩 Übungsrunde (zählt nicht)' : mode==='drag' ? '🧩 Begriffe schieben · Runde '+(f.drag+1)+' von '+DRAG_NEEDED : '✍️ Selbst eintippen · '+Math.min(f.type,TYPE_NEEDED)+'/'+TYPE_NEEDED+' fehlerfrei'}</div>
      </div>
    </div>
    {ANIM_FOR_FIG[figId]&&!result&&<button onClick={function(){ go('anim', ANIM_FOR_FIG[figId]); }} style={{border:'1px solid #67e8f9', background:'#ecfeff', color:'#0e7490', borderRadius:10, padding:'5px 10px', fontSize:12, fontWeight:'bold', cursor:'pointer', marginBottom:6}}>🎬 Ablauf in Bewegung ansehen</button>}
    <LabelRound key={figId+'-'+round+'-'+mode} figId={figId} mode={mode} onFinish={onFinish}/>
    {result&&<div style={card({marginTop:10, textAlign:'center', border:'2px solid '+(result.success?'#86efac':'#fdba74'), background:result.success?'#f0fdf4':'#fff7ed'})}>
      <div style={{fontSize:30}}>{result.success?'🎉':'💪'}</div>
      <div style={{fontSize:14, fontWeight:'bold', color:result.success?'#166534':'#9a3412', margin:'4px 0 6px'}}>{result.msg}</div>
      {result.pts>0&&<div style={{fontSize:13, color:GOLD, fontWeight:'bold', marginBottom:8}}>+{result.pts} Punkte</div>}
      <div style={{display:'flex', gap:8}}>
        <button onClick={function(){ go('labs'); }} style={BtnStyle(G100,G600,{flex:1, padding:'11px'})}>Übersicht</button>
        <button onClick={function(){ setResult(null); setPractice(false); setRound(round+1); window.scrollTo(0,0); }} style={BtnStyle(C1,'white',{flex:2, padding:'11px', fontSize:14})}>Nochmal ▶</button>
      </div>
      {!practice&&figMode(p, figId)==='type'&&!result.success&&<button onClick={function(){ setResult(null); setPractice(true); setRound(round+1); }} style={BtnStyle('#ecfeff','#0e7490',{width:'100%', padding:'9px', marginTop:8, fontSize:12})}>🧩 Erst nochmal schieben zum Üben</button>}
    </div>}
  </div>;
}

// ─── Wissens-Check ───────────────────────────────────────────────────────────
function QuizScreen({ p, update, award }){
  var [topic, setTopic] = useState(null);
  var [list, setList] = useState(null);
  var [i, setI] = useState(0);
  var [ok, setOk] = useState(0);
  function start(t){ setTopic(t); setList(pickQuestions(p, 10, t)); setI(0); setOk(0); }
  if(!list){
    return <div>
      <div style={{fontSize:13, color:G600, marginBottom:10}}>Wähle ein Thema — oder alles gemischt. Fragen, die du noch nicht sicher kannst, kommen zuerst.</div>
      <button onClick={function(){ start(null); }} style={tile({background:CL, border:'2px solid #fda4af'})}><span style={{fontSize:24}}>🎲</span><div style={{fontWeight:'bold', fontSize:14}}>Alles gemischt</div></button>
      {Object.keys(NAVI_TOPICS).map(function(k){
        var qs = NAVI_QUESTIONS.filter(function(q){ return q.topic===k; });
        var sure = qs.filter(function(q){ return ((p.q[q.id]||{}).ok||0)>=2; }).length;
        return <button key={k} onClick={function(){ start(k); }} style={tile({padding:'10px 14px'})}>
          <span style={{fontSize:22}}>{NAVI_TOPICS[k].icon}</span>
          <div style={{flex:1}}><div style={{fontWeight:'bold', fontSize:13}}>{NAVI_TOPICS[k].label}</div><div style={{fontSize:11, color:G500}}>{sure}/{qs.length} sicher</div></div>
          <span style={{color:G400}}>›</span>
        </button>;
      })}
    </div>;
  }
  if(i>=list.length){
    return <div style={card({textAlign:'center'})}>
      <div style={{fontSize:40}}>{ok>=list.length*0.8?'🏆':ok>=list.length*0.5?'👍':'💪'}</div>
      <div style={{fontWeight:900, fontSize:18, color:C2}}>{ok} von {list.length} richtig</div>
      <div style={{fontSize:13, color:GOLD, fontWeight:'bold', margin:'6px 0 12px'}}>+{ok*2} Punkte</div>
      <button onClick={function(){ start(topic); }} style={BtnStyle(C1,'white',{width:'100%', padding:'12px', fontSize:14, marginBottom:8})}>Nochmal 10 Fragen</button>
      <button onClick={function(){ setList(null); }} style={BtnStyle(G100,G600,{width:'100%', padding:'10px'})}>Anderes Thema</button>
    </div>;
  }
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
    var all = boxCount(NAVI_CARDS);
    return <div>
      <div style={{fontSize:13, color:G600, marginBottom:10, lineHeight:1.45}}>Lies die Frage, überlege dir die Antwort — dann tippe auf die Karte zum Umdrehen. Sei ehrlich: <b>„Wusste ich“</b> schiebt die Karte ein Fach weiter, <b>„Nochmal“</b> zurück an den Anfang.</div>
      <div style={card({display:'flex', gap:6, padding:10})}>
        {all.map(function(n, b){ return <div key={b} style={{flex:1, textAlign:'center', background:BOX_COLORS[b], borderRadius:8, padding:'6px 2px'}}>
          <div style={{fontWeight:900, fontSize:17, color:G900}}>{n}</div><div style={{fontSize:9.5, color:G700}}>{BOX_NAMES[b]}</div></div>; })}
      </div>
      <button onClick={function(){ start(null); }} style={tile({background:CL, border:'2px solid #fda4af'})}><span style={{fontSize:24}}>🎲</span><div><div style={{fontWeight:'bold', fontSize:14}}>Alles gemischt</div><div style={{fontSize:11, color:G500}}>12 Karten, unsichere zuerst</div></div></button>
      {Object.keys(NAVI_TOPICS).map(function(k){
        var cs = NAVI_CARDS.filter(function(c){ return c.topic===k; });
        if(!cs.length) return null;
        var sure = cs.filter(function(c){ return cardBox(p,c.id)>=2; }).length;
        return <button key={k} onClick={function(){ start(k); }} style={tile({padding:'10px 14px'})}>
          <span style={{fontSize:22}}>{NAVI_TOPICS[k].icon}</span>
          <div style={{flex:1}}><div style={{fontWeight:'bold', fontSize:13}}>{NAVI_TOPICS[k].label}</div><div style={{fontSize:11, color:G500}}>{sure}/{cs.length} sicher</div></div>
          <span style={{color:G400}}>›</span>
        </button>;
      })}
    </div>;
  }

  if(i>=list.length){
    return <div style={card({textAlign:'center'})}>
      <div style={{fontSize:40}}>{known===list.length?'🏆':known>=list.length*0.6?'👍':'💪'}</div>
      <div style={{fontWeight:900, fontSize:18, color:C2}}>{known} von {list.length} gewusst</div>
      {again.length>0&&<div style={{fontSize:12.5, color:G600, margin:'6px 0'}}>{again.length} Karte{again.length>1?'n':''} solltest du gleich nochmal anschauen.</div>}
      {again.length>0&&<button onClick={function(){ start(topic, shuffled(again)); }} style={BtnStyle(GOLD,'white',{width:'100%', padding:'12px', fontSize:14, margin:'8px 0'})}>🔁 Nur die {again.length} unsicheren nochmal</button>}
      <button onClick={function(){ start(topic); }} style={BtnStyle(C1,'white',{width:'100%', padding:'12px', fontSize:14, marginBottom:8})}>Neue Karten</button>
      <button onClick={function(){ setList(null); }} style={BtnStyle(G100,G600,{width:'100%', padding:'10px'})}>Anderes Thema</button>
    </div>;
  }

  var c = list[i], box = cardBox(p, c.id);
  function rate(good){
    var res = recordCard(p, c.id, good);
    update(function(pp){ return recordCard(pp, c.id, good); });
    tallyAnswer(good, false, CREDIT.choice);
    if(good){ setKnown(known+1); if(res.cards[c.id].up) award(1); }
    else setAgain(again.concat([c]));
    setFlip(false); setI(i+1);
  }
  return <div>
    <div style={{display:'flex', justifyContent:'space-between', fontSize:12, color:G500, marginBottom:6}}>
      <span>Karte {i+1} von {list.length}</span>
      <span style={{background:BOX_COLORS[box], borderRadius:8, padding:'1px 8px', color:G700}}>{BOX_NAMES[box]}</span>
    </div>
    <div onClick={function(){ setFlip(!flip); }} data-card={c.id} style={{perspective:1000, cursor:'pointer', touchAction:'manipulation', marginBottom:12}}>
      <div style={{position:'relative', minHeight:230, transition:'transform 0.45s', transformStyle:'preserve-3d', transform:flip?'rotateY(180deg)':'none'}}>
        <div style={card({position:'absolute', inset:0, margin:0, backfaceVisibility:'hidden', WebkitBackfaceVisibility:'hidden', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', textAlign:'center', background:'linear-gradient(135deg,white,'+CL+')', border:'2px solid #fecdd3'})}>
          <div style={{fontSize:11, color:C1, marginBottom:10}}>{NAVI_TOPICS[c.topic].icon} {NAVI_TOPICS[c.topic].label}</div>
          <div style={{fontWeight:'bold', fontSize:19, color:C2, lineHeight:1.35}}>{c.f}</div>
          {!flip&&<ReadButton key={c.id+'f'} text={c.f} style={{marginTop:12}}/>}
          <div style={{fontSize:11.5, color:G400, marginTop:12}}>👆 Antippen zum Umdrehen</div>
        </div>
        <div style={card({position:'absolute', inset:0, margin:0, backfaceVisibility:'hidden', WebkitBackfaceVisibility:'hidden', transform:'rotateY(180deg)', display:'flex', flexDirection:'column', justifyContent:'center', background:'#f0fdf4', border:'2px solid #86efac', overflow:'auto'})}>
          <div style={{fontSize:11, color:'#166534', marginBottom:6, textAlign:'center'}}>{c.f}</div>
          <div style={{fontSize:15.5, color:G900, lineHeight:1.5, whiteSpace:'pre-line', textAlign:'center'}}>{c.b}</div>
          {flip&&<div style={{textAlign:'center', marginTop:10}}><ReadButton key={c.id+'b'} text={c.b}/></div>}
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
  {id:'race', icon:'🏁', title:'Kreislauf-Rennen', sub:'Tippe den Weg des Blutes so schnell du kannst'},
  {id:'color', icon:'🎨', title:'Herz ausmalen', sub:'Rot = sauerstoffreich, blau = sauerstoffarm'},
  {id:'blitz', icon:'⚡', title:'Wahr-oder-Falsch-Blitz', sub:'60 Sekunden, so viele wie möglich'},
  {id:'detective', icon:'🕵️', title:'Fehlerdetektiv', sub:'Finde die Fehler im Text'},
  {id:'memory', icon:'🃏', title:'Begriffe-Memory', sub:'Fachwort und Bedeutung finden'},
  {id:'breath', icon:'🫁', title:'Atem-Simulator', sub:'Sieh, was beim Einatmen passiert'},
  {id:'btable', icon:'📋', title:'Atmungs-Tabelle', sub:'Bauch- und Brustatmung — die Tabelle vom Arbeitsblatt'},
];

function GamesMenu({ p, go }){
  return <div>{GAMES.map(function(g){
    var st = (p.games||{})[g.id] || {};
    return <button key={g.id} onClick={function(){ go('game', g.id); }} style={tile()}>
      <span style={{fontSize:28}}>{g.icon}</span>
      <div style={{flex:1}}>
        <div style={{fontWeight:'bold', fontSize:14, color:G900}}>{g.title}</div>
        <div style={{fontSize:11.5, color:G500}}>{g.sub}</div>
        {st.best!=null&&<div style={{fontSize:11, color:GOLD, fontWeight:'bold'}}>🏅 Rekord: {g.id==='race' ? (st.best/1000).toFixed(1)+' s' : st.best}</div>}
      </div>
      <span style={{color:G400}}>›</span>
    </button>;
  })}</div>;
}

function RaceGame({ onResult, best }){
  var [chips, setChips] = useState(function(){ return shuffled(NAVI_RACE.map(function(t,i){ return {t:t, i:i}; })); });
  var [next, setNext] = useState(0);
  var [used, setUsed] = useState({});
  var [start, setStart] = useState(null);
  var [now, setNow] = useState(0);
  var [pen, setPen] = useState(0);
  var [bad, setBad] = useState(null);
  var [done, setDone] = useState(null);
  useEffect(function(){
    if(!start || done) return;
    var iv = setInterval(function(){ setNow(Date.now()); }, 100);
    return function(){ clearInterval(iv); };
  }, [start, done]);
  function tap(c){
    if(done || used[c.i]) return;
    var st = start; if(!st){ st = Date.now(); setStart(st); }
    if(c.t.trim() === NAVI_RACE[next].trim()){
      var u = Object.assign({}, used); u[c.i] = true; setUsed(u);
      if(next+1 >= NAVI_RACE.length){ var tm = Date.now()-st+pen; setDone(tm); onResult(tm); }
      setNext(next+1);
    } else { setPen(pen+2000); setBad(c.i); setTimeout(function(){ setBad(null); }, 400); }
  }
  var elapsed = done!=null ? done : start ? now-start+pen : 0;
  return <div>
    <div style={card({background:CL, border:'1px solid #fecdd3', fontSize:12.5, color:C2})}>Eri startet im <b>Körper</b>. Tippe die Stationen in der richtigen Reihenfolge — mit Klappen! Jeder Fehler kostet 2 Sekunden.</div>
    <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8}}>
      <div style={{fontSize:26, fontWeight:900, color:C1, fontVariantNumeric:'tabular-nums'}}>⏱ {(elapsed/1000).toFixed(1)} s</div>
      {best!=null&&<div style={{fontSize:12, color:GOLD, fontWeight:'bold'}}>🏅 Rekord {(best/1000).toFixed(1)} s</div>}
    </div>
    <div style={{minHeight:30, fontSize:12, color:'#166534', marginBottom:8, lineHeight:1.6}}>{NAVI_RACE.slice(0,next).map(function(t){ return t.trim(); }).join(' → ')}{next>0&&next<NAVI_RACE.length?' → …':''}</div>
    {done==null&&<div style={{display:'flex', flexWrap:'wrap', gap:7}}>
      {chips.map(function(c){
        if(used[c.i]) return null;
        return <button key={c.i} onClick={function(){ tap(c); }} style={{padding:'11px 12px', borderRadius:12, fontSize:14, fontWeight:'bold', cursor:'pointer', touchAction:'manipulation',
          border:'2px solid '+(bad===c.i?RE:G200), background:bad===c.i?'#fee2e2':'white', color:G900}}>{c.t.trim()}</button>;
      })}
    </div>}
    {done!=null&&<div style={card({textAlign:'center'})}>
      <div style={{fontSize:40}}>🏁</div>
      <div style={{fontWeight:900, fontSize:20, color:C2}}>{(done/1000).toFixed(1)} Sekunden</div>
      {(best==null || done<best)&&<div style={{fontSize:14, color:GOLD, fontWeight:'bold'}}>Neuer Rekord! 🏅</div>}
      <button onClick={function(){ setChips(shuffled(chips)); setNext(0); setUsed({}); setStart(null); setPen(0); setDone(null); }} style={BtnStyle(C1,'white',{width:'100%', padding:'12px', fontSize:14, marginTop:10})}>Nochmal 🔁</button>
    </div>}
  </div>;
}

function ColorGame({ onResult }){
  var [colors, setColors] = useState({});
  var [brush, setBrush] = useState('red');
  var [res, setRes] = useState(null);
  function check(){
    var wrong = Object.keys(HEART_REGIONS).filter(function(k){ return colors[k]!==HEART_REGIONS[k]; });
    setRes(wrong); if(!wrong.length) onResult(true);
    tallyAnswer(!wrong.length, false, CREDIT.choice);
  }
  return <div>
    <div style={card({background:CL, border:'1px solid #fecdd3', fontSize:12.5, color:C2})}>Male das Herz an wie auf dem Sprinter-Blatt: <b style={{color:'#b91c1c'}}>rot</b> = sauerstoffreich, <b style={{color:'#1d4ed8'}}>blau</b> = sauerstoffarm. Farbe wählen, dann Teile antippen (auch die Adern!).</div>
    <div style={{display:'flex', gap:8, marginBottom:8}}>
      {[['red','🔴 rot','#fee2e2','#b91c1c'],['blue','🔵 blau','#dbeafe','#1d4ed8']].map(function(b){
        return <button key={b[0]} onClick={function(){ setBrush(b[0]); }} style={{flex:1, padding:'10px', borderRadius:12, fontSize:14, fontWeight:'bold', cursor:'pointer', border:'3px solid '+(brush===b[0]?b[3]:G200), background:b[2], color:b[3]}}>{b[1]}</button>;
      })}
    </div>
    <svg viewBox="70 0 280 330" style={{width:'100%', maxWidth:360, display:'block', margin:'0 auto', touchAction:'manipulation'}}>
      <HeartArt colors={colors} onRegion={function(id){ if(res&&!res.length) return; var n=Object.assign({},colors); n[id]=brush; setColors(n); setRes(null); }}/>
    </svg>
    {res&&res.length>0&&<div style={{background:'#fff7ed', borderRadius:10, padding:'8px 10px', fontSize:12.5, color:'#9a3412', margin:'8px 0'}}>
      Noch nicht richtig: {res.map(function(k){ return HEART_REGION_NAMES[k]; }).join(', ')}. Tipp: Rechts Rückkehrer blau, links Lieferanten rot!</div>}
    {res&&!res.length
      ? <div style={card({textAlign:'center', marginTop:8})}><div style={{fontSize:32}}>🎨✅</div><div style={{fontWeight:'bold', color:'#166534'}}>Perfekt ausgemalt!</div>
          <button onClick={function(){ setColors({}); setRes(null); }} style={BtnStyle(C1,'white',{width:'100%', padding:'11px', marginTop:8})}>Nochmal</button></div>
      : <button onClick={check} style={BtnStyle(C1,'white',{width:'100%', padding:'12px', fontSize:15, marginTop:8})}>Prüfen ✔</button>}
  </div>;
}

function blitzPool(){
  var out = [];
  NAVI_QUESTIONS.forEach(function(q){
    if(q.t==='tf') out.push({s:q.q, a:q.a, x:q.x});
    if(q.t==='mc' && /…$/.test(q.q)){
      var stem = q.q.replace(/\s*…$/, ' ');
      out.push({s:stem+q.o[q.a]+'.', a:true, x:q.x});
      var wrong = q.o.filter(function(_,i){ return i!==q.a; });
      out.push({s:stem+wrong[Math.floor(Math.random()*wrong.length)]+'.', a:false, x:q.x});
    }
  });
  return shuffled(out);
}
function BlitzGame({ onResult, best }){
  var [pool, setPool] = useState(null);
  var [i, setI] = useState(0);
  var [score, setScore] = useState(0);
  var [left, setLeft] = useState(60);
  var [wrongs, setWrongs] = useState([]);
  var [flash, setFlash] = useState(null);
  var doneRef = useRef(false);
  useEffect(function(){
    if(!pool || left<=0) return;
    var t = setTimeout(function(){ setLeft(left-1); }, 1000);
    return function(){ clearTimeout(t); };
  }, [pool, left]);
  useEffect(function(){ if(pool && (left<=0 || i>=pool.length) && !doneRef.current){ doneRef.current=true; onResult(score); } }, [left, i]);
  function start(){ doneRef.current=false; setPool(blitzPool()); setI(0); setScore(0); setLeft(60); setWrongs([]); }
  function answer(v){
    var it = pool[i]; var ok = v===it.a;
    tallyAnswer(ok, false, CREDIT.choice);
    if(ok) setScore(score+1); else setWrongs(wrongs.concat([it]));
    setFlash(ok); setTimeout(function(){ setFlash(null); }, 250);
    setI(i+1);
  }
  if(!pool) return <div style={card({textAlign:'center'})}>
    <div style={{fontSize:44}}>⚡</div>
    <div style={{fontSize:14, color:G600, margin:'6px 0 12px'}}>60 Sekunden. Stimmt die Aussage oder nicht? Jede richtige Antwort = 1 Punkt.</div>
    {best!=null&&<div style={{fontSize:12, color:GOLD, fontWeight:'bold', marginBottom:8}}>🏅 Rekord: {best}</div>}
    <button onClick={start} style={BtnStyle(C1,'white',{width:'100%', padding:'14px', fontSize:16})}>Los geht's!</button>
  </div>;
  var over = left<=0 || i>=pool.length;
  if(over) return <div style={card()}>
    <div style={{textAlign:'center'}}><div style={{fontSize:40}}>⚡</div><div style={{fontWeight:900, fontSize:20, color:C2}}>{score} richtig!</div>
      {(best==null||score>best)&&<div style={{fontSize:13, color:GOLD, fontWeight:'bold'}}>Neuer Rekord! 🏅</div>}</div>
    {wrongs.length>0&&<div style={{marginTop:10}}>
      <div style={{fontSize:12, fontWeight:'bold', color:G600, marginBottom:4}}>Das solltest du dir nochmal anschauen:</div>
      {wrongs.map(function(w, k){ return <div key={k} style={{fontSize:12, padding:'6px 8px', background:'#fff7ed', borderRadius:8, marginBottom:4}}>
        <div><b>{w.a?'✅ Stimmt':'❌ Stimmt nicht'}:</b> {w.s}</div><div style={{color:G500}}>{w.x}</div></div>; })}
    </div>}
    <button onClick={start} style={BtnStyle(C1,'white',{width:'100%', padding:'12px', fontSize:14, marginTop:10})}>Nochmal</button>
  </div>;
  var it = pool[i];
  return <div>
    <div style={{display:'flex', justifyContent:'space-between', marginBottom:8}}>
      <div style={{fontSize:22, fontWeight:900, color:left<=10?RE:C1}}>⏱ {left}</div>
      <div style={{fontSize:22, fontWeight:900, color:'#166534'}}>✅ {score}</div>
    </div>
    <div style={card({minHeight:110, display:'flex', alignItems:'center', justifyContent:'center', textAlign:'center', fontSize:17, fontWeight:'bold', lineHeight:1.4, color:G900,
      background:flash===true?'#dcfce7':flash===false?'#fee2e2':'white', transition:'background .15s'})}>{it.s}</div>
    <div style={{display:'flex', gap:10}}>
      <button onClick={function(){ answer(false); }} style={{flex:1, padding:'18px', borderRadius:14, border:'none', background:'#fee2e2', color:'#991b1b', fontSize:17, fontWeight:'bold', touchAction:'manipulation'}}>👎 Falsch</button>
      <button onClick={function(){ answer(true); }} style={{flex:1, padding:'18px', borderRadius:14, border:'none', background:'#dcfce7', color:'#166534', fontSize:17, fontWeight:'bold', touchAction:'manipulation'}}>👍 Stimmt</button>
    </div>
  </div>;
}

function DetectiveGame({ onResult }){
  var [ti, setTi] = useState(function(){ return Math.floor(Math.random()*NAVI_DETECTIVE.length); });
  var [marks, setMarks] = useState({});
  var [checked, setChecked] = useState(false);
  var tokens = useMemo(function(){ return parseDetective(NAVI_DETECTIVE[ti].text); }, [ti]);
  var nWrong = tokens.filter(function(t){ return t.wrong; }).length;
  function check(){
    var found = 0, falseA = 0;
    tokens.forEach(function(t, k){ if(marks[k]){ if(t.wrong) found++; else falseA++; } });
    tokens.forEach(function(t, k){ if(t.wrong) tallyAnswer(!!marks[k], false, CREDIT.choice); });
    setChecked({found:found, falseA:falseA});
    onResult(Math.max(0, found-falseA));
  }
  return <div>
    <div style={card({background:CL, border:'1px solid #fecdd3', fontSize:12.5, color:C2})}>🕵️ In diesem Text haben sich <b>{nWrong} Fehler</b> versteckt. Tippe auf die falschen Wörter, dann auf „Prüfen".</div>
    <div style={card()}>
      <div style={{fontWeight:'bold', fontSize:13, color:G600, marginBottom:8}}>{NAVI_DETECTIVE[ti].title}</div>
      <div style={{fontSize:16, lineHeight:2}}>
        {tokens.map(function(t, k){
          if(/^\s+$/.test(t.text)) return <span key={k}> </span>;
          var m = !!marks[k];
          var st = {padding:'2px 3px', borderRadius:5, cursor:checked?'default':'pointer'};
          if(!checked){ if(m) Object.assign(st, {background:'#fde68a', textDecoration:'underline wavy #d97706'}); }
          else if(t.wrong && m) Object.assign(st, {background:'#dcfce7'});
          else if(t.wrong) Object.assign(st, {background:'#ffedd5'});
          else if(m) Object.assign(st, {background:G100, textDecoration:'line-through'});
          return <span key={k} style={st} onClick={function(){ if(checked) return; var n=Object.assign({},marks); n[k]=!m; setMarks(n); }}>
            {t.text}{checked&&t.wrong&&<b style={{color:'#166534'}}> → {t.right}</b>}
          </span>;
        })}
      </div>
    </div>
    {!checked
      ? <button onClick={check} style={BtnStyle(C1,'white',{width:'100%', padding:'12px', fontSize:15})}>Prüfen ✔</button>
      : <div style={card({textAlign:'center'})}>
          <div style={{fontWeight:'bold', fontSize:15, color:C2}}>{checked.found} von {nWrong} Fehlern gefunden{checked.falseA?' · '+checked.falseA+'× falscher Alarm':''}</div>
          <div style={{fontSize:12, color:G500, margin:'4px 0 10px'}}>Grün = gefunden, orange = übersehen, durchgestrichen = war eigentlich richtig.</div>
          <button onClick={function(){ setTi((ti+1)%NAVI_DETECTIVE.length); setMarks({}); setChecked(false); }} style={BtnStyle(C1,'white',{width:'100%', padding:'11px'})}>Nächster Fall 🔎</button>
        </div>}
  </div>;
}

function MemoryGame({ onResult, best }){
  function deal(){
    var pairs = shuffled(NAVI_MEMORY).slice(0, 6);
    var cards = [];
    pairs.forEach(function(pr, k){ cards.push({k:k, t:pr[0], term:true}); cards.push({k:k, t:pr[1]}); });
    return shuffled(cards);
  }
  var [cards, setCards] = useState(deal);
  var [open, setOpen] = useState([]);
  var [found, setFound] = useState({});
  var [moves, setMoves] = useState(0);
  var doneRef = useRef(false);
  var nFound = Object.keys(found).length;
  useEffect(function(){ if(nFound===6 && !doneRef.current){ doneRef.current=true; onResult(moves); } }, [nFound]);
  function flip(idx){
    if(open.length>=2 || open.indexOf(idx)>=0 || found[cards[idx].k]) return;
    var o = open.concat([idx]); setOpen(o);
    if(o.length===2){
      setMoves(moves+1);
      var a = cards[o[0]], b = cards[o[1]];
      if(a.k===b.k){ tallyAnswer(true, false, CREDIT.choice); setTimeout(function(){ var f=Object.assign({},found); f[a.k]=true; setFound(f); setOpen([]); }, 450); }
      else setTimeout(function(){ setOpen([]); }, 1100);
    }
  }
  return <div>
    <div style={{display:'flex', justifyContent:'space-between', fontSize:13, color:G600, marginBottom:8}}>
      <span>Finde Fachwort + Bedeutung</span><span>Züge: <b>{moves}</b>{best!=null?' · Rekord '+best:''}</span>
    </div>
    <div style={{display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:7}}>
      {cards.map(function(c, idx){
        var up = open.indexOf(idx)>=0 || found[c.k];
        return <button key={idx} onClick={function(){ flip(idx); }} style={{minHeight:74, borderRadius:12, padding:6, fontSize:12.5, fontWeight:'bold', lineHeight:1.25, cursor:'pointer', touchAction:'manipulation',
          border:'2px solid '+(found[c.k]?'#86efac':up?'#fda4af':C1), background:found[c.k]?'#f0fdf4':up?'white':'linear-gradient(135deg,'+C1+','+C2+')', color:up?(c.term?C2:G700):'white'}}>
          {up ? c.t : '🫀'}</button>;
      })}
    </div>
    {nFound===6&&<div style={card({textAlign:'center', marginTop:10})}>
      <div style={{fontSize:32}}>🃏✅</div><div style={{fontWeight:'bold', color:'#166534'}}>Alle Paare in {moves} Zügen!</div>
      <button onClick={function(){ doneRef.current=false; setCards(deal()); setOpen([]); setFound({}); setMoves(0); }} style={BtnStyle(C1,'white',{width:'100%', padding:'11px', marginTop:8})}>Neue Karten</button>
    </div>}
  </div>;
}

function BreathSim(){
  var [phase, setPhase] = useState(0);
  var [holding, setHolding] = useState(false);
  var [dir, setDir] = useState(0);
  var raf = useRef(null), ph = useRef(0), hold = useRef(false);
  useEffect(function(){
    var last = performance.now();
    function step(t){
      var dt = Math.min(0.05, (t-last)/1000); last = t;
      var target = hold.current ? 1 : 0;
      var before = ph.current;
      var v = before + Math.sign(target-before)*dt*0.7;
      if((target-before)*(target-v) < 0) v = target;
      ph.current = v;
      if(Math.abs(v-before) > 1e-4){ setPhase(v); setDir(v>before?1:-1); } else setDir(0);
      raf.current = requestAnimationFrame(step);
    }
    raf.current = requestAnimationFrame(step);
    return function(){ cancelAnimationFrame(raf.current); };
  }, []);
  function down(e){ e.preventDefault(); hold.current = true; setHolding(true); }
  function up(){ hold.current = false; setHolding(false); }
  var cap = dir>0
    ? {t:'EINATMEN', c:'#0e7490', lines:['Zwerchfell zieht sich zusammen → senkt sich, wird flach','Zwischenrippenmuskeln ziehen sich zusammen → Rippen heben sich','Brustraum wird größer → Lunge dehnt sich','UNTERDRUCK → Luft strömt ein ⬇️']}
    : dir<0
    ? {t:'AUSATMEN', c:'#9a3412', lines:['Zwerchfell entspannt sich → wölbt sich nach oben','Zwischenrippenmuskeln entspannen → Rippen senken sich','Brustraum wird kleiner → Lunge wird kleiner','ÜBERDRUCK → Luft strömt aus ⬆️']}
    : {t:phase>0.5?'Luft anhalten …':'Bereit', c:G500, lines:['Halte den Knopf gedrückt, um einzuatmen.','Lass los, um auszuatmen.','Die Lunge hat keine Muskeln — sie macht nur mit!']};
  return <div>
    <svg viewBox="80 0 220 320" style={{width:'100%', maxWidth:300, display:'block', margin:'0 auto'}}><BreathArt phase={phase}/>
      {dir!==0&&<text x="190" y="12" textAnchor="middle" fontSize="13" fontWeight="bold" fill={cap.c}>{dir>0?'⬇ Luft ⬇':'⬆ Luft ⬆'}</text>}
    </svg>
    <div style={card({borderColor:cap.c, minHeight:96})}>
      <div style={{fontWeight:900, fontSize:15, color:cap.c, marginBottom:4}}>{cap.t}</div>
      {cap.lines.map(function(l, k){ return <div key={k} style={{fontSize:12.5, color:G700, lineHeight:1.5}}>• {l}</div>; })}
    </div>
    <button onPointerDown={down} onPointerUp={up} onPointerLeave={up} onPointerCancel={up} onContextMenu={function(e){ e.preventDefault(); }}
      style={{width:'100%', padding:'20px', borderRadius:16, border:'none', fontSize:17, fontWeight:'bold', color:'white', touchAction:'none', userSelect:'none', WebkitUserSelect:'none',
        background:holding?'linear-gradient(135deg,#0e7490,#155e75)':'linear-gradient(135deg,'+C1+','+C2+')'}}>
      {holding ? '😮‍💨 Einatmen … (loslassen = ausatmen)' : '👆 Gedrückt halten = Einatmen'}</button>
    <div style={{fontSize:11.5, color:G500, marginTop:8, lineHeight:1.5}}>Rot gestrichelt: die Zwischenrippenmuskeln (Brustatmung). Braun unten: das Zwerchfell (Bauchatmung). In Ruhe arbeitet vor allem das Zwerchfell, beim Sport heben die Zwischenrippenmuskeln zusätzlich die Rippen.</div>
  </div>;
}

function GameScreen({ id, p, update, award }){
  var st = (p.games||{})[id] || {};
  function result(val){
    var day = today();
    var lowerIsBetter = id==='race' || id==='memory';
    var rec = id==='color' || id==='detective' ? null : val;
    var newBest = rec!=null && (st.best==null || (lowerIsBetter ? rec<st.best : rec>st.best));
    var cnt = st.day===day ? (st.cnt||0) : 0;
    if(cnt < GAME_CAP_PER_DAY){
      var pts = id==='blitz' ? Math.min(15, val) : id==='btable' ? Math.round(val*10/14) : id==='detective' ? 5*val : 10;
      if(newBest && st.best!=null) pts += 5;
      award(pts);
    }
    update(function(pp){
      var g = Object.assign({}, pp.games);
      var cur = Object.assign({}, g[id]);
      cur.plays = (cur.plays||0)+1; cur.day = day; cur.cnt = (cur.day===day ? cnt : 0)+1;
      if(newBest) cur.best = rec;
      g[id] = cur;
      return Object.assign({}, pp, {games:g});
    });
  }
  if(id==='btable') return <BreathTableGame onResult={result} best={st.best}/>;
  if(id==='race') return <RaceGame onResult={result} best={st.best}/>;
  if(id==='color') return <ColorGame onResult={result}/>;
  if(id==='blitz') return <BlitzGame onResult={result} best={st.best}/>;
  if(id==='detective') return <DetectiveGame onResult={result}/>;
  if(id==='memory') return <MemoryGame onResult={result} best={st.best}/>;
  if(id==='breath') return <BreathSim/>;
  return null;
}

// ─── Atmungs-Tabelle (Arbeitsblatt Bauch- und Brustatmung) ───────────────────
function BreathTableGame({ onResult, best }){
  var T = NAVI_BREATH_TABLE;
  var [sel, setSel] = useState({});        // key → Index
  var [checked, setChecked] = useState(false);
  var [round, setRound] = useState(0);
  var order = useMemo(function(){
    var o = {mus:shuffled(T.muscles.opts.map(function(_,i){ return i; }))};
    T.rows.forEach(function(r){ o[r.key] = shuffled(r.opts.map(function(_,i){ return i; })); });
    return o;
  }, [round]);
  var cells = [];
  ['Brust','Bauch'].forEach(function(a){
    cells.push({k:a+'-m', a:a, opts:T.muscles.opts, ord:order.mus, right:T.muscles[a]});
    ['ein','aus'].forEach(function(ph){ T.rows.forEach(function(r){ cells.push({k:a+'-'+ph+'-'+r.key, a:a, ph:ph, row:r, opts:r.opts, ord:order[r.key], right:T.answer[a][ph][r.key]}); }); });
  });
  var allSet = cells.every(function(c){ return sel[c.k]!=null; });
  var good = cells.filter(function(c){ return sel[c.k]===c.right; }).length;
  function check(){
    setChecked(true);
    cells.forEach(function(c){ tallyAnswer(sel[c.k]===c.right, false, CREDIT.choice); });
    onResult(good);
  }
  function choice(c){
    return <div key={c.k} style={{display:'flex', flexDirection:'column', gap:4, marginTop:4}}>
      {c.ord.map(function(i){
        var on = sel[c.k]===i, isRight = i===c.right;
        var bg = !checked ? (on ? '#ffe4e6' : 'white') : isRight ? '#dcfce7' : on ? '#fee2e2' : 'white';
        var bd = !checked ? (on ? C1 : G200) : isRight ? '#16a34a' : on ? '#dc2626' : G200;
        return <button key={i} disabled={checked} onClick={function(){ var n=Object.assign({},sel); n[c.k]=i; setSel(n); }}
          style={{textAlign:'left', fontSize:12, padding:'6px 8px', borderRadius:8, border:'1.5px solid '+bd, background:bg, color:G900, cursor:checked?'default':'pointer', touchAction:'manipulation', opacity:checked&&!on&&!isRight?0.5:1}}>
          {checked&&isRight?'✓ ':checked&&on?'✗ ':''}{c.opts[i]}</button>;
      })}
    </div>;
  }
  return <div>
    <div style={{fontSize:12.5, color:G600, marginBottom:8, lineHeight:1.45}}>Vervollständige die Tabelle wie auf dem Arbeitsblatt: Welche Muskeln arbeiten, was passiert beim Ein- und Ausatmen mit Muskeln, Lunge und Luft?{best!=null&&<span> · Rekord: {best}/{cells.length}</span>}</div>
    {['Brust','Bauch'].map(function(a){
      return <div key={a} style={card({padding:12})}>
        <div style={{fontWeight:900, fontSize:16, color:C2}}>{a==='Brust'?'🫁 Brustatmung':'🫃 Bauchatmung'}</div>
        <div style={{fontSize:12, fontWeight:'bold', color:G700, marginTop:8}}>Beteiligte Muskeln</div>
        {choice(cells.filter(function(c){ return c.k===a+'-m'; })[0])}
        {['ein','aus'].map(function(ph){
          return <div key={ph} style={{marginTop:10, padding:'8px 10px', borderRadius:10, background:ph==='ein'?'#eff6ff':'#fff7ed'}}>
            <div style={{fontWeight:'bold', fontSize:13.5, color:ph==='ein'?'#1d4ed8':'#c2410c'}}>{ph==='ein'?'⬇️ Einatmen':'⬆️ Ausatmen'}</div>
            {T.rows.map(function(r){
              return <div key={r.key} style={{marginTop:6}}>
                <div style={{fontSize:11.5, fontWeight:'bold', color:G600}}>{r.label}</div>
                {choice(cells.filter(function(c){ return c.k===a+'-'+ph+'-'+r.key; })[0])}
              </div>;
            })}
          </div>;
        })}
      </div>;
    })}
    {!checked
      ? <button disabled={!allSet} onClick={check} style={BtnStyle(allSet?C1:G200, allSet?'white':G500, {width:'100%', padding:'13px', fontSize:15})}>{allSet ? 'Prüfen ✔' : 'Noch '+cells.filter(function(c){ return sel[c.k]==null; }).length+' Felder offen'}</button>
      : <div style={card({textAlign:'center'})}>
          <div style={{fontSize:34}}>{good===cells.length?'🏆':good>=cells.length*0.7?'👍':'💪'}</div>
          <div style={{fontWeight:900, fontSize:17, color:C2}}>{good} von {cells.length} richtig</div>
          <div style={{fontSize:12, color:G600, margin:'4px 0 10px'}}>Merke: Einatmen = Raum größer = Unterdruck → Luft rein. Ausatmen = Raum kleiner = Überdruck → Luft raus.</div>
          <button onClick={function(){ setSel({}); setChecked(false); setRound(round+1); window.scrollTo(0,0); }} style={BtnStyle(C1,'white',{width:'100%', padding:'12px'})}>Nochmal</button>
        </div>}
  </div>;
}

// ─── Merk-Tricks ─────────────────────────────────────────────────────────────
function TipsScreen(){
  return <div>{NAVI_TIPS.map(function(t, i){
    return <div key={i} style={card({borderLeft:'5px solid '+C1})}>
      <div style={{display:'flex', gap:8, alignItems:'center', marginBottom:5}}>
        <div style={{flex:1, fontWeight:'bold', fontSize:14.5, color:C2}}>{t.icon} {t.title}</div>
        <ReadButton text={t.title+'. '+t.text}/>
      </div>
      <div style={{fontSize:13.5, color:G700, lineHeight:1.55, whiteSpace:'pre-line'}}>{t.text}</div>
    </div>;
  })}</div>;
}

// ─── Fachbegriffe-Lexikon ────────────────────────────────────────────────────
function LexikonScreen(){
  var [q, setQ] = useState('');
  var [topic, setTopic] = useState('all');
  var nq = naviNorm(q);
  var list = NAVI_GLOSSARY.filter(function(g){
    if(topic!=='all' && g.k!==topic) return false;
    return !nq || naviNorm(g.t+' '+g.was+' '+g.macht).indexOf(nq)>=0;
  });
  if(nq) list = list.slice().sort(function(a,b){ return (naviNorm(a.t).indexOf(nq)>=0?0:1) - (naviNorm(b.t).indexOf(nq)>=0?0:1); });
  var chip = function(on){ return {padding:'6px 10px', borderRadius:999, border:'1px solid '+(on?C1:G200), background:on?C1:'white', color:on?'white':G600, fontSize:12, cursor:'pointer', whiteSpace:'nowrap'}; };
  return <div>
    <input data-lex-search value={q} onChange={function(e){ setQ(e.target.value); }} placeholder="🔍 Begriff suchen, z. B. Zwerchfell"
      style={{width:'100%', boxSizing:'border-box', padding:'11px 12px', borderRadius:12, border:'1px solid '+G200, fontSize:15, marginBottom:8}}/>
    <div style={{display:'flex', gap:6, overflowX:'auto', paddingBottom:6, marginBottom:6}}>
      <button onClick={function(){ setTopic('all'); }} style={chip(topic==='all')}>Alle</button>
      {Object.keys(NAVI_TOPICS).filter(function(k){ return NAVI_GLOSSARY.some(function(g){ return g.k===k; }); }).map(function(k){
        return <button key={k} data-lex-topic={k} onClick={function(){ setTopic(k); }} style={chip(topic===k)}>{NAVI_TOPICS[k].icon} {NAVI_TOPICS[k].label}</button>;
      })}
    </div>
    <div style={{fontSize:12, color:G500, marginBottom:8}}>{list.length} {list.length===1?'Begriff':'Begriffe'}</div>
    {list.length===0 && <div style={card({textAlign:'center', color:G500})}>Nichts gefunden. Versuch ein anderes Wort.</div>}
    {list.map(function(g){
      return <div key={g.t} data-lex-term={g.t} style={card({borderLeft:'5px solid '+C1})}>
        <div style={{display:'flex', gap:8, alignItems:'center', marginBottom:6}}>
          <div style={{flex:1, fontWeight:'bold', fontSize:15, color:C2}}>{g.t}</div>
          <span style={{fontSize:11, color:G400}}>{NAVI_TOPICS[g.k].icon}</span>
          <ReadButton text={g.t+'. Was ist das? '+g.was+' Was macht es? '+g.macht}/>
        </div>
        <div style={{fontSize:13.5, color:G700, lineHeight:1.5, marginBottom:5}}><b style={{color:'#0e7490'}}>Was ist das?</b> {g.was}</div>
        <div style={{fontSize:13.5, color:G700, lineHeight:1.5}}><b style={{color:'#15803d'}}>Was macht es?</b> {g.macht}</div>
      </div>;
    })}
  </div>;
}

// ─── Probe-Klassenarbeit ─────────────────────────────────────────────────────
function buildTest(){
  var orderQ = ['w1','k1','a10'][Math.floor(Math.random()*3)];
  return [
    {kind:'label', fig:'herz', title:'Beschrifte das Herz (ohne Wortkasten).'},
    {kind:'label', fig:['atemwege','kreislauf','gasaustausch'][Math.floor(Math.random()*3)], title:'Beschrifte die Abbildung.'},
    {kind:'order', q:orderQ, title:'Bringe in die richtige Reihenfolge.'},
    {kind:'match', items:shuffled(NAVI_MATCH).slice(0,4), title:'Ordne die Begriffe den Beschreibungen zu.'},
    {kind:'table', title:'Vervollständige die Tabelle.'},
    {kind:'cloze', title:'Zellatmung: Ergänze die Wortgleichung.'},
    {kind:'breath', items:shuffled(NAVI_BREATH_SORT).slice(0,6), title:'Brustatmung oder Bauchatmung?'},
    {kind:'blood', title:'Ordne den Bestandteilen des Blutes ihre Aufgabe zu.'},
    {kind:'explain', items:shuffled(NAVI_EXPLAIN).slice(0,2), title:'Erkläre in ganzen Sätzen.'},
  ];
}

// Probe-Arbeit 2: fast alles selbst schreiben, viele Verständnisfragen, drei Bilder.
function buildTest2(){
  var figs = shuffled(['atemwege','atmung','gasaustausch','kreislauf']).slice(0,2);
  var why = shuffled(NAVI_WHY);
  var fix = shuffled(NAVI_FIX.filter(function(f){ return !f.ok; })).slice(0,4).concat(shuffled(NAVI_FIX.filter(function(f){ return f.ok; })).slice(0,2));
  return [
    {kind:'label', fig:'herz_profi', title:'Beschrifte das Herz — alle Teile selbst eintragen.'},
    {kind:'label', fig:figs[0], title:'Beschrifte die Abbildung (ohne Wortkasten).'},
    {kind:'label', fig:figs[1], title:'Beschrifte die Abbildung (ohne Wortkasten).'},
    {kind:'terms', items:shuffled(NAVI_TERMS2).slice(0,8), title:'Schreibe den passenden Fachbegriff auf.'},
    {kind:'cloze2', items:shuffled(NAVI_CLOZE2).slice(0,2), title:'Ergänze die Lückentexte selbst.'},
    {kind:'fix', items:shuffled(fix), title:'Richtig oder falsch? Verbessere die falschen Aussagen.'},
    {kind:'explain', items:why.slice(0,3), title:'Warum ist das so? Erkläre in ganzen Sätzen.'},
    {kind:'explain', items:shuffled(NAVI_EXPLAIN).slice(0,1).concat(why.slice(3,4)), title:'Beschreibe und erkläre.'},
  ];
}

function TypeBox({ value, onChange, state, disabled, width, placeholder }){
  return <input value={value||''} disabled={disabled} placeholder={placeholder||undefined} autoCapitalize="none" autoCorrect="off" spellCheck={false}
    onChange={function(e){ onChange(e.target.value); }}
    style={{width:width||'100%', boxSizing:'border-box', padding:'7px 8px', borderRadius:8, fontSize:15, border:'2px solid '+(state==null?G200:state?GR:RE), background:state==null?'white':state?'#f0fdf4':'#fef2f2'}}/>;
}

function TestTerms({ sec, onScore }){
  var [val, setVal] = useState({});
  var [res, setRes] = useState(null);
  function check(){
    var r = sec.items.map(function(it, k){ return !!naviCheck(val[k]||'', it.a); });
    setRes(r); onScore(r.filter(Boolean).length, r.length);
  }
  return <div>
    {sec.items.map(function(it, k){
      var ok = res ? res[k] : null;
      return <div key={k} style={{marginBottom:10}}>
        <div style={{fontSize:13.5, marginBottom:4}}>{k+1}. {it.d}</div>
        <TypeBox value={val[k]} disabled={!!res} state={ok} placeholder="Fachbegriff …" onChange={function(v){ var n=Object.assign({},val); n[k]=v; setVal(n); }}/>
        {res&&!ok&&<div style={{fontSize:12, color:'#166534'}}>Richtig: {it.a[0]}</div>}
      </div>;
    })}
    {!res&&<button onClick={check} style={BtnStyle(C1,'white',{width:'100%', padding:'11px'})}>Abgeben ✔</button>}
  </div>;
}

function TestCloze2({ sec, onScore }){
  var texts = useMemo(function(){ return sec.items.map(function(t){ return parseCloze2(t.text); }); }, []);
  var [val, setVal] = useState({});
  var [res, setRes] = useState(null);
  function check(){
    var r = {}, n = 0, m = 0;
    texts.forEach(function(parts, ti){ parts.forEach(function(pt, pi){ if(typeof pt==='string') return; var key=ti+'-'+pi; r[key] = !!naviCheck(val[key]||'', pt.a); m++; if(r[key]) n++; }); });
    setRes(r); onScore(n, m);
  }
  return <div>
    {texts.map(function(parts, ti){
      return <div key={ti} style={{marginBottom:14, padding:10, borderRadius:10, background:G100}}>
        <div style={{fontWeight:'bold', fontSize:14, color:C2, marginBottom:6}}>{sec.items[ti].title}</div>
        <div style={{fontSize:14.5, lineHeight:2.1, color:G900}}>{parts.map(function(pt, pi){
          if(typeof pt==='string') return <span key={pi}>{pt}</span>;
          var key = ti+'-'+pi, ok = res ? res[key] : null;
          var w = Math.max(90, Math.min(210, pt.a[0].length*10+20));
          return <span key={pi} style={{display:'inline-block', verticalAlign:'middle', margin:'0 2px'}}>
            <TypeBox value={val[key]} disabled={!!res} state={ok} width={w} onChange={function(v){ var n=Object.assign({},val); n[key]=v; setVal(n); }}/>
            {res&&!ok&&<span style={{fontSize:12, color:'#166534', fontWeight:'bold'}}> {pt.a[0]}</span>}
          </span>;
        })}</div>
      </div>;
    })}
    {!res&&<button onClick={check} style={BtnStyle(C1,'white',{width:'100%', padding:'11px'})}>Abgeben ✔</button>}
  </div>;
}

function TestFix({ sec, onScore }){
  var [tf, setTf] = useState({});
  var [txt, setTxt] = useState({});
  var [res, setRes] = useState(null);
  var all = sec.items.every(function(_, k){ return tf[k]!=null; });
  function check(){
    var n = 0, m = 0, r = sec.items.map(function(it, k){
      m += it.ok ? 1 : 2;
      var tfOk = tf[k]===it.ok, fixOk = false;
      if(tfOk) n++;
      if(!it.ok && tfOk){ fixOk = naviKeywords(txt[k]||'', it.fix).count>0; if(fixOk) n++; }
      return {tf:tfOk, fix:fixOk};
    });
    setRes(r); onScore(n, m);
  }
  return <div>
    <div style={{fontSize:12, color:G500, marginBottom:8}}>Falsche Aussagen bringen 2 Punkte: einen fürs Erkennen, einen für die Verbesserung.</div>
    {sec.items.map(function(it, k){
      var r = res && res[k];
      return <div key={k} data-fix={k} style={{marginBottom:10, padding:9, borderRadius:10, background:!r?G100:(r.tf&&(it.ok||r.fix))?'#f0fdf4':'#fef2f2'}}>
        <div style={{fontSize:14, marginBottom:6}}>„{it.s}"</div>
        <div style={{display:'flex', gap:6}}>{[[true,'✔ richtig'],[false,'✘ falsch']].map(function(o){
          var on = tf[k]===o[0];
          return <button key={String(o[0])} disabled={!!res} onClick={function(){ var n=Object.assign({},tf); n[k]=o[0]; setTf(n); }} style={{flex:1, padding:'8px', borderRadius:8, fontSize:13, fontWeight:'bold',
            border:'2px solid '+(on?C1:G200), background:on?CL:'white'}}>{o[1]}</button>; })}</div>
        {tf[k]===false&&<div style={{marginTop:6}}>
          <TypeBox value={txt[k]} disabled={!!res} placeholder="So ist es richtig: …" state={r&&!it.ok&&r.tf ? r.fix : null} onChange={function(v){ var n=Object.assign({},txt); n[k]=v; setTxt(n); }}/>
        </div>}
        {res&&<div style={{fontSize:12, color:G700, marginTop:5}}><b>{it.ok?'Stimmt.':'Falsch.'}</b> {it.model}</div>}
      </div>;
    })}
    {!res&&<button disabled={!all} onClick={check} style={BtnStyle(C1,'white',{width:'100%', padding:'11px', opacity:all?1:0.5})}>Abgeben ✔</button>}
  </div>;
}

function Sel({ value, opts, onChange, disabled, state }){
  return <select value={value==null?'':value} disabled={disabled} onChange={function(e){ onChange(e.target.value===''?null:+e.target.value); }}
    style={{width:'100%', padding:'9px 8px', borderRadius:8, fontSize:14, border:'2px solid '+(state==null?G200:state?GR:RE), background:state==null?'white':state?'#f0fdf4':'#fef2f2', color:G900}}>
    <option value="">— wählen —</option>
    {opts.map(function(o, i){ return <option key={i} value={i}>{o}</option>; })}
  </select>;
}

function TestOrder({ sec, onScore }){
  var q = questionById(sec.q);
  var [order] = useState(function(){ return shuffled(q.a.map(function(_,i){ return i; })); });
  var [picked, setPicked] = useState([]);
  var [done, setDone] = useState(false);
  function pick(i){
    if(done) return; var n = picked.concat([i]); setPicked(n);
    if(n.length===q.a.length){
      setDone(true);
      var right = n.filter(function(x,k){ return x===k; }).length;
      onScore(Math.round(right/q.a.length*4), 4);
    }
  }
  return <div>
    <div style={{fontSize:14, fontWeight:'bold', marginBottom:8}}>{q.q}</div>
    <div style={{minHeight:40, padding:8, borderRadius:10, background:G100, marginBottom:8, display:'flex', flexWrap:'wrap', gap:5}}>
      {picked.map(function(i, k){ var bad = done && i!==k;
        return <span key={k} onClick={function(){ if(!done) setPicked(picked.slice(0,k)); }} style={{padding:'5px 9px', borderRadius:14, fontSize:12.5, fontWeight:'bold', background:done?(bad?'#fee2e2':'#dcfce7'):'white', border:'1px solid '+G200}}>{k+1}. {q.a[i]}</span>; })}
    </div>
    {!done&&<div style={{display:'flex', flexWrap:'wrap', gap:6}}>{order.filter(function(i){ return picked.indexOf(i)<0; }).map(function(i){
      return <button key={i} onClick={function(){ pick(i); }} style={{padding:'9px 12px', borderRadius:16, border:'2px solid '+G200, background:'white', fontSize:13.5, fontWeight:'bold'}}>{q.a[i]}</button>; })}</div>}
    {done&&<div style={{fontSize:12, color:G600}}>Richtig: {q.a.join(' → ')}</div>}
  </div>;
}

function TestMatch({ sec, onScore }){
  var terms = useMemo(function(){ return shuffled(sec.items.map(function(it){ return it.term; })); }, []);
  var [val, setVal] = useState({});
  var [done, setDone] = useState(false);
  function check(){
    setDone(true);
    onScore(sec.items.filter(function(it, k){ return terms[val[k]]===it.term; }).length, sec.items.length);
  }
  return <div>
    {sec.items.map(function(it, k){
      var ok = done ? terms[val[k]]===it.term : null;
      return <div key={k} style={{marginBottom:10}}>
        <div style={{fontSize:13.5, marginBottom:4}}>{it.def}</div>
        <Sel value={val[k]} opts={terms} disabled={done} state={ok} onChange={function(v){ var n=Object.assign({},val); n[k]=v; setVal(n); }}/>
        {done&&!ok&&<div style={{fontSize:12, color:'#166534'}}>Richtig: {it.term}</div>}
      </div>;
    })}
    {!done&&<button onClick={check} style={BtnStyle(C1,'white',{width:'100%', padding:'11px'})}>Abgeben ✔</button>}
  </div>;
}

function TestTable({ onScore }){
  var [val, setVal] = useState({});
  var [done, setDone] = useState(false);
  function check(){
    var n = 0;
    NAVI_TABLE.rows.forEach(function(r){ NAVI_TABLE.cols.forEach(function(c){ if(val[r+c.key]===NAVI_TABLE.answer[r][c.key]) n++; }); });
    setDone(true); onScore(n, 6);
  }
  return <div>
    {NAVI_TABLE.rows.map(function(r){
      return <div key={r} style={{marginBottom:12, padding:10, borderRadius:10, background:G100}}>
        <div style={{fontWeight:'bold', fontSize:14, color:C2, marginBottom:6}}>{r}</div>
        {NAVI_TABLE.cols.map(function(c){
          var ok = done ? val[r+c.key]===NAVI_TABLE.answer[r][c.key] : null;
          return <div key={c.key} style={{marginBottom:6}}>
            <div style={{fontSize:11.5, color:G500, marginBottom:2}}>{c.label}</div>
            <Sel value={val[r+c.key]} opts={c.opts} disabled={done} state={ok} onChange={function(v){ var n=Object.assign({},val); n[r+c.key]=v; setVal(n); }}/>
            {done&&!ok&&<div style={{fontSize:12, color:'#166534'}}>Richtig: {c.opts[NAVI_TABLE.answer[r][c.key]]}</div>}
          </div>;
        })}
      </div>;
    })}
    {!done&&<button onClick={check} style={BtnStyle(C1,'white',{width:'100%', padding:'11px'})}>Abgeben ✔</button>}
  </div>;
}

function TestCloze({ onScore }){
  var [val, setVal] = useState({});
  var [res, setRes] = useState(null);
  function check(){
    var r = NAVI_CLOZE.gaps.map(function(g, k){ return !!naviCheck(val[k]||'', g.a); });
    r.push(!!naviCheck(val.w||'', NAVI_CLOZE.where.a));
    setRes(r); onScore(r.filter(Boolean).length, r.length);
  }
  function inp(k, ph){
    var ok = res ? res[k==='w'?NAVI_CLOZE.gaps.length:k] : null;
    return <input value={val[k]||''} disabled={!!res} placeholder={ph} autoCapitalize="none" autoCorrect="off" spellCheck={false}
      onChange={function(e){ var n=Object.assign({},val); n[k]=e.target.value; setVal(n); }}
      style={{width:k==='w'?'100%':140, boxSizing:'border-box', padding:'8px', borderRadius:8, fontSize:15, border:'2px solid '+(ok==null?G200:ok?GR:RE), background:ok==null?'white':ok?'#f0fdf4':'#fef2f2'}}/>;
  }
  return <div>
    <div style={{display:'flex', flexWrap:'wrap', alignItems:'center', gap:6, fontSize:16, fontWeight:'bold', marginBottom:12}}>
      {inp(0,'Zucker …')}<span>+</span>{inp(1,'Gas …')}<span>→</span>{inp(2,'Gas …')}<span>+</span>{inp(3,'')}<span>+</span>{inp(4,'')}
    </div>
    <div style={{fontSize:14, marginBottom:4}}>{NAVI_CLOZE.where.q}</div>
    {inp('w','')}
    {res&&<div style={{fontSize:12, color:'#166534', marginTop:8}}>Lösung: Glukose + Sauerstoff → Kohlenstoffdioxid + Wasser + Energie (ATP + Wärme) · in den Mitochondrien</div>}
    {!res&&<button onClick={check} style={BtnStyle(C1,'white',{width:'100%', padding:'11px', marginTop:10})}>Abgeben ✔</button>}
  </div>;
}

function TestBreath({ sec, onScore }){
  var [val, setVal] = useState({});
  var [done, setDone] = useState(false);
  var all = sec.items.every(function(_, k){ return val[k]; });
  return <div>
    {sec.items.map(function(it, k){
      var ok = done ? val[k]===it.a : null;
      return <div key={k} style={{marginBottom:9, padding:8, borderRadius:10, background:ok==null?G100:ok?'#f0fdf4':'#fef2f2'}}>
        <div style={{fontSize:13.5, marginBottom:6}}>{it.s}{done&&!ok&&<b style={{color:'#166534'}}> → {it.a}atmung</b>}</div>
        <div style={{display:'flex', gap:6}}>{['Brust','Bauch'].map(function(v){
          return <button key={v} disabled={done} onClick={function(){ var n=Object.assign({},val); n[k]=v; setVal(n); }} style={{flex:1, padding:'8px', borderRadius:8, fontSize:13, fontWeight:'bold',
            border:'2px solid '+(val[k]===v?C1:G200), background:val[k]===v?CL:'white'}}>{v}atmung</button>; })}</div>
      </div>;
    })}
    {!done&&<button disabled={!all} onClick={function(){ setDone(true); onScore(sec.items.filter(function(it,k){ return val[k]===it.a; }).length, sec.items.length); }}
      style={BtnStyle(C1,'white',{width:'100%', padding:'11px', opacity:all?1:0.5})}>Abgeben ✔</button>}
  </div>;
}

function TestBlood({ onScore }){
  var tasks = useMemo(function(){ return shuffled(NAVI_BLOOD.map(function(b){ return b.task; })); }, []);
  var [val, setVal] = useState({});
  var [done, setDone] = useState(false);
  return <div>
    {NAVI_BLOOD.map(function(b, k){
      var ok = done ? tasks[val[k]]===b.task : null;
      return <div key={k} style={{marginBottom:10}}>
        <div style={{fontSize:14, fontWeight:'bold', marginBottom:4}}>{b.term} <span style={{fontWeight:'normal', color:G500, fontSize:12}}>({b.share})</span></div>
        <Sel value={val[k]} opts={tasks} disabled={done} state={ok} onChange={function(v){ var n=Object.assign({},val); n[k]=v; setVal(n); }}/>
        {done&&!ok&&<div style={{fontSize:12, color:'#166534'}}>Richtig: {b.task}</div>}
      </div>;
    })}
    {!done&&<button onClick={function(){ setDone(true); onScore(NAVI_BLOOD.filter(function(b,k){ return tasks[val[k]]===b.task; }).length, NAVI_BLOOD.length); }} style={BtnStyle(C1,'white',{width:'100%', padding:'11px'})}>Abgeben ✔</button>}
  </div>;
}

function TestExplain({ sec, onScore }){
  var [val, setVal] = useState({});
  var [res, setRes] = useState(null);
  function check(){
    var r = sec.items.map(function(it, k){ return naviKeywords(val[k]||'', it.groups); });
    setRes(r);
    onScore(r.reduce(function(s,x){ return s+x.count; }, 0), sec.items.reduce(function(s,it){ return s+it.groups.length; }, 0));
  }
  return <div>
    {sec.items.map(function(it, k){
      return <div key={k} style={{marginBottom:14}}>
        <div style={{fontSize:14, fontWeight:'bold', marginBottom:6}}>{k+1}. {it.q} <span style={{color:G400, fontWeight:'normal', fontSize:12}}>({it.groups.length} P.)</span></div>
        <textarea value={val[k]||''} disabled={!!res} rows={4} onChange={function(e){ var n=Object.assign({},val); n[k]=e.target.value; setVal(n); }}
          placeholder="Schreib deine Antwort in ganzen Sätzen …" style={{width:'100%', boxSizing:'border-box', padding:10, borderRadius:10, border:'2px solid '+G200, fontSize:15, fontFamily:'inherit'}}/>
        {res&&<div style={{background:'#f0fdf4', borderRadius:10, padding:'8px 10px', marginTop:6}}>
          <div style={{fontSize:12.5, fontWeight:'bold', color:'#166534'}}>{res[k].count} von {it.groups.length} Punkten</div>
          <div style={{fontSize:12.5, color:G700, marginTop:4}}><b>Musterlösung:</b> {it.model}</div>
        </div>}
      </div>;
    })}
    {!res&&<button onClick={check} style={BtnStyle(C1,'white',{width:'100%', padding:'11px'})}>Abgeben ✔</button>}
    {res&&<div style={{fontSize:11, color:G400}}>Die Punkte vergibt der Computer nach Fachbegriffen — vergleiche selbst mit der Musterlösung.</div>}
  </div>;
}

function TestScreen({ p, update, award, go }){
  var prog = naviProgress(p);
  var [phase, setPhase] = useState('intro');
  var [secs, setSecs] = useState(null);
  var [si, setSi] = useState(0);
  var [scores, setScores] = useState([]);
  var [cur, setCur] = useState(null);
  var [ver, setVer] = useState(1);
  var topRef = useRef(null);
  var claimedRef = useRef(false);

  useEffect(function(){
    if(prog.reached && !(p.bonus&&p.bonus.unlock) && !claimedRef.current){
      claimedRef.current = true;
      award(100);
      update(function(pp){ return Object.assign({}, pp, {bonus:Object.assign({}, pp.bonus, {unlock:Date.now()}), test:Object.assign({}, pp.test, {unlocked:true})}); });
    }
  }, [prog.reached]);
  useEffect(function(){ if(topRef.current) topRef.current.scrollIntoView({block:'start'}); }, [si, phase]);

  if(!prog.unlocked){
    var missing = [];
    if(prog.story<100) missing.push('📖 Eris Reise zu Ende spielen ('+prog.story+' %)');
    if(prog.figures<80) missing.push('🖍️ Bilder beschriften, bis du sie selbst tippst ('+prog.figures+' %)');
    if(prog.knowledge<60) missing.push('🧠 Wissens-Check: jede Frage zweimal richtig ('+prog.knowledge+' %)');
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
  if(phase==='intro'){
    return <div ref={topRef}>
      <div style={card({textAlign:'center', background:'linear-gradient(135deg,#fde68a,#fbbf24)', border:'none'})}>
        <div style={{fontSize:56}}>🏆</div>
        <div style={{fontWeight:900, fontSize:19, color:'#78350f'}}>Probe-Klassenarbeit</div>
        <div style={{fontSize:13, color:'#78350f', margin:'6px 0'}}>Zwei Arbeiten zur Wahl. Am Ende gibt es jeweils eine Note. Jedes Mal kommen andere Aufgaben dran.</div>
      </div>
      {[
        {v:1, icon:'📝', name:'Arbeit 1 — gemischt', txt:'9 Aufgaben: 2 Bilder beschriften, zuordnen, Tabelle, Lückentext, Erklärungen. Ca. 20–30 Minuten.', build:buildTest},
        {v:2, icon:'✍️', name:'Arbeit 2 — selbst schreiben & verstehen', txt:'8 Aufgaben: 3 Bilder beschriften, Fachbegriffe und Lückentexte selbst eintippen, Fehler verbessern, 5 Warum-Fragen. Ca. 30–40 Minuten.', build:buildTest2},
      ].map(function(t){
        var mine = attempts.filter(function(a){ return (a.v||1)===t.v; });
        return <div key={t.v} style={card({borderLeft:'5px solid '+(t.v===2?'#7c3aed':C1)})}>
          <div style={{fontWeight:'bold', fontSize:15, color:C2}}>{t.icon} {t.name}</div>
          <div style={{fontSize:12.5, color:G600, margin:'4px 0 8px'}}>{t.txt}</div>
          {mine.length>0&&<div style={{marginBottom:8}}>{mine.slice(-3).reverse().map(function(a, i){ return <div key={i} style={{display:'flex', justifyContent:'space-between', fontSize:12.5, padding:'2px 0', color:G700}}>
            <span>{a.date.split('-').reverse().join('.')}</span><span>{Math.round(a.pct*100)} %</span><b>Note {a.grade}</b></div>; })}</div>}
          <button data-test-start={t.v} onClick={function(){ setVer(t.v); setSecs(t.build()); setSi(0); setScores([]); setCur(null); setPhase('run'); }}
            style={BtnStyle(t.v===2?'#7c3aed':C1,'white',{width:'100%', padding:'13px', fontSize:15.5})}>{t.v===2?'Arbeit 2 starten ✍️':'Arbeit 1 starten 📝'}</button>
        </div>;
      })}
    </div>;
  }

  if(phase==='run'){
    var sec = secs[si];
    var onScore = function(s, m){ setCur({s:s, m:m}); };
    var body = null;
    if(sec.kind==='label') body = <LabelRound key={si} figId={sec.fig} mode="test" onFinish={function(r){ onScore(r.total-r.errors, r.total); }}/>;
    if(sec.kind==='order') body = <TestOrder key={si} sec={sec} onScore={onScore}/>;
    if(sec.kind==='match') body = <TestMatch key={si} sec={sec} onScore={onScore}/>;
    if(sec.kind==='table') body = <TestTable key={si} onScore={onScore}/>;
    if(sec.kind==='cloze') body = <TestCloze key={si} onScore={onScore}/>;
    if(sec.kind==='breath') body = <TestBreath key={si} sec={sec} onScore={onScore}/>;
    if(sec.kind==='blood') body = <TestBlood key={si} onScore={onScore}/>;
    if(sec.kind==='explain') body = <TestExplain key={si} sec={sec} onScore={onScore}/>;
    if(sec.kind==='terms') body = <TestTerms key={si} sec={sec} onScore={onScore}/>;
    if(sec.kind==='cloze2') body = <TestCloze2 key={si} sec={sec} onScore={onScore}/>;
    if(sec.kind==='fix') body = <TestFix key={si} sec={sec} onScore={onScore}/>;
    return <div ref={topRef}>
      <div style={{display:'flex', gap:3, marginBottom:8}}>{secs.map(function(_, k){ return <div key={k} style={{flex:1, height:5, borderRadius:3, background:k<si?GR:k===si?C1:G200}}/>; })}</div>
      <div style={{fontSize:11, color:G400}}>Aufgabe {si+1} von {secs.length}</div>
      <div style={{fontWeight:'bold', fontSize:15.5, color:C2, marginBottom:10}}>{sec.title}</div>
      {body}
      {cur&&<div style={card({marginTop:10, textAlign:'center'})}>
        <div style={{fontSize:14, fontWeight:'bold', color:cur.s===cur.m?'#166534':G700}}>{cur.s} von {cur.m} Punkten</div>
        <button onClick={function(){
          var ns = scores.concat([{kind:sec.kind, title:sec.title, s:cur.s, m:cur.m}]);
          setScores(ns); setCur(null);
          if(si+1<secs.length){ setSi(si+1); return; }
          var tot = ns.reduce(function(a,x){ return a+x.s; }, 0), max = ns.reduce(function(a,x){ return a+x.m; }, 0);
          var pct = max ? tot/max : 0, grade = naviGrade(pct);
          var first = !attempts.some(function(a){ return (a.v||1)===ver; });
          award((first?50:0) + Math.round(pct*30));
          update(function(pp){ var t = Object.assign({unlocked:true, attempts:[]}, pp.test); t.attempts = (t.attempts||[]).concat([{date:today(), pct:pct, grade:grade, ts:Date.now(), v:ver}]).slice(-20); return Object.assign({}, pp, {test:t}); });
          setPhase('result');
        }} style={BtnStyle(C1,'white',{width:'100%', padding:'12px', fontSize:15, marginTop:8})}>{si+1<secs.length?'Nächste Aufgabe ▶':'Arbeit abgeben 🏁'}</button>
      </div>}
    </div>;
  }

  var tot = scores.reduce(function(a,x){ return a+x.s; }, 0), max = scores.reduce(function(a,x){ return a+x.m; }, 0);
  var pct = max ? tot/max : 0, grade = naviGrade(pct);
  return <div ref={topRef}>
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
    <button onClick={function(){ go('home'); }} style={BtnStyle(G100,G600,{width:'100%', padding:'10px'})}>Zur NaWi-Startseite</button>
  </div>;
}

// ─── Rahmen ──────────────────────────────────────────────────────────────────
var TITLES = {home:'🫀 NaWi', story:'📖 Die Reise von Eri', station:'📖 Die Reise von Eri', labs:'🖍️ Beschriften-Labor', lab:'🖍️ Beschriften-Labor',
  quiz:'🧠 Wissens-Check', cards:'🗂️ Lernkarten', games:'🎮 Spiele', game:'🎮 Spiele', tips:'💡 Merk-Tricks', lexikon:'📚 Fachbegriffe', test:'🏆 Probe-Klassenarbeit', anims:'🎬 Abläufe in Bewegung', anim:'🎬 Abläufe in Bewegung'};
var BACK = {cards:'home', story:'home', station:'story', labs:'home', lab:'labs', quiz:'home', games:'home', game:'games', tips:'home', lexikon:'home', test:'home', anims:'home', anim:'anims'};

// Lernstand in Prozent für die Fächer-Auswahl unter „Klassenarbeiten“.
function notePct(pid, p){ try{ localStorage.setItem('ka_pct_navi_'+pid, String(naviProgress(p).pct)); }catch(e){} }

function NaviApp({ player, onUpdateScore, onExit, initialView }){
  var pid = player && player.id;
  var [p, setP] = useState(null);
  var [view, setView] = useState({v: TITLES[initialView] ? initialView : 'home'});
  var [toast, setToast] = useState(null);
  var pRef = useRef(null), saveT = useRef(null), dirty = useRef(false);

  useEffect(function(){
    var alive = true;
    naviLoad(pid).then(function(d){ if(alive){ pRef.current = d; setP(d); notePct(pid, d); } });
    function flush(){ if(dirty.current && pRef.current){ dirty.current=false; naviSave(pid, pRef.current, true); } }
    function onVis(){ if(document.visibilityState==='hidden') flush(); }
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', flush);
    return function(){ alive=false; clearTimeout(saveT.current); flush(); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pagehide', flush); };
  }, [pid]);

  function update(fn){
    var next = fn(pRef.current || emptyProgress());
    pRef.current = next; setP(next); dirty.current = true;
    notePct(pid, next);
    clearTimeout(saveT.current);
    saveT.current = setTimeout(function(){ if(dirty.current){ dirty.current=false; naviSave(pid, pRef.current, false); } }, 1500);
  }
  function award(pts){
    if(!pts || pts<0) return;
    onUpdateScore && onUpdateScore(pts);
    setToast('+'+pts); clearTimeout(award._t); award._t = setTimeout(function(){ setToast(null); }, 1200);
  }
  function go(v, arg){ stopReading(); setView({v:v, arg:arg}); window.scrollTo(0,0); }
  function back(){ stopReading(); if(view.v==='home') onExit(); else go(BACK[view.v]||'home', view.v==='lab'||view.v==='game'||view.v==='station' ? undefined : undefined); }

  var body = null;
  if(!p) body = <div style={{textAlign:'center', padding:40, color:G400}}>Lade …</div>;
  else if(view.v==='home') body = <NaviHome p={p} go={go}/>;
  else if(view.v==='story') body = <StoryMap p={p} go={go}/>;
  else if(view.v==='station'){ var st = NAVI_STATIONS.filter(function(s){ return s.n===view.arg; })[0]; body = st ? <StationPlayer key={st.n} station={st} p={p} update={update} award={award} go={go}/> : null; }
  else if(view.v==='labs') body = <LabMenu p={p} go={go}/>;
  else if(view.v==='lab') body = <LabScreen key={view.arg} figId={view.arg} p={p} update={update} award={award} go={go}/>;
  else if(view.v==='quiz') body = <QuizScreen p={p} update={update} award={award}/>;
  else if(view.v==='games') body = <GamesMenu p={p} go={go}/>;
  else if(view.v==='game') body = <GameScreen key={view.arg} id={view.arg} p={p} update={update} award={award}/>;
  else if(view.v==='cards') body = <CardsScreen p={p} update={update} award={award}/>;
  else if(view.v==='tips') body = <TipsScreen/>;
  else if(view.v==='lexikon') body = <LexikonScreen/>;
  else if(view.v==='anims') body = <AnimMenu go={go} tile={tile}/>;
  else if(view.v==='anim') body = <AnimScreen key={view.arg} id={view.arg}/>;
  else if(view.v==='test') body = <TestScreen p={p} update={update} award={award} go={go}/>;

  return <div style={{maxWidth:480, margin:'0 auto', minHeight:'100vh', display:'flex', flexDirection:'column', background:'#fffafa'}}>
    <style>{'@keyframes naviPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.025)}} .navi-pulse{animation:naviPulse 1.6s ease-in-out infinite}'}</style>
    <div style={{background:'linear-gradient(135deg,'+C1+','+C2+')', padding:'12px 14px', display:'flex', alignItems:'center', gap:10, position:'sticky', top:0, zIndex:50}}>
      <button onClick={back} style={{background:'rgba(255,255,255,0.2)', border:'none', color:'white', padding:'5px 10px', borderRadius:8, cursor:'pointer', fontSize:14, touchAction:'manipulation'}}>←</button>
      <div style={{flex:1}}>
        <div style={{fontWeight:'bold', fontSize:15, color:'white'}}>{TITLES[view.v]||'NaWi'}</div>
        <div style={{fontSize:10, color:'rgba(255,255,255,0.75)'}}>Atmung, Blut & Kreislauf · {player&&player.name}</div>
      </div>
      <div style={{fontSize:12, color:'white', fontWeight:'bold', position:'relative'}}>
        {player&&(player.total_score||0)} Pkt
        {toast&&<span style={{position:'absolute', right:0, top:18, background:GOLD, color:'white', borderRadius:10, padding:'2px 8px', fontSize:12, whiteSpace:'nowrap'}}>{toast} ⭐</span>}
      </div>
    </div>
    <div style={{flex:1, padding:'12px 10px 30px'}}>{body}</div>
  </div>;
}

export { NaviApp };

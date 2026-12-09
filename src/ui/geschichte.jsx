// Geschichte (Klasse 6) — Mini-App für die 1. Lernkontrolle „Frühzeit des Menschen“.
//
// Aufbau wie NaWi und Musik (roter Faden):
//   📖 Zeitreise mit Funke   7 Stationen: Quellen & Darstellungen, Feuer, Altsteinzeit,
//                            Höhle Chauvet, Jungsteinzeit, Ursachen, Metallzeit & Kelten;
//                            Fragen nach jedem Absatz
//   🗂️ Lernkarten · 🧠 Wissens-Check · 💡 Merk-Tricks
//   ✍️ Arbeitsaufträge      Aufgaben der Blätter mit Operator, Kernpunkten, Musterantwort
//   🎮 Spiele                Quelle/Darstellung, Welche Zeit?, Lückentext, Memory, Blitz, Zeitstrahl
//   🏆 Probe-Klassenarbeit   ab 75 % Fortschritt, mit Note
// Inhalte und Logik: core/geschichte.js.
import { CREDIT, tallyAnswer } from '../core/leitner.js';
import { kaDaysUntil, kaSubject } from '../core/ka-meta.js';
import {
  G_CARDS, G_CLOZE, G_MEMORY, G_QUESTIONS, G_SORTS, G_STATIONS, G_TIPS, G_TOPICS, UNLOCK_PCT,
  cardBox, checkTyped, emptyProgress, gGrade, gLoad, gProgress, gSave, pickCards, pickQuestions, questionById,
  recordCard, recordQuestion, shuffled, typedVariant,
} from '../core/geschichte.js';
import { useEffect, useMemo, useRef, useState } from '../core/react.js';
import { speakLong, ttsSupported } from '../core/tts.js';
import { BtnStyle, G100, G200, G400, G500, G600, G700, G900, GR, RE } from '../core/theme.js';
import { DreiGame, VergleichScreen } from './geschichte-vergleich.jsx';
import { AuftraegeScreen, AuftragTask } from './geschichte-auftraege.jsx';
import { G_AUFTRAEGE, aufDone } from '../core/geschichte-auftraege.js';

var C1 = '#b45309', C2 = '#78350f', CL = '#fffbeb', CB = '#fcd34d', GOLD = '#f59e0b';
var GAME_CAP_PER_DAY = 3;

function today(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function card(extra){ return Object.assign({background:'white', borderRadius:14, border:'1px solid '+G200, padding:14, marginBottom:10, boxShadow:'0 1px 4px rgba(0,0,0,0.05)'}, extra||{}); }
function tile(extra){ return Object.assign({display:'flex', alignItems:'center', gap:12, width:'100%', padding:'12px 14px', marginBottom:8, borderRadius:14, border:'1px solid '+G200, background:'white', cursor:'pointer', textAlign:'left', touchAction:'manipulation', boxShadow:'0 1px 4px rgba(0,0,0,0.06)'}, extra||{}); }

// ─── Vorlesen ────────────────────────────────────────────────────────────────
var activeStop = null;
function stopReading(){ if(activeStop){ var f = activeStop; activeStop = null; f(); } }
var AUTO_KEY = 'geschichte_funke_autoread';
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
// Abkürzungen und Zahlen fürs Vorlesen in Wörter.
function speakable(t){
  return String(t)
    .replace(/v\. ?Chr\./g,' vor Christus').replace(/n\. ?Chr\./g,' nach Christus').replace(/z\. ?B\./g,'zum Beispiel')
    .replace(/ca\./g,'circa').replace(/Jh\./g,'Jahrhundert')
    .replace(/(\d) (\d{3})(?!\d)/g,'$1$2').replace(/(\d+):(\d+)/g,'$1 zu $2').replace(/[+]/g,' plus ');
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
function FunkeReader({ text, auto }){
  var r = useReader();
  useEffect(function(){ if(auto && ttsSupported()) r.start(speakable(text), {pitch:1.12}); }, []);
  if(!ttsSupported()) return null;
  return <button type="button" data-read={r.on?'on':'off'} onClick={function(){ if(r.on) r.stop(); else r.start(speakable(text), {pitch:1.12}); }}
    style={{border:'1px solid '+C1, background:r.on?C1:'white', color:r.on?'white':C1, borderRadius:16, padding:'5px 12px', fontSize:13, fontWeight:'bold', cursor:'pointer', touchAction:'manipulation'}}>
    {r.on ? '⏹ Stopp' : '🔊 Funke liest vor'}</button>;
}

// ─── Fragen ──────────────────────────────────────────────────────────────────
function questionSpeech(q, order){
  var t = q.q;
  if(q.t==='mc' && order) t += ' ' + order.map(function(i, k){ return 'Möglichkeit '+(k+1)+'. '+q.o[i]+'.'; }).join(' ');
  if(q.t==='tf') t += ' Stimmt das, oder stimmt das nicht?';
  if(q.t==='order' && order) t += ' Die Begriffe. ' + order.map(function(i){ return q.a[i]+'.'; }).join(' ');
  return speakable(t);
}
function SmartQuestion({ p, q, onDone }){
  var [qq] = useState(function(){ return typedVariant(p, q); });
  return <QuestionCard q={qq} onDone={onDone}/>;
}
function QuestionCard({ q, onDone, compact }){
  var [ans, setAns] = useState(null);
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
  function pickOrder(i){
    if(ans) return;
    var n = picked.concat([i]); setPicked(n);
    if(n.length===q.a.length) finish(n.every(function(x, k){ return x===k; }));
  }
  var showRight = q.t==='type' ? (q.show||q.a[0]) : null;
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
    <button onClick={function(){ onDone(ans.ok); }} style={BtnStyle(C1,'white',{width:'100%', padding:'11px', fontSize:15, marginTop:10})}>Weiter ▶</button>
  </div>;

  var tp = G_TOPICS[q.topic] || {};
  return <div style={card(compact?{padding:12}:null)} data-q={q.id}>
    <div style={{fontSize:11, color:G400, marginBottom:4}}>{tp.icon} {tp.label}</div>
    <div style={{display:'flex', gap:8, alignItems:'flex-start', marginBottom:10}}>
      <div style={{flex:1, fontSize:15.5, fontWeight:'bold', color:G900, lineHeight:1.4}}>{q.q}</div>
      <ReadButton text={questionSpeech(q, order)}/>
    </div>
    {q.fromMc&&<div style={{fontSize:12, color:'#0e7490', background:'#ecfeff', border:'1px solid #a5f3fc', borderRadius:8, padding:'5px 9px', marginBottom:10}}>✍️ Das kannst du schon! Schreib die Antwort jetzt selbst auf.</div>}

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
          return <button key={i} data-ord={i} onClick={function(){ pickOrder(i); }} style={{padding:'9px 12px', borderRadius:16, border:'2px solid '+G200, background:'white', fontSize:13.5, fontWeight:'bold', cursor:'pointer', touchAction:'manipulation', textAlign:'left'}}>{q.a[i]}</button>;
        })}
      </div>}
      {!ans&&picked.length>0&&<div style={{fontSize:11, color:G400, marginTop:6}}>Vertippt? Tippe oben auf einen Begriff, um ab dort neu zu wählen.</div>}
    </div>}

    {fb}
  </div>;
}
function AnyQuestion({ q, p, onDone }){
  return p ? <SmartQuestion p={p} q={q} onDone={onDone}/> : <QuestionCard q={q} onDone={onDone}/>;
}

// ─── Startseite ──────────────────────────────────────────────────────────────
function nextStep(p){
  for(var i=0;i<G_STATIONS.length;i++){
    var s = G_STATIONS[i];
    if(!(p.st[s.n] && p.st[s.n].done)) return {label:'Station '+s.n+': '+s.title, go:['station', s.n]};
  }
  return {label:'Wissens-Check: 10 Fragen', go:['quiz']};
}
function TreasureChest({ prog, onOpen }){
  var pct = Math.min(100, Math.round(prog.pct/UNLOCK_PCT*100));
  if(prog.unlocked){
    return <button onClick={onOpen} className="ge-pulse" style={{width:'100%', border:'none', borderRadius:18, padding:'16px 14px', marginBottom:12, cursor:'pointer', textAlign:'left',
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
function GeschichteHome({ p, go }){
  var prog = gProgress(p);
  var meta = kaSubject('geschichte') || {};
  var days = meta.date ? kaDaysUntil(meta.date) : null;
  var d = (meta.date||'').split('-');
  var stDone = G_STATIONS.filter(function(s){ return p.st[s.n] && p.st[s.n].done; }).length;
  var nx = nextStep(p);
  return <div>
    <div style={card({background:'linear-gradient(135deg,'+CL+',#fef3c7)', border:'1px solid '+CB, display:'flex', alignItems:'center', gap:12})}>
      <span style={{fontSize:34}}>📅</span>
      <div style={{flex:1}}>
        {meta.tentative
          ? <div><div style={{fontWeight:'bold', fontSize:14, color:C2}}>1. Lernkontrolle Geschichte: Termin folgt</div><div style={{fontSize:12.5, color:C1}}>Alles von der Checkliste „Frühzeit des Menschen“ ist hier drin — fang schon mal an!</div></div>
          : <div><div style={{fontWeight:'bold', fontSize:14, color:C2}}>Lernkontrolle am {d[2]}.{d[1]}.</div>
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
      {id:'story', icon:'📖', title:'Zeitreise mit Funke', sub:'Die Geschichte der Frühzeit · '+stDone+'/'+G_STATIONS.length+' Stationen', bar:prog.story},
      {id:'vergleich', icon:'⚖️', title:'Drei Zeiten im Vergleich', sub:'Kleiner Film · Übersicht · Zuordnen-Spiel'},
      {id:'auftraege', icon:'✍️', title:'Arbeitsaufträge üben', sub:'Die Aufgaben von deinen Blättern — so können sie in der Arbeit kommen · '+aufDone(p)+'/'+G_AUFTRAEGE.length+' geübt', bar:Math.round(aufDone(p)/G_AUFTRAEGE.length*100)},
      {id:'cards', icon:'🗂️', title:'Lernkarten', sub:'Karte umdrehen · '+G_CARDS.filter(function(c){ return cardBox(p,c.id)>=2; }).length+'/'+G_CARDS.length+' sicher'},
      {id:'quiz', icon:'🧠', title:'Wissens-Check', sub:'10 Fragen — deine schwächsten zuerst', bar:prog.knowledge},
      {id:'games', icon:'🎮', title:'Spiele', sub:'Sortieren, Zuordnen, Lückentext, Memory, Blitz, Zeitstrahl', bar:prog.games},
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
    <div style={{fontSize:11, color:G400, textAlign:'center', marginTop:6}}>Fortschritt gesamt: {prog.pct} % · Geschichte {prog.story} % · Spiele {prog.games} % · Wissen {prog.knowledge} %</div>
  </div>;
}

// ─── Zeitreise mit Funke ─────────────────────────────────────────────────────
function FunkeFace({ size }){
  size = size || 42;
  return <svg viewBox="0 0 42 42" width={size} height={size} style={{flexShrink:0}}>
    <circle cx="21" cy="21" r="20" fill={CL} stroke={CB}/>
    <path d="M21 5 C 27 12, 32 17, 31 25 C 30 32, 25 36, 21 36 C 16 36, 11 32, 11 25 C 11 19, 16 16, 17 10 C 19 12, 20 13, 21 5 Z" fill="#f97316"/>
    <path d="M21 16 C 25 21, 27 24, 26 28 C 25 32, 23 33, 21 33 C 18 33, 16 31, 16 28 C 16 24, 19 22, 21 16 Z" fill="#fde047"/>
    <circle cx="18.2" cy="27" r="1.6" fill="white"/><circle cx="23.8" cy="27" r="1.6" fill="white"/>
    <circle cx="18.5" cy="27.2" r="0.8" fill={C2}/><circle cx="24.1" cy="27.2" r="0.8" fill={C2}/>
    <path d="M18 30.5 Q 21 32.5 24 30.5" fill="none" stroke={C2} strokeWidth="1"/>
  </svg>;
}
function StoryMap({ p, go }){
  return <div>
    <div style={card({background:CL, border:'1px solid '+CB})}>
      <div style={{display:'flex', gap:10, alignItems:'center'}}>
        <FunkeFace size={46}/>
        <div style={{fontSize:13, color:C2, lineHeight:1.45}}><b>Funke, die kleine Flamme</b>, war schon in der Steinzeit dabei. Reise mit ihm von den ersten Spuren bis zu den Kelten — und lerne unterwegs alles für die Lernkontrolle.</div>
      </div>
    </div>
    {G_STATIONS.map(function(s, i){
      var done = p.st[s.n] && p.st[s.n].done;
      var open = i===0 || (p.st[G_STATIONS[i-1].n] && p.st[G_STATIONS[i-1].n].done) || done;
      return <div key={s.n}>
        {i>0&&<div style={{width:4, height:14, background:open?C1:G200, margin:'-4px 0 4px 33px', borderRadius:2}}/>}
        <button data-station={s.n} disabled={!open} onClick={function(){ go('station', s.n); }} style={tile({opacity:open?1:0.5, cursor:open?'pointer':'default', border:'2px solid '+(done?'#86efac':open?'#fcd34d':G200), background:done?'#f0fdf4':'white'})}>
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

  return <div ref={topRef}>
    <div style={{display:'flex', alignItems:'center', gap:8, marginBottom:10}}>
      <span style={{fontSize:24}}>{station.icon}</span>
      <div style={{flex:1}}>
        <div style={{fontSize:11, color:G400}}>Station {station.n} von {G_STATIONS.length}</div>
        <div style={{fontWeight:'bold', fontSize:15, color:C2}}>{station.title}</div>
      </div>
    </div>
    <div style={{height:6, borderRadius:3, background:G100, marginBottom:12}}><div style={{height:'100%', width:(phase==='done'?100:progressPct)+'%', borderRadius:3, background:C1, transition:'width .4s'}}/></div>

    {phase==='read'&&<div>
      {idx>0&&<div style={{fontSize:12, color:G400, marginBottom:8, lineHeight:1.4, maxHeight:60, overflow:'hidden', WebkitMaskImage:'linear-gradient(#000,transparent)'}}>{text[idx-1]}</div>}
      <div style={{display:'flex', gap:10, alignItems:'flex-start'}}>
        <FunkeFace/>
        <div style={{flex:1, background:CL, border:'1px solid '+CB, borderRadius:'4px 16px 16px 16px', padding:'12px 14px', fontSize:15, lineHeight:1.55, color:G900}}>
          {text[idx]}
          <div style={{display:'flex', gap:8, alignItems:'center', marginTop:10, flexWrap:'wrap'}}>
            <FunkeReader key={station.n+'-'+idx} text={text[idx]} auto={auto}/>
          </div>
          {ttsSupported()&&<label style={{display:'flex', alignItems:'center', gap:5, fontSize:12, color:G600, cursor:'pointer', marginTop:8}}>
            <input type="checkbox" checked={auto} onChange={function(e){ setAutoRead(e.target.checked); setAuto(e.target.checked); }}/> Funke liest immer vor</label>}
        </div>
      </div>
      <button data-weiter="1" onClick={afterRead} style={BtnStyle(C1,'white',{width:'100%', padding:'13px', fontSize:15, marginTop:14})}>
        {(ask[idx]||[]).length ? 'Weiter — Funke hat eine Frage ❓' : 'Weiter ▶'}</button>
    </div>}

    {(phase==='ask'||phase==='retry')&&queue.length>0&&<div>
      <div style={{fontSize:12, color:C1, fontWeight:'bold', marginBottom:6}}>{phase==='retry' ? '🔁 Funke fragt nochmal nach — die waren knifflig:' : '🔥 Funke fragt:'}</div>
      <SmartQuestion key={qKey+'-'+queue[0]} p={p} q={questionById(queue[0])} onDone={answered}/>
    </div>}

    {phase==='done'&&<div style={card({textAlign:'center'})} data-done="1">
      <div style={{fontSize:44}}>🎉</div>
      <div style={{fontWeight:900, fontSize:18, color:C2, marginBottom:4}}>Station geschafft!</div>
      <div style={{fontSize:13, color:G600, marginBottom:4}}>{stats.first} von {totalQ} Fragen beim ersten Versuch richtig</div>
      <div style={{fontSize:14, fontWeight:'bold', color:GOLD, marginBottom:12}}>+{stats.pts} Punkte</div>
      {station.n < G_STATIONS.length
        ? <button onClick={function(){ go('station', station.n+1); }} style={BtnStyle(C1,'white',{width:'100%', padding:'12px', fontSize:14, marginBottom:8})}>Weiter zu Station {station.n+1} ▶</button>
        : <div style={{fontSize:13, color:'#166534', fontWeight:'bold', marginBottom:8}}>Die Zeitreise ist komplett! 🏁 Jetzt Spiele und Wissens-Check.</div>}
      <button onClick={function(){ go('story'); }} style={BtnStyle(G100,G600,{width:'100%', padding:'10px'})}>Zur Übersicht</button>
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
  if(!list) return <div>
    <div style={{fontSize:13, color:G600, marginBottom:10}}>Wähle ein Thema — oder alles gemischt. Fragen, die du noch nicht sicher kannst, kommen zuerst.</div>
    <button data-quiz="all" onClick={function(){ start(null); }} style={tile({background:CL, border:'2px solid '+CB})}><span style={{fontSize:24}}>🎲</span><div style={{fontWeight:'bold', fontSize:14}}>Alles gemischt</div></button>
    {Object.keys(G_TOPICS).map(function(k){
      var qs = G_QUESTIONS.filter(function(q){ return q.topic===k; });
      var sure = qs.filter(function(q){ return ((p.q[q.id]||{}).ok||0)>=2; }).length;
      return <button key={k} onClick={function(){ start(k); }} style={tile({padding:'10px 14px'})}>
        <span style={{fontSize:22}}>{G_TOPICS[k].icon}</span>
        <div style={{flex:1}}><div style={{fontWeight:'bold', fontSize:13}}>{G_TOPICS[k].label}</div><div style={{fontSize:11, color:G500}}>{sure}/{qs.length} sicher</div></div>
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
    var all = boxCount(G_CARDS);
    return <div>
      <div style={{fontSize:13, color:G600, marginBottom:10, lineHeight:1.45}}>Lies die Vorderseite, überlege dir die Antwort — dann tippe auf die Karte. Sei ehrlich: <b>„Wusste ich“</b> schiebt die Karte ein Fach weiter, <b>„Nochmal“</b> zurück an den Anfang.</div>
      <div style={card({display:'flex', gap:6, padding:10})}>
        {all.map(function(n, b){ return <div key={b} style={{flex:1, textAlign:'center', background:BOX_COLORS[b], borderRadius:8, padding:'6px 2px'}}>
          <div style={{fontWeight:900, fontSize:17, color:G900}}>{n}</div><div style={{fontSize:9.5, color:G700}}>{BOX_NAMES[b]}</div></div>; })}
      </div>
      <button onClick={function(){ start(null); }} style={tile({background:CL, border:'2px solid '+CB})}><span style={{fontSize:24}}>🎲</span><div><div style={{fontWeight:'bold', fontSize:14}}>Alles gemischt</div><div style={{fontSize:11, color:G500}}>12 Karten, unsichere zuerst</div></div></button>
      {Object.keys(G_TOPICS).map(function(k){
        var cs = G_CARDS.filter(function(c){ return c.topic===k; });
        if(!cs.length) return null;
        var sure = cs.filter(function(c){ return cardBox(p,c.id)>=2; }).length;
        return <button key={k} onClick={function(){ start(k); }} style={tile({padding:'10px 14px'})}>
          <span style={{fontSize:22}}>{G_TOPICS[k].icon}</span>
          <div style={{flex:1}}><div style={{fontWeight:'bold', fontSize:13}}>{G_TOPICS[k].label}</div><div style={{fontSize:11, color:G500}}>{sure}/{cs.length} sicher</div></div>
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
          <div style={{fontSize:11, color:C1, marginBottom:10}}>{G_TOPICS[c.topic].icon} {G_TOPICS[c.topic].label}</div>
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
  {id:'qd', icon:'🏺', title:'Quelle oder Darstellung?', sub:'Lege jede Karte in den richtigen Korb'},
  {id:'era', icon:'🧭', title:'Welche Zeit?', sub:'Altsteinzeit, Jungsteinzeit oder Metallzeit?'},
  {id:'cloze', icon:'📓', title:'Funkes Tagebuch', sub:'Setze die fehlenden Wörter ein'},
  {id:'memory', icon:'🃏', title:'Geschichts-Memory', sub:'Begriff und Erklärung finden'},
  {id:'blitz', icon:'⚡', title:'Wahr-oder-Falsch-Blitz', sub:'60 Sekunden, so viele wie möglich'},
  {id:'zeit', icon:'⏳', title:'Zeitstrahl', sub:'Bringe Zeiten und Ereignisse in Ordnung'},
  {id:'drei', icon:'🎯', title:'Zuordnen: Welche Zeit?', sub:'Schiebe die Kärtchen in die richtige Zeit'},
];
var LOWER_BETTER = {memory:1};
function GamesMenu({ p, go }){
  return <div>{GAMES.map(function(g){
    var st = (p.games||{})[g.id] || {};
    return <button key={g.id} data-game={g.id} onClick={function(){ go('game', g.id); }} style={tile()}>
      <span style={{fontSize:28}}>{g.icon}</span>
      <div style={{flex:1}}>
        <div style={{fontWeight:'bold', fontSize:14, color:G900}}>{g.title}</div>
        <div style={{fontSize:11.5, color:G500}}>{g.sub}</div>
        {st.best!=null&&<div style={{fontSize:11, color:GOLD, fontWeight:'bold'}}>🏅 Rekord: {st.best}{g.id==='memory'?' Züge':''}</div>}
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

// Sortieren: Karte für Karte in einen Korb legen. Auch in der Probe-Klassenarbeit benutzt.
function SortRound({ set, n, onFinish, embedded }){
  var items = useMemo(function(){ return shuffled(set.items).slice(0, n); }, [set]);
  var [i, setI] = useState(0);
  var [ok, setOk] = useState(0);
  var [fb, setFb] = useState(null);
  var sent = useRef(false);
  useEffect(function(){ if(i>=items.length && !sent.current){ sent.current = true; onFinish(ok, items.length); } }, [i]);
  if(i>=items.length) return embedded
    ? <div style={card({textAlign:'center', fontSize:13, color:G600})}>Aufgabe erledigt ✓</div>
    : null;
  var it = items[i];
  function choose(id){
    if(fb) return;
    var good = id===it[1];
    tallyAnswer(good, false, CREDIT.choice);
    setFb({good:good, id:id});
    setTimeout(function(){ setFb(null); if(good) setOk(function(x){ return x+1; }); setI(i+1); }, good ? 450 : 1100);
  }
  var right = set.buckets.filter(function(b){ return b.id===it[1]; })[0];
  return <div data-sort-round="1">
    <div style={{display:'flex', justifyContent:'space-between', fontSize:12, color:G500, marginBottom:6}}><span>Karte {i+1} von {items.length}</span><span>✅ {ok}</span></div>
    <div style={card({textAlign:'center', padding:'22px 14px', background:fb?(fb.good?'#f0fdf4':'#fef2f2'):'white', border:'2px solid '+(fb?(fb.good?'#86efac':'#fca5a5'):CB)})}>
      <div style={{fontSize:17, fontWeight:'bold', color:G900, lineHeight:1.4}}>{it[0]}</div>
      {fb&&!fb.good&&<div style={{fontSize:13, color:'#991b1b', marginTop:8}}>Richtig wäre: <b>{right.icon} {right.label}</b></div>}
      {fb&&fb.good&&<div style={{fontSize:13, color:'#166534', marginTop:8}}>✅ Richtig!</div>}
    </div>
    <div style={{display:'flex', gap:8}}>
      {set.buckets.map(function(b){
        return <button key={b.id} data-bucket={b.id===it[1]?'right':'wrong'} disabled={!!fb} onClick={function(){ choose(b.id); }}
          style={{flex:1, padding:'14px 4px', borderRadius:12, border:'2px solid '+CB, background:CL, cursor:'pointer', touchAction:'manipulation', fontSize:13.5, fontWeight:'bold', color:C2}}>
          <div style={{fontSize:24}}>{b.icon}</div>{b.label}</button>;
      })}
    </div>
  </div>;
}
function SortGame({ id, onResult }){
  var set = G_SORTS[id];
  var [round, setRound] = useState(0);
  var [res, setRes] = useState(null);
  if(res) return <GameEnd big={res.s>=res.m*0.8?'🏆':res.s>=res.m*0.5?'👍':'💪'} title={res.s+' von '+res.m+' richtig'} onAgain={function(){ setRes(null); setRound(round+1); }}/>;
  return <div>
    <div style={{fontSize:13, color:G600, marginBottom:8}}>{set.title} — tippe auf den Korb, in den die Karte gehört.</div>
    <SortRound key={round} set={set} n={10} onFinish={function(s, m){ setRes({s:s, m:m}); onResult(s); }}/>
  </div>;
}

// Lückentext: Wörter antippen, sie füllen die nächste freie Lücke.
function ClozeGame({ onResult }){
  var [round, setRound] = useState(0);
  var text = useMemo(function(){ return G_CLOZE[round % G_CLOZE.length]; }, [round]);
  var chips = useMemo(function(){ return shuffled(text.answers.concat(text.extra)); }, [text]);
  var [fill, setFill] = useState({});
  var [checked, setChecked] = useState(false);
  var nGaps = text.answers.length;
  var filled = Object.keys(fill).length;
  function addChip(w){
    if(checked) return;
    for(var g=0; g<nGaps; g++) if(fill[g]==null){ var f = Object.assign({}, fill); f[g]=w; setFill(f); return; }
  }
  function clearGap(g){ if(checked) return; var f = Object.assign({}, fill); delete f[g]; setFill(f); }
  var used = Object.keys(fill).map(function(k){ return fill[k]; });
  var score = checked ? text.answers.filter(function(a, g){ return fill[g]===a; }).length : 0;
  function check(){
    var s = text.answers.filter(function(a, g){ return fill[g]===a; }).length;
    text.answers.forEach(function(a, g){ tallyAnswer(fill[g]===a, false, CREDIT.choice); });
    setChecked(true); onResult(s);
  }
  function again(){ setFill({}); setChecked(false); setRound(round+1); }
  return <div>
    <div style={{fontSize:13, color:G600, marginBottom:8}}>📓 Funkes Tagebuch: <b>{text.title}</b>. Tippe ein Wort unten an — es füllt die nächste Lücke. Tippe auf eine Lücke, um das Wort zurückzunehmen.</div>
    <div style={card({fontSize:15.5, lineHeight:2.1, color:G900})} data-cloze="1">
      {text.parts.map(function(pt, k){
        if(typeof pt==='string') return <span key={k}>{pt}</span>;
        var w = fill[pt], right = checked && w===text.answers[pt];
        return <button key={k} data-gap={pt} onClick={function(){ clearGap(pt); }} style={{display:'inline-block', minWidth:64, padding:'1px 8px', margin:'0 2px', borderRadius:8, fontSize:15, fontWeight:'bold', cursor:'pointer',
          border:'2px solid '+(checked?(right?GR:RE):w?C1:G200), background:checked?(right?'#dcfce7':'#fee2e2'):w?CL:'white', color:G900}}>{w || '    '}</button>;
      })}
    </div>
    {checked&&score<nGaps&&<div style={{fontSize:12.5, color:'#991b1b', marginBottom:8}}>Richtig wäre: <b>{text.answers.join(' · ')}</b></div>}
    <div style={{display:'flex', flexWrap:'wrap', gap:7, marginBottom:12}}>
      {chips.map(function(w){
        var gone = used.indexOf(w)>=0;
        return <button key={w} data-chip={w} disabled={gone||checked} onClick={function(){ addChip(w); }} style={{padding:'8px 12px', borderRadius:16, border:'2px solid '+CB, background:gone?G100:'white', color:gone?G400:G900, fontWeight:'bold', fontSize:13.5, cursor:gone?'default':'pointer', touchAction:'manipulation'}}>{w}</button>;
      })}
    </div>
    {!checked
      ? <button data-cloze-check="1" disabled={filled<nGaps} onClick={check} style={BtnStyle(C1,'white',{width:'100%', padding:'13px', fontSize:15, opacity:filled<nGaps?0.5:1})}>Prüfen ✔</button>
      : <div style={card({textAlign:'center'})} data-game-done="1">
          <div style={{fontSize:36}}>{score===nGaps?'🏆':score>=nGaps*0.6?'👍':'💪'}</div>
          <div style={{fontWeight:900, fontSize:17, color:C2}}>{score} von {nGaps} richtig</div>
          <button onClick={again} style={BtnStyle(C1,'white',{width:'100%', padding:'12px', fontSize:14, marginTop:10})}>Nächster Text</button>
        </div>}
  </div>;
}

// Memory: Begriff + Erklärung
function makeMemory(){
  var pairs = shuffled(G_MEMORY).slice(0, 6), cards = [];
  pairs.forEach(function(pr, k){ cards.push({k:k, face:pr[0], term:true}); cards.push({k:k, face:pr[1], term:false}); });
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
          {shown ? <span style={{fontSize:c.term?14.5:12.5, fontWeight:'bold', color:c.term?C2:G700, lineHeight:1.25}}>{c.face}</span>
            : <span style={{fontSize:28, color:'white'}}>🔥</span>}
        </button>;
      })}
    </div>
  </div>;
}

// Blitz: Wahr/Falsch, 60 Sekunden
function blitzPool(){
  var out = G_QUESTIONS.filter(function(q){ return q.t==='tf'; }).map(function(q){ return {s:q.q, a:q.a}; });
  var era = G_SORTS.era, names = {a:'in die Altsteinzeit', j:'in die Jungsteinzeit', m:'in die Metallzeit'};
  shuffled(era.items).slice(0, 10).forEach(function(it){
    var truth = Math.random()<0.5, id = it[1];
    if(!truth){ var others = ['a','j','m'].filter(function(x){ return x!==id; }); id = pick2(others); }
    out.push({s:'„'+it[0]+'“ gehört '+names[id]+'.', a:truth});
  });
  return shuffled(out);
}
function pick2(a){ return a[Math.floor(Math.random()*a.length)]; }
function BlitzGame({ onResult, best }){
  var [pool, setPool] = useState(blitzPool);
  var [i, setI] = useState(0);
  var [ok, setOk] = useState(0);
  var [left, setLeft] = useState(60);
  var [state, setState] = useState('ready');
  var [flash, setFlash] = useState(null);
  var okRef = useRef(0);
  useEffect(function(){
    if(state!=='run') return;
    var t = setInterval(function(){ setLeft(function(l){ return l-1; }); }, 1000);
    return function(){ clearInterval(t); };
  }, [state]);
  useEffect(function(){ if(state==='run' && left<=0){ setState('over'); onResult(okRef.current); } }, [left]);
  function answer(v){
    var q = pool[i % pool.length], good = v===q.a;
    tallyAnswer(good, false, CREDIT.choice);
    if(good){ okRef.current++; setOk(okRef.current); }
    setFlash(good); setTimeout(function(){ setFlash(null); }, 250);
    setI(i+1);
  }
  function restart(){ setPool(blitzPool()); setI(0); setOk(0); okRef.current = 0; setLeft(60); setState('run'); }
  if(state==='ready') return <div style={card({textAlign:'center'})}>
    <div style={{fontSize:44}}>⚡</div>
    <div style={{fontWeight:900, fontSize:18, color:C2}}>Wahr-oder-Falsch-Blitz</div>
    <div style={{fontSize:13, color:G600, margin:'6px 0 12px'}}>60 Sekunden. So viele Aussagen wie möglich richtig beantworten!{best!=null?' Dein Rekord: '+best+'.':''}</div>
    <button data-blitz-start="1" onClick={restart} style={BtnStyle(C1,'white',{width:'100%', padding:'13px', fontSize:15})}>Los! ⚡</button>
  </div>;
  if(state==='over') return <GameEnd big="⚡" title={ok+' richtig!'} sub={best!=null&&ok>best?'Neuer Rekord! 🏅':null} onAgain={restart}/>;
  var q = pool[i % pool.length];
  return <div>
    <div style={{display:'flex', justifyContent:'space-between', fontSize:13, marginBottom:6}}><span style={{color:G500}}>✅ {ok}</span><b style={{color:left<=10?RE:C2}}>⏱ {left} s</b></div>
    <div style={card({textAlign:'center', padding:'22px 14px', background:flash==null?'white':flash?'#f0fdf4':'#fef2f2'})}><div style={{fontSize:16.5, fontWeight:'bold', color:G900, lineHeight:1.4}}>{q.s}</div></div>
    <div style={{display:'flex', gap:8}}>
      <button data-blitz="true" onClick={function(){ answer(true); }} style={BtnStyle('#16a34a','white',{flex:1, padding:'16px', fontSize:15, fontWeight:'bold'})}>👍 Stimmt</button>
      <button data-blitz="false" onClick={function(){ answer(false); }} style={BtnStyle('#dc2626','white',{flex:1, padding:'16px', fontSize:15, fontWeight:'bold'})}>👎 Stimmt nicht</button>
    </div>
  </div>;
}

// Zeitstrahl: drei Ordnungs-Aufgaben nacheinander
function ZeitGame({ onResult }){
  var ids = useMemo(function(){ return ['z1','z2','z3']; }, []);
  var [i, setI] = useState(0);
  var [ok, setOk] = useState(0);
  var [round, setRound] = useState(0);
  if(i>=ids.length) return <GameEnd big={ok===3?'🏆':ok>=2?'👍':'💪'} title={ok+' von 3 richtig'} onAgain={function(){ setI(0); setOk(0); setRound(round+1); }}/>;
  return <div>
    <div style={{fontSize:12, color:G500, marginBottom:6}}>Aufgabe {i+1} von 3 · ✅ {ok}</div>
    <QuestionCard key={round+'-'+ids[i]} q={questionById(ids[i])} onDone={function(good){
      var nok = ok + (good?1:0); setOk(nok);
      if(i+1>=ids.length) onResult(nok);
      setI(i+1);
    }}/>
  </div>;
}
function GameScreen({ id, p, update, award }){
  var st = (p.games||{})[id] || {};
  function result(val){
    var day = today(), lower = !!LOWER_BETTER[id];
    var rec = val;
    var newBest = rec!=null && (st.best==null || (lower ? rec<st.best : rec>st.best));
    var cnt = st.day===day ? (st.cnt||0) : 0;
    if(cnt < GAME_CAP_PER_DAY){
      var pts = id==='blitz' ? Math.min(15, val) : id==='memory' ? 10 : id==='zeit' ? val*4 : id==='cloze' ? val*2 : val*2;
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
  if(id==='qd' || id==='era') return <SortGame id={id} onResult={result}/>;
  if(id==='cloze') return <ClozeGame onResult={result}/>;
  if(id==='memory') return <MemoryGame onResult={result}/>;
  if(id==='blitz') return <BlitzGame onResult={result} best={st.best}/>;
  if(id==='zeit') return <ZeitGame onResult={result}/>;
  if(id==='drei') return <DreiGame onResult={result}/>;
  return null;
}

// ─── Merk-Tricks ─────────────────────────────────────────────────────────────
function TipsScreen(){
  return <div>{G_TIPS.map(function(t, i){
    return <div key={i} style={card()}>
      <div style={{display:'flex', alignItems:'center', gap:8, marginBottom:6}}>
        <span style={{fontSize:22}}>{t.icon}</span><b style={{flex:1, fontSize:14, color:C2}}>{t.title}</b><ReadButton text={speakable(t.title+'. '+t.text)}/>
      </div>
      <div style={{fontSize:13.5, color:G700, lineHeight:1.55, whiteSpace:'pre-line'}}>{t.text}</div>
    </div>;
  })}</div>;
}

// ─── Probe-Klassenarbeit ─────────────────────────────────────────────────────
function qsFrom(topic, n){
  return shuffled(G_QUESTIONS.filter(function(q){ return q.topic===topic && q.t!=='type'; })).slice(0, n);
}
function buildTest(){
  return [
    {kind:'qs', title:'Quellen und Darstellungen', qs:qsFrom('quelle', 5)},
    {kind:'sort', title:'Quelle oder Darstellung?', set:'qd', n:6},
    {kind:'qs', title:'Das Feuer', qs:qsFrom('feuer', 5)},
    {kind:'qs', title:'Die Altsteinzeit', qs:qsFrom('alt', 6)},
    {kind:'sort', title:'Altsteinzeit oder Jungsteinzeit? Das Leben im Vergleich', set:'vergl', n:8},
    {kind:'qs', title:'Die Jungsteinzeit und die Neolithische Revolution', qs:qsFrom('jung', 6)},
    {kind:'qs', title:'Erkläre in Stichworten', qs:['f9','j19','m25'].map(questionById)},
    {kind:'qs', title:'Metallzeit und Kelten', qs:qsFrom('metall', 6)},
    {kind:'qs', title:'Zeitstrahl', qs:['z1','z2','z4'].map(questionById)},
    {kind:'auf', title:'Arbeitsauftrag: schreib deine Antwort', t:shuffled(G_AUFTRAEGE)[0]},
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
function TestScreen({ p, update, award, go }){
  var prog = gProgress(p);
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
    if(prog.story<100) missing.push('📖 Zeitreise mit Funke zu Ende spielen ('+prog.story+' %)');
    if(prog.games<80) missing.push('🎮 Spiele ausprobieren ('+prog.games+' %)');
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
      <div style={{fontWeight:900, fontSize:19, color:'#78350f'}}>Probe-Lernkontrolle Geschichte</div>
      <div style={{fontSize:13, color:'#78350f', margin:'6px 0'}}>10 Aufgaben — alles von der Checkliste: Quellen und Darstellungen, Feuer, Altsteinzeit, Jungsteinzeit, Neolithische Revolution, Metallzeit und Kelten, am Schluss ein Arbeitsauftrag zum Schreiben. Am Ende gibt es eine Note.</div>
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
    var body = sec.kind==='qs' ? <TestQs key={si} sec={sec} onScore={onScore}/>
      : sec.kind==='auf' ? <AuftragTask key={si} t={sec.t} p={p} update={update} award={award} onScore={onScore}/>
      : <SortRound key={si} set={G_SORTS[sec.set]} n={sec.n} embedded={true} onFinish={onScore}/>;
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
          var pct = max ? tot/max : 0, grade = gGrade(pct), first = !attempts.length;
          award((first?50:0) + Math.round(pct*30));
          update(function(pp){ var t = Object.assign({unlocked:true, attempts:[]}, pp.test); t.attempts = (t.attempts||[]).concat([{date:today(), pct:pct, grade:grade, ts:Date.now()}]).slice(-20); return Object.assign({}, pp, {test:t}); });
          setPhase('result');
        }} style={BtnStyle(C1,'white',{width:'100%', padding:'12px', fontSize:15, marginTop:8})}>{si+1<secs.length?'Nächste Aufgabe ▶':'Arbeit abgeben 🏁'}</button>
      </div>}
    </div>;
  }
  var tot = scores.reduce(function(a,x){ return a+x.s; }, 0), max = scores.reduce(function(a,x){ return a+x.m; }, 0);
  var pct = max ? tot/max : 0, grade = gGrade(pct);
  return <div ref={topRef} data-test-result={grade}>
    <div style={card({textAlign:'center', background:grade<=2?'linear-gradient(135deg,#dcfce7,#bbf7d0)':grade<=3?'#fef9c3':'#ffedd5', border:'none'})}>
      <div style={{fontSize:52}}>{grade<=1?'🏆':grade<=2?'🌟':grade<=3?'👍':'💪'}</div>
      <div style={{fontWeight:900, fontSize:30, color:C2}}>Note {grade}</div>
      <div style={{fontSize:14, color:G700}}>{tot} von {max} Punkten ({Math.round(pct*100)} %)</div>
      <div style={{fontSize:13, color:G600, marginTop:6}}>{grade<=2 ? 'Wow, du bist bereit für die Lernkontrolle!' : grade<=3 ? 'Gut! Schau dir die schwächeren Aufgaben nochmal an.' : 'Kein Problem — dafür ist die Probe da. Übe die roten Bereiche und versuch es nochmal!'}</div>
    </div>
    <div style={card()}>
      {scores.map(function(x, k){ var r = x.m ? x.s/x.m : 0;
        return <div key={k} style={{display:'flex', alignItems:'center', gap:8, padding:'5px 0', borderBottom:k<scores.length-1?'1px solid '+G100:'none'}}>
          <span>{r>=0.85?'🟢':r>=0.6?'🟡':'🔴'}</span><span style={{flex:1, fontSize:12.5}}>{k+1}. {x.title}</span><b style={{fontSize:13}}>{x.s}/{x.m}</b></div>; })}
    </div>
    <button onClick={function(){ setPhase('intro'); }} style={BtnStyle(C1,'white',{width:'100%', padding:'12px', fontSize:14, marginBottom:8})}>Nochmal mit neuen Aufgaben</button>
    <button onClick={function(){ go('home'); }} style={BtnStyle(G100,G600,{width:'100%', padding:'10px'})}>Zur Geschichte-Startseite</button>
  </div>;
}

// ─── Rahmen ──────────────────────────────────────────────────────────────────
var TITLES = {home:'🏺 Geschichte', story:'📖 Zeitreise mit Funke', station:'📖 Zeitreise mit Funke',
  quiz:'🧠 Wissens-Check', cards:'🗂️ Lernkarten', games:'🎮 Spiele', game:'🎮 Spiele', tips:'💡 Merk-Tricks', vergleich:'⚖️ Drei Zeiten im Vergleich', auftraege:'✍️ Arbeitsaufträge', test:'🏆 Probe-Lernkontrolle'};
var BACK = {cards:'home', story:'home', station:'story', quiz:'home', games:'home', game:'games', tips:'home', test:'home', vergleich:'home', auftraege:'home'};
function notePct(pid, p){ try{ localStorage.setItem('ka_pct_geschichte_'+pid, String(gProgress(p).pct)); }catch(e){} }

function GeschichteApp({ player, onUpdateScore, onExit, initialView }){
  var pid = player && player.id;
  var [p, setP] = useState(null);
  var [view, setView] = useState({v: TITLES[initialView] ? initialView : 'home'});
  var [toast, setToast] = useState(null);
  var pRef = useRef(null), saveT = useRef(null), dirty = useRef(false), toastT = useRef(null);
  var meta = kaSubject('geschichte') || {};

  useEffect(function(){
    var alive = true;
    gLoad(pid).then(function(d){ if(alive){ pRef.current = d; setP(d); notePct(pid, d); } });
    function flush(){ if(dirty.current && pRef.current){ dirty.current=false; gSave(pid, pRef.current, true); } }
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
    saveT.current = setTimeout(function(){ if(dirty.current){ dirty.current=false; gSave(pid, pRef.current, false); } }, 1500);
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
  else if(view.v==='home') body = <GeschichteHome p={p} go={go}/>;
  else if(view.v==='story') body = <StoryMap p={p} go={go}/>;
  else if(view.v==='station'){ var st = G_STATIONS.filter(function(s){ return s.n===view.arg; })[0]; body = st ? <StationPlayer key={st.n} station={st} p={p} update={update} award={award} go={go}/> : null; }
  else if(view.v==='quiz') body = <QuizScreen p={p} update={update} award={award}/>;
  else if(view.v==='games') body = <GamesMenu p={p} go={go}/>;
  else if(view.v==='game') body = <GameScreen key={view.arg} id={view.arg} p={p} update={update} award={award}/>;
  else if(view.v==='cards') body = <CardsScreen p={p} update={update} award={award}/>;
  else if(view.v==='tips') body = <TipsScreen/>;
  else if(view.v==='vergleich') body = <VergleichScreen go={go}/>;
  else if(view.v==='auftraege') body = <AuftraegeScreen p={p} update={update} award={award}/>;
  else if(view.v==='test') body = <TestScreen p={p} update={update} award={award} go={go}/>;

  return <div data-geschichte-app="1" style={{maxWidth:480, margin:'0 auto', minHeight:'100vh', display:'flex', flexDirection:'column', background:'#fffdf8'}}>
    <style>{'@keyframes gePulse{0%,100%{transform:scale(1)}50%{transform:scale(1.025)}} .ge-pulse{animation:gePulse 1.6s ease-in-out infinite}'}</style>
    <div style={{background:'linear-gradient(135deg,'+C1+','+C2+')', padding:'12px 14px', display:'flex', alignItems:'center', gap:10, position:'sticky', top:0, zIndex:50}}>
      <button data-back="1" onClick={back} style={{background:'rgba(255,255,255,0.2)', border:'none', color:'white', padding:'5px 10px', borderRadius:8, cursor:'pointer', fontSize:14, touchAction:'manipulation'}}>←</button>
      <div style={{flex:1}}>
        <div style={{fontWeight:'bold', fontSize:15, color:'white'}}>{TITLES[view.v]||'Geschichte'}</div>
        <div style={{fontSize:10, color:'rgba(255,255,255,0.75)'}}>{meta.topic||'Geschichte'} · {player&&player.name}</div>
      </div>
      <div style={{fontSize:12, color:'white', fontWeight:'bold', position:'relative'}}>
        {player&&(player.total_score||0)} Pkt
        {toast&&<span style={{position:'absolute', right:0, top:18, background:GOLD, color:'white', borderRadius:10, padding:'2px 8px', fontSize:12, whiteSpace:'nowrap'}}>{toast} ⭐</span>}
      </div>
    </div>
    <div style={{flex:1, padding:'12px 10px 30px'}}>{body}</div>
  </div>;
}

export { GeschichteApp };

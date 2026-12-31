// Wiederholung & Geschichten: tägliche Wiederholung mit Töpfen (core/wdhplan.js)
// und Kurzgeschichten mit Fragen (core/wdh.js).
import { sbGet } from '../core/api.js';
import { HG, HW_POST, SB_URL } from '../core/config.js';
import { CREDIT, logWordEvent, lsGetRunsForPlayer, tallyAnswer } from '../core/leitner.js';
import { useEffect, useRef, useState } from '../core/react.js';
import { runScope } from '../core/scope.js';
import { G200, G400, G500, G700, G900, GR, RE } from '../core/theme.js';
import { speak } from '../core/tts.js';
import { DAY_CAP, STORIES, capPoints, emptyProgress, judge, shown, today } from '../core/wdh.js';
import {
  BOXES, NEW_PER_DAY, boxLists, isDue, isOpen, isSmall, judgeEntry, judgePast, mergeRecs, planToday, poolEntries, recordMiss, recordRight, recordWritten, solution, todayPlan, whenText,
} from '../core/wdhplan.js';
import { parseData } from '../core/words.js';

var C1 = '#0369a1', C2 = '#0c4a6e', GOLD = '#f59e0b', ORANGE = '#c2410c';
var LANGS = [['en', '🇬🇧', 'Englisch'], ['es', '🇪🇸', 'Spanisch']];

function card(extra){ return Object.assign({background:'white', borderRadius:14, border:'1px solid '+G200, padding:14, marginBottom:10}, extra||{}); }
function btn(bg, col, extra){ return Object.assign({background:bg, color:col, border:'none', borderRadius:12, padding:'11px 16px', fontSize:15, fontWeight:'bold', cursor:'pointer', touchAction:'manipulation'}, extra||{}); }
var INPUT = {width:'100%', boxSizing:'border-box', fontSize:17, padding:'11px 12px', borderRadius:10, border:'2px solid '+G200, marginBottom:8};
var NOAUTO = {autoComplete:'off', autoCorrect:'off', autoCapitalize:'off', spellCheck:false};

// ─── Speichern (localStorage + settings-Tabelle) ─────────────────────────────
function lsKey(pid){ return 'wdh_progress_'+pid; }
// Liefert {p, online}. Ist der Server nicht erreichbar, wird nur auf dem Gerät
// gespeichert — sonst überschriebe ein leerer Stand den Fortschritt von Wochen.
function load(pid){
  var local = null;
  try { local = JSON.parse(localStorage.getItem(lsKey(pid))||'null'); } catch(e){}
  return fetch(SB_URL+'/rest/v1/settings?key=eq.'+lsKey(pid)+'&select=value', {headers:HG, mode:'cors', credentials:'omit', cache:'no-store'}).then(function(r){
    if(!r.ok) throw new Error('HTTP '+r.status);
    return r.json();
  }).then(function(d){
    var remote = d && d[0] ? JSON.parse(d[0].value) : null;
    var best = (remote && (!local || (remote.ts||0) >= (local.ts||0))) ? remote : local;
    return {online:true, p:Object.assign(emptyProgress(), best||{}, {r:mergeRecs((remote||{}).r, (local||{}).r)})};
  }).catch(function(e){
    if(!local) throw e;
    return {online:false, p:Object.assign(emptyProgress(), local)};
  });
}
function save(pid, p, online){
  var data = Object.assign({}, p, {ts: Date.now()});
  try { localStorage.setItem(lsKey(pid), JSON.stringify(data)); } catch(e){}
  if(!online) return;
  // Ohne keepalive: das ist auf 64 KB begrenzt, der Stand wächst mit jedem Wort.
  fetch(SB_URL+'/rest/v1/settings', {
    method:'POST', headers:Object.assign({}, HW_POST, {'Prefer':'resolution=merge-duplicates,return=minimal'}),
    body:JSON.stringify({key:lsKey(pid), value:JSON.stringify(data), updated_at:new Date().toISOString()}),
    mode:'cors', credentials:'omit'
  }).catch(function(){});
}
// Nachschub aus dem Leiterspiel: Klasse-6-Wörter, die schon geübt wurden
// (Topf 6 zuerst, Topf 1 noch nicht).
function loadPool(pid, chapters){
  return Promise.all([sbGet('ls_progress', 'player_id=eq.'+pid+'&select=run_id,data'), lsGetRunsForPlayer(pid)]).then(function(res){
    var scopes = {}, words = {en:[], es:[]};
    (res[1]||[]).forEach(function(r){ scopes[r.id] = runScope(r, chapters||[]); });
    [6,5,4,3,2].forEach(function(pot){
      (res[0]||[]).forEach(function(row){
        var sc = scopes[row.run_id];
        if(!sc || sc.grade!==6 || !words[sc.language]) return;
        words[sc.language] = words[sc.language].concat((parseData(row.data).pots||{})[pot]||[]);
      });
    });
    return {en:poolEntries('en', words.en), es:poolEntries('es', words.es)};
  }).catch(function(){ return {en:[], es:[]}; });
}

function AccentKeys({ onKey }){
  return <div style={{display:'flex', gap:6, flexWrap:'wrap', marginBottom:8}}>
    {['á','é','í','ó','ú','ñ'].map(function(c){
      return <button key={c} type="button" onMouseDown={function(e){ e.preventDefault(); }} onClick={function(){ onKey(c); }}
        style={btn('#f3f4f6', G900, {padding:'6px 12px'})}>{c}</button>;
    })}
  </div>;
}

// ─── Tägliche Wiederholung ───────────────────────────────────────────────────
var PEEK_SEC = 5;
var NEAR = {artikel:'Fast! Achte auf den Artikel.', akzent:'Fast! Achte auf den Akzent.', tipp:'Fast! Nur ein kleiner Schreibfehler.'};

// Zeigt das Wort kurz; währenddessen gibt es kein Eingabefeld, abschreiben geht nicht.
function Peek({ e, lang, onHide }){
  var hide = useRef(onHide); hide.current = onHide;
  useEffect(function(){
    var t = setTimeout(function(){ hide.current(); }, PEEK_SEC*1000);
    return function(){ clearTimeout(t); };
  }, []);
  var past = e.w[2];
  return <div data-wdh-peek="1" style={{textAlign:'center', userSelect:'none', WebkitUserSelect:'none'}}>
    <div style={{fontSize:24, fontWeight:'bold', color:C1, margin:'4px 0'}}>{solution(e)}{past ? ' – '+shown(past) : ''}
      <button type="button" aria-label="Vorlesen" onClick={function(){ speak(solution(e)+(past?', '+shown(past):''), lang); }} style={btn('transparent', C1, {padding:'2px 8px'})}>🔊</button>
    </div>
    <div style={{fontSize:12.5, color:G500, marginBottom:10}}>Präg es dir ein. Gleich verschwindet es wieder.</div>
    <button type="button" data-wdh-hide="1" onClick={onHide} style={btn(C1, 'white', {width:'100%'})}>Verstecken und schreiben</button>
  </div>;
}

function VocabRound({ lang, p, pool, pid, update, award, onDone }){
  var [queue, setQueue] = useState(function(){
    var t = todayPlan(p, lang, pool, planToday());
    return t.due.concat(t.fresh);
  });
  var [a, setA] = useState('');
  var [b, setB] = useState('');
  var [peek, setPeek] = useState(false);
  var [hint, setHint] = useState('');
  var [res, setRes] = useState(null);     // {helped, text: wann wieder}, sobald richtig geschrieben
  var [stats, setStats] = useState({first:0, total:0, wrong:[]});
  var active = useRef('a');
  var first = useRef(null);
  var e = queue[0];
  useEffect(function(){ if(!res && !peek && first.current) first.current.focus(); }, [queue, res, peek]);

  if(!e) return <div data-wdh-done="1" style={card({textAlign:'center'})}>
    <div style={{fontSize:44}}>🎉</div>
    <div style={{fontSize:18, fontWeight:'bold', color:G900, margin:'6px 0'}}>Für heute geschafft!</div>
    <div style={{fontSize:14, color:G700}}>{stats.first} von {stats.total} ohne Hilfe richtig</div>
    {stats.wrong.length>0 && <div style={{textAlign:'left', marginTop:12, fontSize:13, color:G700}}>
      <b>Diese übst du noch:</b>
      {stats.wrong.map(function(x){ return <div key={x.key}>• {x.w[1]} = <b>{solution(x)}</b>{x.w[2] ? ' – '+shown(x.w[2]) : ''}</div>; })}
    </div>}
    <button onClick={onDone} style={btn(C1, 'white', {width:'100%', marginTop:14})}>Fertig</button>
  </div>;

  var de = e.w[1], past = e.w[2], day = planToday();
  var rec = (p.r||{})[e.key];
  var missed = isOpen(rec, day);
  var typed = past ? a+' / '+b : a;

  function miss(answer, verdict, small){
    if(missed){
      // Erst nur vertippt, dann doch nicht gewusst: ganz von vorn.
      if(!small && rec.s>0) update(function(x){ return recordMiss(x, e, day, false); });
      return;
    }
    update(function(x){ return recordMiss(x, e, day, small); });
    setStats(function(s){ return {first:s.first, total:s.total+1, wrong:s.wrong.concat([e])}; });
    logWordEvent(pid, 'wdh', null, solution(e), de, false, null, {answer:answer, verdict:verdict});
  }
  function show(){
    miss(a||b ? typed : '', 'shown', false);
    setA(''); setB(''); setHint(''); active.current = 'a'; setPeek(true);
  }
  function check(ev){
    ev.preventDefault();
    if(res || !a.trim() || (past && !b.trim())) return;   // unvollständig zählt nicht
    var ra = judgeEntry(a, e), rb = past ? judgePast(b, e) : 'ok';
    if(ra!=='ok' || rb!=='ok'){
      var small = isSmall(ra) && isSmall(rb);
      miss(typed, small ? 'typo' : null, small);
      tallyAnswer(false, false);
      var near = ra!=='no' && rb!=='no';
      setHint(near ? NEAR[ra!=='ok' ? ra : rb] : past && ra==='ok' ? 'Die Grundform stimmt, das simple past noch nicht.' : past && rb==='ok' ? 'Das simple past stimmt, die Grundform noch nicht.' : 'Noch nicht richtig.');
      return;
    }
    // Nach dem Ansehen zählt die Antwort weniger, aber sie ist auswendig geschrieben.
    tallyAnswer(true, false, missed ? CREDIT.pot2 : CREDIT.typed);
    if(missed){
      update(function(x){ return recordWritten(x, e, day); });
      setRes({helped:true, text:'Jetzt stimmt es. '+BOXES[rec.s].icon+' Kommt '+whenText(Object.assign({}, rec, {o:null}), day)+' wieder.'});
    } else {
      var after = recordRight(p, e, day).r[e.key];
      update(function(x){ return recordRight(x, e, day); });
      setStats(function(s){ return {first:s.first+1, total:s.total+1, wrong:s.wrong}; });
      logWordEvent(pid, 'wdh', null, solution(e), de, true, null, {answer:typed});
      award(1);
      setRes({helped:false, text:BOXES[after.s].icon+' '+(after.d ? 'Kommt '+whenText(after, day)+' wieder.' : 'Gelernt! Dieses Wort sitzt.')});
    }
    setHint('');
  }
  function next(){
    setQueue(function(q){ return q.slice(1); });
    setA(''); setB(''); setRes(null); setHint(''); active.current = 'a';
  }
  function key(c){ if(active.current==='b') setB(b+c); else setA(a+c); }

  return <div>
    <div style={{fontSize:12, color:G500, margin:'0 4px 6px', display:'flex', justifyContent:'space-between'}}>
      <span>Noch {queue.length} {queue.length===1?'Wort':'Wörter'}</span>
      <span data-wdh-box="1">{rec ? BOXES[rec.s].icon+' '+BOXES[rec.s].name : '✨ Neu'}</span>
    </div>
    <form onSubmit={check} style={card(res ? {borderColor:GR} : hint ? {borderColor:ORANGE} : {})}>
      <div data-wdh-clue="1" style={{fontSize:21, fontWeight:'bold', color:G900, marginBottom:12, textAlign:'center'}}>{de}</div>
      {peek ? <Peek key={e.key} e={e} lang={lang} onHide={function(){ setPeek(false); }}/> : <div>
        <input {...NOAUTO} ref={first} data-wdh-a="1" value={a} readOnly={!!res} onFocus={function(){ active.current='a'; }}
          onChange={function(ev){ setA(ev.target.value); }} style={INPUT}
          placeholder={lang==='es' ? 'auf Spanisch (Nomen mit Artikel)' : past ? 'Grundform' : 'auf Englisch'}/>
        {past && <input {...NOAUTO} data-wdh-b="1" value={b} readOnly={!!res} onFocus={function(){ active.current='b'; }}
          onChange={function(ev){ setB(ev.target.value); }} style={INPUT} placeholder="simple past (2. Form)"/>}
        {lang==='es' && !res && <AccentKeys onKey={key}/>}
        {hint && <div data-wdh-hint="1" style={{color:ORANGE, fontWeight:'bold', fontSize:14, marginBottom:8}}>{hint} Versuch es nochmal oder schau es dir an.</div>}
        {!res && <div style={{display:'flex', gap:8}}>
          <button type="submit" data-wdh-check="1" style={btn(C1, 'white', {flex:1})}>Prüfen</button>
          <button type="button" data-wdh-show="1" onClick={show} style={btn('#f3f4f6', G700, {flex:1})}>👁️ Anzeigen</button>
        </div>}
      </div>}
    </form>
    {res && <div data-wdh-result={res.helped?'written':'ok'} style={card({borderColor:GR})}>
      <div style={{fontWeight:'bold', color:GR}}>Richtig! ✅</div>
      <div style={{fontSize:19, color:G900, margin:'6px 0'}}>
        <b>{solution(e)}</b>{past ? <span> – <b>{shown(past)}</b></span> : null}
        <button type="button" aria-label="Vorlesen" onClick={function(){ speak(solution(e)+(past?', '+shown(past):''), lang); }} style={btn('transparent', C1, {padding:'2px 8px'})}>🔊</button>
      </div>
      <div style={{fontSize:13, color:G700, marginBottom:10}}>{res.text}</div>
      <button onClick={next} data-wdh-next="1" autoFocus style={btn(C1, 'white', {width:'100%'})}>Weiter</button>
    </div>}
  </div>;
}

// Die sechs Töpfe; Antippen zeigt die Wörter darin.
function Boxes({ p, lang }){
  var [open, setOpen] = useState(null);
  var lists = boxLists(p, lang), day = planToday();
  return <div>
    <div style={{fontSize:12, fontWeight:'bold', color:G500, margin:'14px 4px 6px', textTransform:'uppercase'}}>Deine Töpfe</div>
    <div style={{display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:8, marginBottom:10}}>
      {BOXES.map(function(b, i){
        var act = open===i;
        return <button key={i} data-wdh-pot={i} data-count={lists[i].length} onClick={function(){ setOpen(act?null:i); }}
          style={card({marginBottom:0, padding:'10px 4px', textAlign:'center', cursor:'pointer', touchAction:'manipulation', border:'2px solid '+(act?C1:G200)})}>
          <div style={{fontSize:22}}>{b.icon}</div>
          <div style={{fontSize:20, fontWeight:'bold', color:G900}}>{lists[i].length}</div>
          <div style={{fontSize:12, fontWeight:'bold', color:G700}}>{b.name}</div>
          <div style={{fontSize:10.5, color:G500}}>{b.sub}</div>
        </button>;
      })}
    </div>
    {open!==null && <div data-wdh-potlist={open} style={card()}>
      <div style={{fontWeight:'bold', fontSize:14, color:G900, marginBottom:6}}>{BOXES[open].icon} {BOXES[open].name}</div>
      {lists[open].length===0 && <div style={{fontSize:13, color:G500}}>Hier liegt noch kein Wort.</div>}
      {lists[open].map(function(x){
        // Was heute noch dran ist, steht nur auf Deutsch da, sonst wäre die Liste ein Spickzettel.
        var due = isDue(x.rec, day);
        return <div key={x.e.key} style={{display:'flex', gap:8, fontSize:13.5, padding:'5px 0', borderTop:'1px solid '+G200, color:G700}}>
          <span style={{flex:1}}>{x.e.w[1]}{due ? '' : <span> = <b style={{color:G900}}>{solution(x.e)}{x.e.w[2] ? ' – '+shown(x.e.w[2]) : ''}</b></span>}</span>
          <span style={{fontSize:12, color:due?ORANGE:G500, whiteSpace:'nowrap'}}>{whenText(x.rec, day)}</span>
        </div>;
      })}
    </div>}
  </div>;
}

// ─── Geschichte mit Fragen ───────────────────────────────────────────────────
function Question({ lang, nr, q, onAnswer }){
  var [picked, setPicked] = useState(null);
  var [text, setText] = useState('');
  var done = picked !== null;
  var ok = done && (q.o ? picked===q.a : judge(picked, q.t)==='ok');
  function answer(v){
    if(done) return;
    setPicked(v);
    onAnswer(q.o ? v===q.a : judge(v, q.t)==='ok');
  }
  return <div data-wdh-q={nr} data-state={done ? (ok?'ok':'bad') : 'open'} style={card(done ? {borderColor: ok?GR:RE} : {})}>
    <div style={{fontWeight:'bold', color:G900, fontSize:14.5, marginBottom:8}}>{nr}. {q.q}</div>
    {q.o ? q.o.map(function(o, i){
      var mark = done && i===q.a ? GR : done && i===picked ? RE : null;
      return <button key={i} data-opt={i} onClick={function(){ answer(i); }} disabled={done}
        style={btn(mark||'#f3f4f6', mark?'white':G900, {display:'block', width:'100%', textAlign:'left', marginBottom:6, fontWeight:'normal'})}>{o}</button>;
    }) : <form onSubmit={function(e){ e.preventDefault(); if(text.trim()) answer(text); }}>
      <input {...NOAUTO} data-q-input="1" value={text} readOnly={done} onChange={function(e){ setText(e.target.value); }} style={INPUT} placeholder="Antwort schreiben"/>
      {lang==='es' && !done && <AccentKeys onKey={function(c){ setText(text+c); }}/>}
      {!done && <button type="submit" data-q-check="1" style={btn(C1, 'white')}>Prüfen</button>}
      {done && !ok && <div style={{color:RE, fontSize:14}}>Richtig ist: <b>{shown(q.t)}</b></div>}
    </form>}
  </div>;
}

function Story({ lang, story, update, award, onDone }){
  var [open, setOpen] = useState({});
  var [marks, setMarks] = useState({});
  var [round, setRound] = useState(0);
  var n = Object.keys(marks).length;
  var right = Object.keys(marks).filter(function(k){ return marks[k]; }).length;

  function answered(i, ok){
    var m = Object.assign({}, marks); m[i] = ok; setMarks(m);
    tallyAnswer(ok, false, CREDIT.typed);
    var rightNow = Object.keys(m).filter(function(k){ return m[k]; }).length;
    var complete = Object.keys(m).length === story.q.length;
    update(function(x){
      if(!complete) return x;
      var st = Object.assign({}, x.st), old = st[story.id] || {best:0, runs:0};
      st[story.id] = {best:Math.max(old.best, rightNow), runs:old.runs+1};
      return Object.assign({}, x, {st:st});
    });
    // Punkte nur im ersten Durchgang, sonst wäre „Nochmal“ reines Abtippen.
    if(ok && round===0) award(1);
  }

  return <div>
    <div style={card()}>
      <div style={{fontSize:19, fontWeight:'bold', color:G900, marginBottom:4}}>{story.icon} {story.title}</div>
      <div style={{fontSize:12, color:G400, marginBottom:10}}>Tippe auf einen Satz, wenn du ihn auf Deutsch sehen willst.</div>
      {story.s.map(function(s, i){
        return <div key={i} style={{display:'flex', alignItems:'flex-start', gap:6, marginBottom:6}}>
          <div data-wdh-sentence={i} onClick={function(){ var o=Object.assign({},open); o[i]=!o[i]; setOpen(o); }} style={{flex:1, fontSize:16, lineHeight:1.45, color:G900, cursor:'pointer'}}>
            {s[0]}
            {open[i] && <div style={{fontSize:13, color:C1}}>{s[1]}</div>}
          </div>
          <button aria-label="Vorlesen" onClick={function(){ speak(s[0], lang); }} style={btn('transparent', C1, {padding:'0 4px'})}>🔊</button>
        </div>;
      })}
    </div>
    <div style={{fontSize:12, fontWeight:'bold', color:G500, margin:'14px 4px 6px', textTransform:'uppercase'}}>Fragen</div>
    {story.q.map(function(q, i){ return <Question key={round+'-'+i} lang={lang} nr={i+1} q={q} onAnswer={function(ok){ answered(i, ok); }}/>; })}
    {n===story.q.length && <div data-wdh-score="1" style={card({textAlign:'center'})}>
      <div style={{fontSize:17, fontWeight:'bold', color:G900}}>{right} von {n} richtig {right===n?'🌟':''}</div>
      <div style={{display:'flex', gap:8, marginTop:10}}>
        <button onClick={function(){ setMarks({}); setRound(round+1); window.scrollTo(0,0); }} style={btn('#f3f4f6', G900, {flex:1})}>Nochmal</button>
        <button onClick={onDone} style={btn(C1, 'white', {flex:1})}>Andere Geschichte</button>
      </div>
    </div>}
  </div>;
}

// ─── Rahmen ──────────────────────────────────────────────────────────────────
function WdhApp({ player, chapters, onUpdateScore, onExit }){
  var pid = player && player.id;
  var [p, setP] = useState(null);
  var [lang, setLang] = useState('en');
  var [view, setView] = useState({v:'home'});
  var [pool, setPool] = useState({en:[], es:[]});
  var [failed, setFailed] = useState(false);
  var [tries, setTries] = useState(0);
  var pRef = useRef(null);
  var online = useRef(false);

  useEffect(function(){
    var alive = true;
    setFailed(false);
    Promise.all([load(pid), loadPool(pid, chapters)]).then(function(d){
      if(!alive) return;
      online.current = d[0].online; pRef.current = d[0].p; setPool(d[1]); setP(d[0].p);
    }).catch(function(){ if(alive) setFailed(true); });
    return function(){ alive = false; };
  }, [pid, tries]);

  function update(fn){
    var old = pRef.current || emptyProgress();
    var next = fn(old);
    if(next === old) return;
    pRef.current = next; setP(next); save(pid, next, online.current);
  }
  function award(pts){
    var c = capPoints(pRef.current || emptyProgress(), pts);
    if(!c.give) return;
    update(function(){ return c.p; });
    onUpdateScore && onUpdateScore(c.give);
  }
  function go(v){ setView(v); window.scrollTo(0,0); }
  // Vor der Runde den Stand neu holen: vielleicht wurde inzwischen auf einem
  // anderen Gerät geübt.
  function startVocab(){
    setP(null); go({v:'vocab'}); setTries(function(n){ return n+1; });
  }

  var body = null;
  if(failed) body = <div style={card({textAlign:'center'})}>
    <div style={{fontSize:14, color:G700, marginBottom:10}}>Dein Stand konnte nicht geladen werden. Bist du online?</div>
    <button onClick={function(){ setTries(tries+1); }} style={btn(C1, 'white')}>Nochmal laden</button>
  </div>;
  else if(!p) body = <div style={{textAlign:'center', padding:40, color:G400}}>Lade …</div>;
  else if(view.v==='vocab') body = <VocabRound lang={lang} p={p} pool={pool[lang]} pid={pid} update={update} award={award} onDone={function(){ go({v:'home'}); }}/>;
  else if(view.v==='story') body = <Story key={view.id} lang={lang} story={STORIES[lang].find(function(s){ return s.id===view.id; })} update={update} award={award} onDone={function(){ go({v:'home'}); }}/>;
  else {
    var plan = todayPlan(p, lang, pool[lang], planToday());
    var nDue = plan.due.length, nNew = plan.fresh.length;
    var pts = p.day && p.day.d===today() ? p.day.pts : 0;
    body = <div>
      <div style={{display:'flex', gap:8, marginBottom:12}}>
        {LANGS.map(function(l){
          var act = lang===l[0];
          return <button key={l[0]} data-wdh-lang={l[0]} onClick={function(){ setLang(l[0]); }} style={btn(act?C1:'white', act?'white':G700, {flex:1, border:'2px solid '+(act?C1:G200)})}>{l[1]} {l[2]}</button>;
        })}
      </div>
      <button data-wdh-go="vocab" disabled={nDue+nNew===0} onClick={startVocab} style={card({width:'100%', textAlign:'left', cursor:nDue+nNew?'pointer':'default'})}>
        <div style={{fontSize:16, fontWeight:'bold', color:G900}}>✏️ Tägliche Wiederholung</div>
        <div data-wdh-today="1" style={{fontSize:13, color:nDue+nNew?C1:GR, fontWeight:'bold', margin:'3px 0'}}>{nDue+nNew===0 ? '✅ Für heute alles geschafft' : 'Heute: '+[nDue?nDue+' zu wiederholen':'', nNew?nNew+' neue':''].filter(Boolean).join(' + ')}</div>
        <div style={{fontSize:12, color:G500}}>Jeden Tag {NEW_PER_DAY} neue Wörter. Du kannst jederzeit aufhören und später weitermachen.</div>
      </button>
      <Boxes key={lang} p={p} lang={lang}/>
      <div style={{fontSize:12, fontWeight:'bold', color:G500, margin:'14px 4px 6px', textTransform:'uppercase'}}>Kurzgeschichten</div>
      {STORIES[lang].map(function(s){
        var st = p.st[s.id];
        return <button key={s.id} data-wdh-story={s.id} onClick={function(){ go({v:'story', id:s.id}); }} style={card({width:'100%', textAlign:'left', cursor:'pointer', display:'flex', alignItems:'center', gap:12})}>
          <span style={{fontSize:28}}>{s.icon}</span>
          <span style={{flex:1}}><b style={{fontSize:15, color:G900}}>{s.title}</b><div style={{fontSize:12, color:G500}}>{st ? 'Bestes Ergebnis: '+st.best+' von '+s.q.length : 'Lesen und '+s.q.length+' Fragen beantworten'}</div></span>
          {st && st.best===s.q.length && <span>🌟</span>}
        </button>;
      })}
      <div style={{fontSize:11.5, color:G400, textAlign:'center', marginTop:8}}>Heute: {pts} von {DAY_CAP} möglichen Punkten</div>
    </div>;
  }

  return <div data-wdh-app="1" style={{maxWidth:480, margin:'0 auto', minHeight:'100vh', background:'#f7fbfd'}}>
    <div style={{background:'linear-gradient(135deg,'+C1+','+C2+')', padding:'12px 14px', display:'flex', alignItems:'center', gap:10, position:'sticky', top:0, zIndex:50}}>
      <button data-back="1" onClick={function(){ if(view.v==='home') onExit(); else go({v:'home'}); }} style={{background:'rgba(255,255,255,0.2)', border:'none', color:'white', padding:'5px 10px', borderRadius:8, cursor:'pointer'}}>←</button>
      <div style={{flex:1, fontWeight:'bold', fontSize:15, color:'white'}}>📖 Wiederholung &amp; Geschichten</div>
      <div style={{fontSize:12, color:GOLD, fontWeight:'bold', background:'white', borderRadius:10, padding:'2px 8px'}}>{player&&(player.total_score||0)} Pkt</div>
    </div>
    <div style={{padding:'12px 10px 30px'}}>{body}</div>
  </div>;
}

export { WdhApp };

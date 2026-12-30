// Wiederholung & Geschichten: schwierige Vokabeln schreiben und Kurzgeschichten
// lesen mit Fragen dazu. Inhalte und Logik: core/wdh.js.
import { sbGet } from '../core/api.js';
import { HW_POST, SB_URL } from '../core/config.js';
import { CREDIT, logWordEvent, tallyAnswer } from '../core/leitner.js';
import { useEffect, useRef, useState } from '../core/react.js';
import { G200, G400, G500, G700, G900, GR, RE } from '../core/theme.js';
import { speak } from '../core/tts.js';
import {
  DAY_CAP, ROUND_N, STORIES, WORDS, capPoints, emptyProgress, judge, pickRound, recordWord, shown, sureCount, today, wordKey,
} from '../core/wdh.js';

var C1 = '#0369a1', C2 = '#0c4a6e', GOLD = '#f59e0b', ORANGE = '#c2410c';
var LANGS = [['en', '🇬🇧', 'Englisch'], ['es', '🇪🇸', 'Spanisch']];

function card(extra){ return Object.assign({background:'white', borderRadius:14, border:'1px solid '+G200, padding:14, marginBottom:10}, extra||{}); }
function btn(bg, col, extra){ return Object.assign({background:bg, color:col, border:'none', borderRadius:12, padding:'11px 16px', fontSize:15, fontWeight:'bold', cursor:'pointer', touchAction:'manipulation'}, extra||{}); }
var INPUT = {width:'100%', boxSizing:'border-box', fontSize:17, padding:'11px 12px', borderRadius:10, border:'2px solid '+G200, marginBottom:8};
var NOAUTO = {autoComplete:'off', autoCorrect:'off', autoCapitalize:'off', spellCheck:false};

// ─── Speichern (localStorage + settings-Tabelle, neuere ts gewinnt) ──────────
function lsKey(pid){ return 'wdh_progress_'+pid; }
function load(pid){
  var local = null;
  try { local = JSON.parse(localStorage.getItem(lsKey(pid))||'null'); } catch(e){}
  return sbGet('settings', 'key=eq.'+lsKey(pid)+'&select=value').then(function(d){
    var remote = null;
    if(Array.isArray(d) && d[0]){ try { remote = JSON.parse(d[0].value); } catch(e){} }
    var best = (remote && (!local || (remote.ts||0) >= (local.ts||0))) ? remote : local;
    return Object.assign(emptyProgress(), best || {});
  }).catch(function(){ return Object.assign(emptyProgress(), local || {}); });
}
function save(pid, p){
  var data = Object.assign({}, p, {ts: Date.now()});
  try { localStorage.setItem(lsKey(pid), JSON.stringify(data)); } catch(e){}
  fetch(SB_URL+'/rest/v1/settings', {
    method:'POST', headers:Object.assign({}, HW_POST, {'Prefer':'resolution=merge-duplicates,return=minimal'}),
    body:JSON.stringify({key:lsKey(pid), value:JSON.stringify(data), updated_at:new Date().toISOString()}),
    mode:'cors', credentials:'omit', keepalive:true
  }).catch(function(){});
}

function AccentKeys({ onKey }){
  return <div style={{display:'flex', gap:6, flexWrap:'wrap', marginBottom:8}}>
    {['á','é','í','ó','ú','ñ'].map(function(c){
      return <button key={c} type="button" onMouseDown={function(e){ e.preventDefault(); }} onClick={function(){ onKey(c); }}
        style={btn('#f3f4f6', G900, {padding:'6px 12px'})}>{c}</button>;
    })}
  </div>;
}

// ─── Vokabelrunde ────────────────────────────────────────────────────────────
function VocabRound({ lang, p, pid, update, award, onDone }){
  var [queue, setQueue] = useState(function(){ return pickRound(p, lang, ROUND_N).map(function(w){ return {w:w, again:false}; }); });
  var [a, setA] = useState('');
  var [b, setB] = useState('');
  var [res, setRes] = useState(null);
  var [stats, setStats] = useState({first:0, total:0, wrong:[]});
  var active = useRef('a');
  var first = useRef(null);
  var item = queue[0];
  useEffect(function(){ if(!res && first.current) first.current.focus(); }, [queue, res]);

  if(!item) return <div data-wdh-done="1" style={card({textAlign:'center'})}>
    <div style={{fontSize:44}}>🎉</div>
    <div style={{fontSize:18, fontWeight:'bold', color:G900, margin:'6px 0'}}>Runde geschafft!</div>
    <div style={{fontSize:14, color:G700}}>{stats.first} von {stats.total} gleich beim ersten Mal richtig</div>
    {stats.wrong.length>0 && <div style={{textAlign:'left', marginTop:12, fontSize:13, color:G700}}>
      <b>Diese übst du nochmal:</b>
      {stats.wrong.map(function(x){ return <div key={x[0]}>• {x[1]} = <b>{shown(x[0])}</b>{x[2] ? ' – '+shown(x[2]) : ''}</div>; })}
    </div>}
    <button onClick={onDone} style={btn(C1, 'white', {width:'100%', marginTop:14})}>Fertig</button>
  </div>;

  var word = item.w[0], de = item.w[1], past = item.w[2];

  function check(e){
    e.preventDefault();
    if(a.trim() || b.trim()) finish(false);   // leer abschicken zählt nicht
  }
  function finish(skip){
    if(res) return;
    var ra = skip ? 'no' : judge(a, word);
    var rb = past ? (skip ? 'no' : judge(b, past)) : 'ok';
    var ok = ra==='ok' && rb==='ok';
    var near = !ok && ra!=='no' && rb!=='no';
    setRes({ok:ok, near:near, ra:ra, rb:rb});
    if(!item.again){
      setStats(function(s){ return {first:s.first+(ok?1:0), total:s.total+1, wrong: ok ? s.wrong : s.wrong.concat([item.w])}; });
      update(function(x){ return recordWord(x, wordKey(lang, item.w), ok); });
      tallyAnswer(ok, skip, CREDIT.typed);
      logWordEvent(pid, 'wdh', null, shown(word), de, ok, null, {answer: past ? a+' / '+b : a});
      if(ok) award(1);
    }
  }
  function next(){
    setQueue(function(q){ return res.ok ? q.slice(1) : q.slice(1).concat([{w:item.w, again:true}]); });
    setA(''); setB(''); setRes(null); active.current = 'a';
  }
  function key(c){ if(active.current==='b') setB(b+c); else setA(a+c); }

  return <div>
    <div style={{fontSize:12, color:G500, margin:'0 4px 6px'}}>Noch {queue.length} {queue.length===1?'Wort':'Wörter'}{item.again?' · nochmal':''}</div>
    <form onSubmit={check} style={card()}>
      <div data-wdh-clue="1" style={{fontSize:21, fontWeight:'bold', color:G900, marginBottom:12, textAlign:'center'}}>{de}</div>
      <input {...NOAUTO} ref={first} data-wdh-a="1" value={a} readOnly={!!res} onFocus={function(){ active.current='a'; }}
        onChange={function(e){ setA(e.target.value); }} style={INPUT}
        placeholder={lang==='es' ? 'auf Spanisch (Nomen mit Artikel)' : past ? 'Grundform' : 'auf Englisch'}/>
      {past && <input {...NOAUTO} data-wdh-b="1" value={b} readOnly={!!res} onFocus={function(){ active.current='b'; }}
        onChange={function(e){ setB(e.target.value); }} style={INPUT} placeholder="simple past (2. Form)"/>}
      {lang==='es' && !res && <AccentKeys onKey={key}/>}
      {!res && <div style={{display:'flex', gap:8}}>
        <button type="submit" data-wdh-check="1" style={btn(C1, 'white', {flex:2})}>Prüfen</button>
        <button type="button" data-wdh-skip="1" onClick={function(){ finish(true); }} style={btn('#f3f4f6', G700, {flex:1, fontSize:13})}>Weiß nicht</button>
      </div>}
    </form>
    {res && <div data-wdh-result={res.ok?'ok':'bad'} style={card({borderColor:res.ok?GR:res.near?ORANGE:RE})}>
      <div style={{fontWeight:'bold', color:res.ok?GR:res.near?ORANGE:RE}}>
        {res.ok ? 'Richtig! ✅' : res.near ? (res.ra==='artikel' ? 'Fast! Achte auf den Artikel.' : 'Fast! Achte auf den Akzent.') : 'Noch nicht.'}
      </div>
      <div style={{fontSize:19, color:G900, margin:'6px 0'}}>
        <b>{shown(word)}</b>{past ? <span> – <b>{shown(past)}</b></span> : null}
        <button type="button" onClick={function(){ speak(shown(word)+(past?', '+shown(past):''), lang); }} style={btn('transparent', C1, {padding:'2px 8px'})}>🔊</button>
      </div>
      <button onClick={next} data-wdh-next="1" autoFocus style={btn(C1, 'white', {width:'100%'})}>Weiter</button>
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
function WdhApp({ player, onUpdateScore, onExit }){
  var pid = player && player.id;
  var [p, setP] = useState(null);
  var [lang, setLang] = useState('en');
  var [view, setView] = useState({v:'home'});
  var pRef = useRef(null);

  useEffect(function(){
    var alive = true;
    load(pid).then(function(d){ if(alive){ pRef.current = d; setP(d); } });
    return function(){ alive = false; };
  }, [pid]);

  function update(fn){
    var old = pRef.current || emptyProgress();
    var next = fn(old);
    if(next === old) return;
    pRef.current = next; setP(next); save(pid, next);
  }
  function award(pts){
    var c = capPoints(pRef.current || emptyProgress(), pts);
    if(!c.give) return;
    update(function(){ return c.p; });
    onUpdateScore && onUpdateScore(c.give);
  }
  function go(v){ setView(v); window.scrollTo(0,0); }

  var body = null;
  if(!p) body = <div style={{textAlign:'center', padding:40, color:G400}}>Lade …</div>;
  else if(view.v==='vocab') body = <VocabRound lang={lang} p={p} pid={pid} update={update} award={award} onDone={function(){ go({v:'home'}); }}/>;
  else if(view.v==='story') body = <Story key={view.id} lang={lang} story={STORIES[lang].find(function(s){ return s.id===view.id; })} update={update} award={award} onDone={function(){ go({v:'home'}); }}/>;
  else {
    var sure = sureCount(p, lang), total = WORDS[lang].length;
    var pts = p.day && p.day.d===today() ? p.day.pts : 0;
    body = <div>
      <div style={{display:'flex', gap:8, marginBottom:12}}>
        {LANGS.map(function(l){
          var act = lang===l[0];
          return <button key={l[0]} data-wdh-lang={l[0]} onClick={function(){ setLang(l[0]); }} style={btn(act?C1:'white', act?'white':G700, {flex:1, border:'2px solid '+(act?C1:G200)})}>{l[1]} {l[2]}</button>;
        })}
      </div>
      <button data-wdh-go="vocab" onClick={function(){ go({v:'vocab'}); }} style={card({width:'100%', textAlign:'left', cursor:'pointer'})}>
        <div style={{fontSize:16, fontWeight:'bold', color:G900}}>✏️ Schwierige Vokabeln</div>
        <div style={{fontSize:12.5, color:G500}}>{ROUND_N} Wörter pro Runde · {sure} von {total} sitzen sicher</div>
        <div style={{height:7, background:'#e5e7eb', borderRadius:4, marginTop:8}}><div style={{width:(sure/total*100)+'%', height:'100%', background:GR, borderRadius:4}}/></div>
      </button>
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

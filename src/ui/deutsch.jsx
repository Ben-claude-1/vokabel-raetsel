// Deutsch — Grammatik → Kommaregeln.
//
//   📘 Regeln          die fünf Regeln der Blätter mit Beispielen
//   📝 Arbeitsblätter  dieselben Aufgaben wie auf Papier (S. 11, 13, 15, 19–20):
//                      zwischen die Wörter tippen, Kommas setzen, prüfen
//   🔀 Mix             gemischte Runde, zuerst die Sätze, die noch nicht saßen
//   🤔 Welche Regel?   Satz mit Komma → passende Regel wählen
//   ✍️ Eigene Sätze    „Bilde drei Sätze …“ von den Blättern, mit Regel
// Inhalte und Logik: core/deutsch-komma.js.
import {
  K_EXTRA, K_ITEMS, K_RULES, K_SHEETS, DAY_CAP,
  capPoints, dLoad, dSave, emptyProgress, gradeSentence, kProgress, parseSentence, pickMix, plainText,
  recordItem, ruleById, ruleQuizPool, sheetById, today, whyText,
} from '../core/deutsch-komma.js';
import { kaSubject } from '../core/ka-meta.js';
import { useEffect, useRef, useState } from '../core/react.js';
import { G200, G400, G500, G700, G900, GR, RE } from '../core/theme.js';

var C1 = '#2563eb', C2 = '#1e3a8a', CL = '#eff6ff', CB = '#93c5fd', GOLD = '#f59e0b';
var MIX_N = 10;

function card(extra){ return Object.assign({background:'white', borderRadius:14, border:'1px solid '+G200, padding:14, marginBottom:10, boxShadow:'0 1px 4px rgba(0,0,0,0.05)'}, extra||{}); }
function tile(extra){ return Object.assign({display:'flex', alignItems:'center', gap:12, width:'100%', padding:'12px 14px', marginBottom:8, borderRadius:14, border:'1px solid '+G200, background:'white', cursor:'pointer', textAlign:'left', touchAction:'manipulation', boxShadow:'0 1px 4px rgba(0,0,0,0.06)'}, extra||{}); }
function btn(bg, col, extra){ return Object.assign({background:bg, color:col, border:'none', borderRadius:12, padding:'11px 16px', fontSize:15, fontWeight:'bold', cursor:'pointer', touchAction:'manipulation'}, extra||{}); }
function bar(pct, col){
  return <div style={{height:7, background:'#e5e7eb', borderRadius:4, overflow:'hidden', marginTop:5}}>
    <div style={{width:Math.max(0, Math.min(100, pct))+'%', height:'100%', background:col||C1, borderRadius:4}}/>
  </div>;
}
function notePct(pid, p){ try { localStorage.setItem('ka_pct_deutsch_'+pid, String(kProgress(p).pct)); } catch(e){} }

var TITLES = {home:'📘 Deutsch', komma:'Kommaregeln', rules:'📘 Die Regeln', sheets:'📝 Arbeitsblätter', sheet:'📝 Arbeitsblatt',
  mix:'🔀 Gemischte Runde', which:'🤔 Welche Regel?', own:'✍️ Eigene Sätze'};
var BACK = {komma:'home', rules:'komma', sheets:'komma', sheet:'sheets', mix:'komma', which:'komma', own:'komma'};

// ─── Startseite: Grammatik ───────────────────────────────────────────────────
function DeutschHome({ p, go }){
  var pr = kProgress(p);
  return <div>
    <div style={card({background:CL, borderColor:CB})}>
      <div style={{fontSize:13, color:C2, lineHeight:1.5}}>Hier übst du Deutsch-Grammatik mit den Aufgaben aus deinen Arbeitsblättern.</div>
    </div>
    <div style={{fontSize:12, fontWeight:'bold', color:G500, margin:'14px 4px 6px', textTransform:'uppercase', letterSpacing:0.5}}>Grammatik</div>
    <button data-d-go="komma" onClick={function(){ go('komma'); }} style={tile()}>
      <span style={{fontSize:30}}>✒️</span>
      <span style={{flex:1}}>
        <b style={{fontSize:15.5, color:G900}}>Kommaregeln</b>
        <div style={{fontSize:12, color:G500}}>Anreden, Angaben, Wortpaare, Teilsätze · {pr.solved}/{pr.total} Sätze geschafft</div>
        {bar(pr.pct)}
      </span>
    </button>
  </div>;
}

function KommaMenu({ p, go }){
  var pr = kProgress(p);
  var day = p.day && p.day.d===today() ? p.day.pts : 0;
  var items = [
    ['rules', '📘', 'Die Regeln', 'Alle Kommaregeln der Blätter mit Beispielen'],
    ['sheets', '📝', 'Arbeitsblätter', 'Aufgaben wie auf Papier plus Zusatzübungen mit neuen Sätzen'],
    ['mix', '🔀', 'Gemischte Runde', MIX_N+' Sätze durcheinander – zuerst die, die noch nicht saßen'],
    ['which', '🤔', 'Welche Regel?', 'Warum steht hier ein Komma? Die passende Regel finden'],
    ['own', '✍️', 'Eigene Sätze', 'Bilde selbst Sätze zu einer Regel'],
  ];
  return <div>
    <div style={card()}>
      <div style={{display:'flex', justifyContent:'space-between', fontSize:13, color:G700}}>
        <b>Fortschritt</b><span>{pr.solved} von {pr.total} Sätzen richtig</span>
      </div>
      {bar(pr.pct)}
      <div style={{fontSize:11.5, color:G400, marginTop:6}}>Heute: {day} von {DAY_CAP} möglichen Punkten</div>
    </div>
    {items.map(function(x){
      return <button key={x[0]} data-d-go={x[0]} onClick={function(){ go(x[0]); }} style={tile()}>
        <span style={{fontSize:26}}>{x[1]}</span>
        <span style={{flex:1}}><b style={{fontSize:15, color:G900}}>{x[2]}</b><div style={{fontSize:12, color:G500}}>{x[3]}</div></span>
      </button>;
    })}
  </div>;
}

// ─── Regeln ──────────────────────────────────────────────────────────────────
function RuleCard({ r }){
  return <div style={card()} data-rule={r.id}>
    <div style={{display:'flex', alignItems:'center', gap:8, marginBottom:6}}>
      <span style={{fontSize:22}}>{r.icon}</span>
      <b style={{flex:1, fontSize:15, color:C2}}>{r.n}. {r.title}</b>
      <span style={{fontSize:11, color:G400}}>{r.page}</span>
    </div>
    <div style={{background:'#fef3c7', border:'1px solid #fcd34d', borderRadius:10, padding:'8px 10px', fontSize:13.5, color:'#78350f', fontWeight:'bold', lineHeight:1.45}}>{r.box}</div>
    <div style={{fontSize:13, color:G700, lineHeight:1.5, margin:'8px 0'}}>{r.text}</div>
    {r.ex.map(function(e, i){
      return <div key={i} style={{fontSize:13.5, color:G900, padding:'4px 0 4px 10px', borderLeft:'3px solid '+CB, marginBottom:4}}>
        {e.split(/(\(,\)|,)/).map(function(part, j){
          if(part===',') return <b key={j} style={{color:RE, fontSize:16}}>,</b>;
          if(part==='(,)') return <b key={j} style={{color:G400, fontSize:15}}>(,)</b>;
          return <span key={j}>{part}</span>;
        })}
      </div>;
    })}
    <div style={{fontSize:12.5, color:C1, marginTop:6}}>💡 {r.tip}</div>
  </div>;
}
function RulesScreen(){
  return <div>{K_RULES.map(function(r){ return <RuleCard key={r.id} r={r}/>; })}
    <div style={{fontSize:12, color:G400, textAlign:'center', padding:'4px 10px'}}>Rotes Komma = muss stehen · graues (,) = darf stehen</div>
  </div>;
}

// ─── Satz mit Lücken (Kern aller Übungen) ────────────────────────────────────
// Zwischen zwei Wörtern liegt eine Tipp-Fläche; ein Tipp setzt/entfernt ein Komma.
var MARK_COL = {ok:GR, wrong:RE, miss:RE, optset:G500, opt:G400};
function SentenceTask({ item, onResult, showRule }){
  var words = parseSentence(item.t);
  var [set, setSet] = useState({});
  var [res, setRes] = useState(null);
  var [tries, setTries] = useState(0);
  function toggle(i){ if(res && res.ok) return; setRes(null); var n = Object.assign({}, set); if(n[i]) delete n[i]; else n[i] = true; setSet(n); }
  function check(){
    var r = gradeSentence(item.t, set);
    setRes(r); setTries(tries+1);
    onResult && onResult(r.ok, tries===0);
  }
  function showSolution(){
    var n = {}; words.forEach(function(x, i){ if(x.gap && x.sol==='req') n[i] = true; });
    setSet(n); setRes(Object.assign(gradeSentence(item.t, n), {shown:true}));
  }
  var rule = ruleById(item.rule);
  return <div data-sentence={item.id}>
    {showRule && rule && <div style={{fontSize:11.5, color:G400, marginBottom:4}}>{rule.icon} {rule.title} · {sheetById(item.sheet).extra ? 'Zusatzübung' : 'S. '+sheetById(item.sheet).page}</div>}
    <div style={card({fontSize:18, lineHeight:2.3, padding:'12px 10px', userSelect:'none', WebkitUserSelect:'none'})}>
      {words.map(function(x, i){
        var m = res ? res.marks[i] : '';
        var on = !!set[i];
        var label = on ? ',' : (m==='miss' ? ',' : (res && m==='opt' ? '(,)' : ''));
        var col = m ? MARK_COL[m] : C1;
        return <span key={i} style={{whiteSpace:'nowrap'}}>
          <span style={{fontStyle:x.it?'italic':'normal', color:G900}}>{x.w}</span>
          {x.sol==='fixed' && <span style={{color:G900}}>,</span>}
          {x.gap
            ? <button type="button" data-gap={i} data-on={on?'1':'0'} data-mark={m||''} onClick={function(){ toggle(i); }}
                aria-label={'Lücke '+(i+1)}
                style={{display:'inline-block', minWidth:22, height:30, margin:'0 1px', verticalAlign:'middle', padding:0,
                  border:'none', borderBottom:'2px dashed '+(res ? 'transparent' : CB), background:m==='miss'?'#fee2e2':m==='wrong'?'#fee2e2':m==='ok'?'#dcfce7':'transparent',
                  borderRadius:6, color:col, fontWeight:'bold', fontSize:22, lineHeight:'26px', cursor:'pointer', touchAction:'manipulation',
                  textDecoration:m==='wrong'?'line-through':'none'}}>{label}</button>
            : <span style={{display:'inline-block', width:6}}/>}
        </span>;
      })}
    </div>
    {!res && <div style={{fontSize:12, color:G400, margin:'-4px 4px 8px'}}>Tippe zwischen zwei Wörter, um ein Komma zu setzen. Gar kein Komma? Dann einfach prüfen.</div>}
    {res && <div data-result={res.ok?'ok':'bad'} style={card({background:res.ok?'#f0fdf4':'#fef2f2', borderColor:res.ok?'#86efac':'#fca5a5'})}>
      <div style={{fontWeight:'bold', color:res.ok?GR:RE, fontSize:15, marginBottom:4}}>
        {res.shown ? '👀 So ist es richtig' : res.ok ? '✅ Richtig!' : '❌ Noch nicht ganz – '+describe(res)}
      </div>
      <div style={{fontSize:13, color:G700, lineHeight:1.5}}>{whyText(item)}</div>
      {res.marks.indexOf('opt')>=0 || res.marks.indexOf('optset')>=0
        ? <div style={{fontSize:12, color:G500, marginTop:4}}>Grau (,) = Komma freiwillig, beides ist richtig.</div> : null}
    </div>}
    {res && !res.ok && !res.shown && <div style={{display:'flex', gap:8}}>
      <button data-d-retry="1" onClick={function(){ setRes(null); }} style={btn(C1, 'white', {flex:1})}>Nochmal versuchen</button>
      <button data-d-solution="1" onClick={showSolution} style={btn('white', C1, {flex:1, border:'1px solid '+CB})}>Lösung zeigen</button>
    </div>}
    {!res && <button data-d-check="1" onClick={check} style={btn(C1, 'white', {width:'100%'})}>Prüfen</button>}
  </div>;
}
function describe(r){
  var miss = r.marks.filter(function(m){ return m==='miss'; }).length;
  var wrong = r.marks.filter(function(m){ return m==='wrong'; }).length;
  var parts = [];
  if(miss) parts.push(miss===1 ? '1 Komma fehlt' : miss+' Kommas fehlen');
  if(wrong) parts.push(wrong===1 ? '1 Komma zu viel' : wrong+' Kommas zu viel');
  return parts.join(', ');
}

// Punkte: erster Versuch richtig → 3 (beim ersten Mal) bzw. 1; später richtig → 1.
function scoreFor(p, id, ok, first){
  if(!ok) return 0;
  var before = (p.it||{})[id];
  var firstSolve = !before || !before.ok;
  return first ? (firstSolve ? 3 : 1) : (firstSolve ? 1 : 0);
}
function useRecorder(update, award){
  return function(item, ok, first){
    var give = 0;
    update(function(p){
      var pts = scoreFor(p, item.id, ok, first);
      var np = recordItem(p, item.id, ok);
      var c = capPoints(np, pts); give = c.give;
      return c.p;
    });
    if(give) award(give);
  };
}

// ─── Arbeitsblätter ──────────────────────────────────────────────────────────
function SheetTile({ s, b, go }){
  var r = ruleById(s.rule);
  return <button data-sheet={s.id} onClick={function(){ go('sheet', s.id); }} style={tile()}>
    <span style={{fontSize:24}}>{s.extra ? '➕' : r.icon}</span>
    <span style={{flex:1}}>
      <b style={{fontSize:14.5, color:G900}}>{s.extra ? '' : 'S. '+s.page+' · '}{s.title}</b>
      <div style={{fontSize:12, color:G500}}>{b.ok} von {b.n} Sätzen richtig{b.ok===b.n?' ✅':''}</div>
      {bar(b.ok/b.n*100, b.ok===b.n?GR:C1)}
    </span>
  </button>;
}
function SheetsScreen({ p, go }){
  var pr = kProgress(p);
  return <div>
    <div style={{fontSize:12.5, color:G500, margin:'0 4px 10px', lineHeight:1.45}}>Genau die Sätze aus deinen Blättern „Kommata“. Erst die Regel lesen, dann die Kommas setzen.</div>
    {K_SHEETS.map(function(s){ return <SheetTile key={s.id} s={s} b={pr.bySheet[s.id]} go={go}/>; })}
    <div style={{fontSize:12, fontWeight:'bold', color:G500, margin:'16px 4px 4px', textTransform:'uppercase', letterSpacing:0.5}}>Zusatzübungen</div>
    <div style={{fontSize:12.5, color:G500, margin:'0 4px 10px', lineHeight:1.45}}>Neue Sätze zu denselben Regeln – damit du nicht nur die bekannten Sätze übst.</div>
    {K_EXTRA.map(function(s){ return <SheetTile key={s.id} s={s} b={pr.bySheet[s.id]} go={go}/>; })}
  </div>;
}
function SheetScreen({ id, p, update, award }){
  var s = sheetById(id);
  var items = K_ITEMS.filter(function(it){ return it.sheet===id; });
  var firstOpen = 0;
  for(var i=0;i<items.length;i++){ if(!((p.it||{})[items[i].id]||{}).ok){ firstOpen = i; break; } }
  var [idx, setIdx] = useState(firstOpen);
  var [showRule, setShowRule] = useState(false);
  var [done, setDone] = useState(false);
  var rec = useRecorder(update, award);
  var item = items[idx];
  var rule = ruleById(s.rule);
  return <div>
    <div style={{display:'flex', flexWrap:'wrap', gap:5, marginBottom:10}}>
      {items.map(function(it, i){
        var st = (p.it||{})[it.id];
        var bg = i===idx ? C1 : st && st.ok ? '#dcfce7' : st ? '#fee2e2' : 'white';
        return <button key={it.id} data-nr={i+1} onClick={function(){ setIdx(i); setDone(false); }}
          style={{width:30, height:30, borderRadius:8, border:'1px solid '+(i===idx?C1:G200), background:bg, color:i===idx?'white':G700, fontSize:12.5, fontWeight:'bold', cursor:'pointer', padding:0, touchAction:'manipulation'}}>{i+1}</button>;
      })}
    </div>
    <div style={{display:'flex', alignItems:'center', gap:8, marginBottom:8}}>
      <b style={{flex:1, color:C2, fontSize:14}}>{s.task} · Satz {idx+1} von {items.length}</b>
      <button data-d-rule="1" onClick={function(){ setShowRule(!showRule); }} style={btn(showRule?C1:'white', showRule?'white':C1, {padding:'5px 10px', fontSize:12.5, border:'1px solid '+CB})}>{rule.icon} Regel</button>
    </div>
    {showRule && <RuleCard r={rule}/>}
    <SentenceTask key={item.id} item={item} onResult={function(ok, first){ rec(item, ok, first); if(ok) setDone(true); }}/>
    {done && <button data-d-next="1" onClick={function(){ setDone(false); setIdx((idx+1) % items.length); window.scrollTo(0,0); }}
      style={btn(GR, 'white', {width:'100%', marginTop:8})}>{idx+1<items.length ? 'Nächster Satz →' : 'Von vorn beginnen ↺'}</button>}
    {!done && <button data-d-skip="1" onClick={function(){ setIdx((idx+1) % items.length); }} style={btn('transparent', G500, {width:'100%', marginTop:6, fontSize:13, fontWeight:'normal'})}>Satz überspringen →</button>}
  </div>;
}

// ─── Gemischte Runde ─────────────────────────────────────────────────────────
function MixScreen({ p, update, award }){
  var [round, setRound] = useState(function(){ return pickMix(p, MIX_N); });
  var [idx, setIdx] = useState(0);
  var [answered, setAnswered] = useState(false);
  var [score, setScore] = useState({ok:0, n:0});
  var rec = useRecorder(update, award);
  if(idx>=round.length){
    return <div style={card({textAlign:'center'})} data-mix-done="1">
      <div style={{fontSize:40}}>{score.ok===score.n ? '🏆' : score.ok>=score.n*0.7 ? '🎉' : '💪'}</div>
      <div style={{fontSize:17, fontWeight:'bold', color:G900, margin:'6px 0'}}>{score.ok} von {score.n} beim ersten Versuch richtig</div>
      <div style={{fontSize:13, color:G500, marginBottom:12}}>Was nicht saß, kommt in der nächsten Runde zuerst dran.</div>
      <button onClick={function(){ setRound(pickMix(p, MIX_N)); setIdx(0); setScore({ok:0, n:0}); setAnswered(false); }} style={btn(C1, 'white', {width:'100%'})}>Neue Runde</button>
    </div>;
  }
  var item = round[idx];
  return <div>
    <div style={{fontSize:12.5, color:G500, marginBottom:4}}>Satz {idx+1} von {round.length} · {score.ok} richtig</div>
    {bar(idx/round.length*100)}
    <div style={{height:10}}/>
    <SentenceTask key={item.id+idx} item={item} showRule={true} onResult={function(ok, first){
      rec(item, ok, first);
      if(first) setScore({ok:score.ok+(ok?1:0), n:score.n+1});
      if(ok) setAnswered(true);
    }}/>
    {answered && <button data-d-next="1" onClick={function(){ setAnswered(false); setIdx(idx+1); window.scrollTo(0,0); }} style={btn(GR, 'white', {width:'100%', marginTop:8})}>Weiter →</button>}
    {!answered && <button onClick={function(){ if(score.n<idx+1) setScore({ok:score.ok, n:score.n+1}); setIdx(idx+1); }} style={btn('transparent', G500, {width:'100%', marginTop:6, fontSize:13, fontWeight:'normal'})}>Überspringen →</button>}
  </div>;
}

// ─── Welche Regel? ───────────────────────────────────────────────────────────
function newWhich(){ var pool = ruleQuizPool(); return pool[Math.floor(Math.random()*pool.length)]; }
function WhichScreen({ p, update, award }){
  var [item, setItem] = useState(newWhich);
  var [pick, setPick] = useState(null);
  var opts = K_RULES.filter(function(r){ return r.id!=='kein'; });
  function choose(id){
    if(pick) return;
    setPick(id);
    var ok = id===item.rule, give = 0;
    update(function(pp){
      var rq = Object.assign({n:0, ok:0}, pp.rq||{});
      var np = Object.assign({}, pp, {rq:{n:rq.n+1, ok:rq.ok+(ok?1:0)}});
      var c = capPoints(np, ok ? 1 : 0); give = c.give; return c.p;
    });
    if(give) award(give);
  }
  return <div>
    <div style={{fontSize:13, color:G500, marginBottom:8}}>Nach welcher Regel stehen die Kommas in diesem Satz?</div>
    <div style={card({fontSize:17, lineHeight:1.6, color:G900})} data-which={item.id}>{plainText(item.t, true)}</div>
    {opts.map(function(r){
      var st = !pick ? '' : r.id===item.rule ? 'ok' : r.id===pick ? 'bad' : '';
      return <button key={r.id} data-which-opt={r.id} onClick={function(){ choose(r.id); }}
        style={tile({background:st==='ok'?'#dcfce7':st==='bad'?'#fee2e2':'white', borderColor:st==='ok'?GR:st==='bad'?RE:G200})}>
        <span style={{fontSize:22}}>{r.icon}</span><b style={{fontSize:14, color:G900}}>{r.title}</b>
      </button>;
    })}
    {pick && <div style={card({background:CL, borderColor:CB, fontSize:13, color:C2, lineHeight:1.5})}>{pick===item.rule ? '✅ Genau! ' : '❌ Das war: '+ruleById(item.rule).title+'. '}{whyText(item)}</div>}
    {pick && <button data-d-next="1" onClick={function(){ setItem(newWhich()); setPick(null); }} style={btn(C1, 'white', {width:'100%'})}>Nächster Satz →</button>}
    <div style={{fontSize:11.5, color:G400, textAlign:'center', marginTop:10}}>Bisher {(p.rq||{}).ok||0} von {(p.rq||{}).n||0} richtig</div>
  </div>;
}

// ─── Eigene Sätze ────────────────────────────────────────────────────────────
// Wie auf den Blättern („Bilde drei Sätze …“). Wird nicht automatisch bewertet;
// die Sätze bleiben gespeichert, damit Mama/Papa draufschauen können.
function OwnScreen({ p, update, award }){
  var [rule, setRule] = useState('anrede');
  var [text, setText] = useState('');
  var own = (p.own||[]).slice().reverse();
  function save(){
    var t = text.trim(); if(t.length<8) return;
    var give = 0;
    update(function(pp){
      var todays = (pp.own||[]).filter(function(o){ return o.d===today(); }).length;
      var np = Object.assign({}, pp, {own:(pp.own||[]).concat([{rule:rule, text:t, d:today()}]).slice(-60)});
      var c = capPoints(np, todays<5 ? 2 : 0); give = c.give; return c.p;
    });
    if(give) award(give);
    setText('');
  }
  var r = ruleById(rule);
  return <div>
    <div style={{fontSize:13, color:G500, marginBottom:8, lineHeight:1.45}}>Bilde einen Satz, in dem du die Regel anwendest – genau wie auf dem Arbeitsblatt.</div>
    <div style={{display:'flex', flexWrap:'wrap', gap:6, marginBottom:8}}>
      {K_RULES.filter(function(x){ return x.id!=='kein'; }).map(function(x){
        return <button key={x.id} data-own-rule={x.id} onClick={function(){ setRule(x.id); }}
          style={btn(rule===x.id?C1:'white', rule===x.id?'white':C1, {padding:'6px 10px', fontSize:12.5, border:'1px solid '+CB})}>{x.icon} {x.title.split(' ')[0]}</button>;
      })}
    </div>
    <div style={card({background:'#fef3c7', borderColor:'#fcd34d', fontSize:13, color:'#78350f'})}>{r.box}<div style={{marginTop:4, fontWeight:'normal', color:G700}}>Beispiel: {r.ex[0]}</div></div>
    <textarea data-own-input="1" value={text} onChange={function(e){ setText(e.target.value); }} rows={3} placeholder="Dein Satz …"
      style={{width:'100%', boxSizing:'border-box', fontSize:16, padding:10, borderRadius:12, border:'1px solid '+CB, fontFamily:'inherit'}}/>
    <button data-own-save="1" onClick={save} disabled={text.trim().length<8} style={btn(text.trim().length<8?'#cbd5e1':C1, 'white', {width:'100%', marginTop:6})}>Speichern</button>
    <div style={{fontSize:11.5, color:G400, margin:'6px 4px 12px'}}>Tipp: Lies deinen Satz laut. Prüfe: Hat jeder Teilsatz ein eigenes Verb? Wird jemand angesprochen?</div>
    {own.length>0 && <div style={{fontSize:12, fontWeight:'bold', color:G500, margin:'4px 4px 6px'}}>Deine Sätze</div>}
    {own.map(function(o, i){
      var rr = ruleById(o.rule);
      return <div key={i} style={card({padding:'8px 12px'})}><div style={{fontSize:14.5, color:G900}}>{o.text}</div><div style={{fontSize:11, color:G400}}>{rr?rr.icon+' '+rr.title:''} · {o.d}</div></div>;
    })}
  </div>;
}

// ─── Rahmen ──────────────────────────────────────────────────────────────────
function DeutschApp({ player, onUpdateScore, onExit }){
  var pid = player && player.id;
  var [p, setP] = useState(null);
  var [view, setView] = useState({v:'home'});
  var [toast, setToast] = useState(null);
  var pRef = useRef(null), saveT = useRef(null), dirty = useRef(false), toastT = useRef(null);
  var meta = kaSubject('deutsch') || {};

  useEffect(function(){
    var alive = true;
    dLoad(pid).then(function(d){ if(alive){ pRef.current = d; setP(d); notePct(pid, d); } });
    function flush(){ if(dirty.current && pRef.current){ dirty.current=false; dSave(pid, pRef.current, true); } }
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
    saveT.current = setTimeout(function(){ if(dirty.current){ dirty.current=false; dSave(pid, pRef.current, false); } }, 1500);
  }
  function award(pts){
    if(!pts || pts<0) return;
    onUpdateScore && onUpdateScore(pts);
    setToast('+'+pts); clearTimeout(toastT.current); toastT.current = setTimeout(function(){ setToast(null); }, 1200);
  }
  function go(v, arg){ setView({v:v, arg:arg}); window.scrollTo(0,0); }
  function back(){ if(view.v==='home') onExit(); else go(BACK[view.v]||'home'); }

  var body = null;
  if(!p) body = <div style={{textAlign:'center', padding:40, color:G400}}>Lade …</div>;
  else if(view.v==='home') body = <DeutschHome p={p} go={go}/>;
  else if(view.v==='komma') body = <KommaMenu p={p} go={go}/>;
  else if(view.v==='rules') body = <RulesScreen/>;
  else if(view.v==='sheets') body = <SheetsScreen p={p} go={go}/>;
  else if(view.v==='sheet') body = <SheetScreen key={view.arg} id={view.arg} p={p} update={update} award={award}/>;
  else if(view.v==='mix') body = <MixScreen p={p} update={update} award={award}/>;
  else if(view.v==='which') body = <WhichScreen p={p} update={update} award={award}/>;
  else if(view.v==='own') body = <OwnScreen p={p} update={update} award={award}/>;

  return <div data-deutsch-app="1" style={{maxWidth:480, margin:'0 auto', minHeight:'100vh', display:'flex', flexDirection:'column', background:'#f8fbff'}}>
    <div style={{background:'linear-gradient(135deg,'+C1+','+C2+')', padding:'12px 14px', display:'flex', alignItems:'center', gap:10, position:'sticky', top:0, zIndex:50}}>
      <button data-back="1" onClick={back} style={{background:'rgba(255,255,255,0.2)', border:'none', color:'white', padding:'5px 10px', borderRadius:8, cursor:'pointer', fontSize:14, touchAction:'manipulation'}}>←</button>
      <div style={{flex:1}}>
        <div style={{fontWeight:'bold', fontSize:15, color:'white'}}>{TITLES[view.v]||'Deutsch'}</div>
        <div style={{fontSize:10, color:'rgba(255,255,255,0.75)'}}>{meta.topic||'Grammatik'} · {player&&player.name}</div>
      </div>
      <div style={{fontSize:12, color:'white', fontWeight:'bold', position:'relative'}}>
        {player&&(player.total_score||0)} Pkt
        {toast&&<span style={{position:'absolute', right:0, top:18, background:GOLD, color:'white', borderRadius:10, padding:'2px 8px', fontSize:12, whiteSpace:'nowrap'}}>{toast} ⭐</span>}
      </div>
    </div>
    <div style={{flex:1, padding:'12px 10px 30px'}}>{body}</div>
  </div>;
}

export { DeutschApp };

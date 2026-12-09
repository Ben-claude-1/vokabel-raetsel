// Geschichte — „Arbeitsaufträge üben“: die Aufgaben von den Blättern, so wie sie
// in der Lernkontrolle stehen könnten. Inhalte: core/geschichte-auftraege.js.
import { G_AUFTRAEGE, G_OPS, G_SHEETS, aufDone, aufKeywordHits } from '../core/geschichte-auftraege.js';
import { gNorm } from '../core/geschichte.js';
import { useEffect, useState } from '../core/react.js';
import { speakLong, ttsSupported } from '../core/tts.js';
import { BtnStyle, G100, G200, G400, G500, G600, G700, G900, GR } from '../core/theme.js';

var C1 = '#b45309', C2 = '#78350f', CL = '#fffbeb', CB = '#fcd34d';
function card(extra){ return Object.assign({background:'white', borderRadius:14, border:'1px solid '+G200, padding:14, marginBottom:10, boxShadow:'0 1px 4px rgba(0,0,0,0.05)'}, extra||{}); }
function today(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function speakable(t){
  return String(t).replace(/v\. ?Chr\./g,' vor Christus').replace(/z\. ?B\./g,'zum Beispiel').replace(/ca\./g,'circa')
    .replace(/\(M(\d), Z\. (\d+)\)/g,'').replace(/\(([MQ]\d)\)/g,'').replace(/(\d) (\d{3})(?!\d)/g,'$1$2')
    .replace(/(\d+) ?: ?(\d+)/g,'$1 zu $2').replace(/[→↔]/g,', ').replace(/[+]/g,' plus ');
}

// Eigener kleiner Vorlese-Knopf (der aus geschichte.jsx ist nicht exportiert).
var stopActive = null;
function Speak({ text, label }){
  var [on, setOn] = useState(false);
  if(!ttsSupported() || !text) return null;
  function click(e){
    e.stopPropagation();
    if(on){ if(stopActive) stopActive(); return; }
    if(stopActive) stopActive();
    var cancel = speakLong(speakable(text), {onEnd:function(){ setOn(false); if(stopActive===self) stopActive=null; }});
    var self = function(){ if(cancel) cancel(); setOn(false); stopActive = null; };
    stopActive = self; setOn(true);
  }
  return <button type="button" data-read={on?'on':'off'} onClick={click}
    style={{border:'1px solid '+(on?C1:CB), background:on?C1:'white', color:on?'white':C1, borderRadius:16, padding:label?'4px 10px':'3px 8px',
      fontSize:label?12.5:14, cursor:'pointer', touchAction:'manipulation', flexShrink:0, fontWeight:'bold'}}>
    {on ? '⏹' : '🔊'}{label ? ' '+(on ? 'Stopp' : label) : ''}</button>;
}

function OpBox({ op }){
  var o = G_OPS[op]; if(!o) return null;
  return <div data-op={op} style={{background:'#eef2ff', border:'1px solid #c7d2fe', borderRadius:12, padding:'10px 12px', marginBottom:10}}>
    <div style={{fontSize:12, color:'#4338ca', fontWeight:'bold', marginBottom:3}}>🔑 Operator: „{o.label}“</div>
    <div style={{fontSize:13, color:'#312e81', lineHeight:1.45}}>{o.was}</div>
    <div style={{fontSize:12.5, color:'#4338ca', lineHeight:1.45, marginTop:4}}><b>So geht’s:</b> {o.wie}</div>
  </div>;
}

function OpsCheat(){
  var [open, setOpen] = useState(false);
  return <div style={card({background:'#eef2ff', border:'1px solid #c7d2fe'})}>
    <button data-ops-toggle="1" onClick={function(){ setOpen(!open); }} style={{display:'flex', alignItems:'center', gap:8, width:'100%', background:'none', border:'none', padding:0, cursor:'pointer', textAlign:'left'}}>
      <span style={{fontSize:22}}>🔑</span>
      <div style={{flex:1}}><div style={{fontWeight:'bold', fontSize:13.5, color:'#312e81'}}>Operatoren-Spickzettel</div>
        <div style={{fontSize:11.5, color:'#4338ca'}}>Was heißt „erkläre“, „erläutere“, „beurteile“ …?</div></div>
      <span style={{color:'#4338ca'}}>{open?'▲':'▼'}</span>
    </button>
    {open&&<div style={{marginTop:8}}>{Object.keys(G_OPS).map(function(k){
      var o = G_OPS[k];
      return <div key={k} style={{fontSize:12.5, color:'#312e81', lineHeight:1.4, padding:'6px 0', borderTop:'1px solid #c7d2fe'}}>
        <b>{o.label}:</b> {o.was}</div>;
    })}</div>}
  </div>;
}

function AuftragList({ p, onPick, result }){
  var a = p.auf || {};
  return <div>
    <div style={card({background:CL, border:'1px solid '+CB})}>
      <div style={{fontSize:13, color:C2, lineHeight:1.5}}>Das sind die <b>Arbeitsaufträge von deinen Blättern</b>. Genau so können sie in der Lernkontrolle stehen.
        Überleg erst selbst (Stichpunkte reichen), dann vergleichst du mit den Punkten, die in die Antwort gehören.</div>
      <div style={{fontSize:12, color:C1, marginTop:6, fontWeight:'bold'}}>{aufDone(p)} von {G_AUFTRAEGE.length} Aufträgen geübt</div>
    </div>
    {result&&<div data-auf-result="1" style={card({background:'#f0fdf4', border:'1px solid #86efac', fontSize:13, color:'#166534'})}>{result}</div>}
    <OpsCheat/>
    {G_SHEETS.map(function(sh){
      var list = G_AUFTRAEGE.filter(function(t){ return t.sheet===sh.id; });
      return <div key={sh.id} style={{marginBottom:10}}>
        <div style={{fontSize:12.5, fontWeight:'bold', color:C2, margin:'10px 4px 6px'}}>{sh.icon} {sh.label}{sh.sub&&<span style={{fontWeight:'normal', color:G500}}> · {sh.sub}</span>}</div>
        {list.map(function(t){
          var s = a[t.id];
          var done = s && s.n>0;
          return <button key={t.id} data-auftrag={t.id} onClick={function(){ onPick(t.id); }}
            style={{display:'flex', alignItems:'center', gap:10, width:'100%', padding:'10px 12px', marginBottom:7, borderRadius:12,
              border:'1px solid '+(done?'#86efac':G200), background:done?'#f0fdf4':'white', cursor:'pointer', textAlign:'left', touchAction:'manipulation'}}>
            <span style={{fontSize:11, fontWeight:'bold', color:'white', background:done?GR:C1, borderRadius:8, padding:'3px 7px', flexShrink:0}}>{G_OPS[t.op].label}</span>
            <div style={{flex:1, fontSize:12.5, color:G900, lineHeight:1.35}}>{t.task}
              {done&&<div style={{fontSize:11, color:'#166534', marginTop:2}}>✓ geübt · beste Runde {s.best}/{t.pts.length} Punkte</div>}
            </div>
            <span style={{color:G400}}>›</span>
          </button>;
        })}
      </div>;
    })}
  </div>;
}

function AuftragTask({ t, p, update, award, onDone, onScore }){
  var prev = (p.auf||{})[t.id] || {};
  var [txt, setTxt] = useState(prev.txt || '');
  var [phase, setPhase] = useState('write');
  var [hint, setHint] = useState(false);
  var [auto, setAuto] = useState([]);
  var [ticks, setTicks] = useState([]);
  var sheet = G_SHEETS.filter(function(s){ return s.id===t.sheet; })[0] || {};

  function compare(){
    var hits = aufKeywordHits(txt, t.pts, gNorm);
    setAuto(hits); setTicks(hits.slice()); setPhase('check');
    update(function(q){ var a = Object.assign({}, q.auf||{}); a[t.id] = Object.assign({}, a[t.id]||{}, {txt:txt.slice(0,1500)}); return Object.assign({}, q, {auf:a}); });
    setTimeout(function(){ var el = document.querySelector('[data-auf-check]'); if(el && el.scrollIntoView) el.scrollIntoView({behavior:'smooth', block:'start'}); }, 50);
  }
  function toggle(i){ setTicks(function(x){ var y = x.slice(); y[i] = !y[i]; return y; }); }
  function finish(){
    var got = ticks.filter(Boolean).length, all = t.pts.length;
    if(onScore){ setPhase('done'); onScore(got, all); return; }
    var first = prev.day !== today();
    var pts = first ? got + (got===all ? 2 : 0) : 0;
    update(function(q){
      var a = Object.assign({}, q.auf||{});
      var s = Object.assign({n:0, best:0}, a[t.id]||{});
      s.n++; s.best = Math.max(s.best||0, got); s.day = today(); s.ts = Date.now(); s.txt = txt.slice(0,1500);
      a[t.id] = s; return Object.assign({}, q, {auf:a});
    });
    if(pts) award(pts);
    onDone((got===all ? '🌟 Alles drin! ' : got>=all/2 ? '👍 Gut! ' : '💪 Weiter üben! ')+got+' von '+all+' Punkten'+(pts ? ' · +'+pts+' ⭐' : ' · Punkte gibt es für diesen Auftrag einmal am Tag')+'.');
  }

  var got = ticks.filter(Boolean).length;
  return <div data-auftrag-task={t.id}>
    <div style={card({background:CL, border:'1px solid '+CB})}>
      <div style={{fontSize:11.5, color:C1, marginBottom:6}}>📄 {sheet.label}</div>
      <div style={{display:'flex', gap:8, alignItems:'flex-start'}}>
        <div style={{flex:1, fontSize:15, fontWeight:'bold', color:C2, lineHeight:1.4}}>{t.task}</div>
        <Speak text={t.task}/>
      </div>
    </div>
    <OpBox op={t.op}/>
    {t.hint&&<div style={{marginBottom:10}}>
      {hint ? <div data-auf-hint="1" style={{fontSize:12.5, color:G700, background:G100, borderRadius:10, padding:'8px 10px', lineHeight:1.45}}>💡 {t.hint}</div>
        : <button onClick={function(){ setHint(true); }} style={BtnStyle(G100, G600, {fontSize:12.5, padding:'6px 12px'})}>💡 Tipp anzeigen</button>}
    </div>}
    <div style={card()}>
      <div style={{fontSize:12.5, color:G600, marginBottom:6}}>✍️ Deine Antwort — Stichpunkte reichen. Du kannst sie auch ins Heft schreiben oder laut sagen.</div>
      <textarea data-auf-text="1" value={txt} onChange={function(e){ setTxt(e.target.value); }} rows={6} placeholder="Schreib hier …"
        style={{width:'100%', boxSizing:'border-box', borderRadius:10, border:'1px solid '+G200, padding:10, fontSize:15, fontFamily:'inherit', lineHeight:1.4, resize:'vertical'}}/>
      {phase==='write'&&<button data-auf-compare="1" onClick={compare} style={BtnStyle(C1, 'white', {width:'100%', padding:'12px', fontSize:14, marginTop:8})}>
        ✅ Mit der Musterlösung vergleichen</button>}
    </div>
    {phase!=='write'&&<div data-auf-check="1">
      <div style={card()}>
        <div style={{fontWeight:'bold', fontSize:14, color:C2, marginBottom:4}}>Das gehört in die Antwort — was hattest du?</div>
        {onScore&&<div style={{fontSize:12, color:'#92400e', marginBottom:4}}>Sei ehrlich — in der echten Arbeit zählt nur, was auf dem Blatt steht.</div>}
        <div style={{fontSize:11.5, color:G500, marginBottom:8}}>Tippe an, was du drin hattest (auch wenn du es anders formuliert hast). ✨ = in deinem Text gefunden.</div>
        {t.pts.map(function(pt, i){
          return <button key={i} data-auf-point={i} data-on={ticks[i]?'1':'0'} onClick={function(){ toggle(i); }}
            style={{display:'flex', alignItems:'flex-start', gap:10, width:'100%', padding:'9px 10px', marginBottom:6, borderRadius:10, cursor:'pointer', textAlign:'left', touchAction:'manipulation',
              border:'1px solid '+(ticks[i]?'#86efac':G200), background:ticks[i]?'#f0fdf4':'white'}}>
            <span style={{width:22, height:22, borderRadius:6, flexShrink:0, border:'2px solid '+(ticks[i]?GR:G400), background:ticks[i]?GR:'white', color:'white', fontSize:14, display:'flex', alignItems:'center', justifyContent:'center'}}>{ticks[i]?'✓':''}</span>
            <span style={{flex:1, fontSize:13, color:G900, lineHeight:1.4}}>{pt.t}{auto[i]&&<span style={{color:'#a16207', fontSize:11.5}}> ✨</span>}</span>
          </button>;
        })}
      </div>
      {t.warn&&<div data-auf-warn="1" style={card({background:'#fef2f2', border:'1px solid #fecaca', fontSize:13, color:'#991b1b', lineHeight:1.45})}>⚠️ {t.warn}</div>}
      <div style={card({background:'#f0f9ff', border:'1px solid #bae6fd'})}>
        <div style={{display:'flex', alignItems:'center', gap:8, marginBottom:6}}>
          <b style={{flex:1, fontSize:13.5, color:'#075985'}}>📝 So könnte deine Antwort aussehen</b><Speak text={t.model} label="Vorlesen"/>
        </div>
        <div data-auf-model="1" style={{fontSize:13.5, color:'#0c4a6e', lineHeight:1.55}}>{t.model}</div>
      </div>
      {phase==='check'&&<button data-auf-finish="1" onClick={finish} style={BtnStyle(GR, 'white', {width:'100%', padding:'12px', fontSize:14, marginBottom:8})}>
        {onScore ? 'Werten' : 'Fertig'} — {got} von {t.pts.length} Punkten</button>}
    </div>}
  </div>;
}

function AuftraegeScreen({ p, update, award }){
  var [sel, setSel] = useState(null);
  var [result, setResult] = useState(null);
  useEffect(function(){ return function(){ if(stopActive) stopActive(); }; }, []);
  function pick(id){ if(stopActive) stopActive(); setResult(null); setSel(id); window.scrollTo(0,0); }
  var t = sel && G_AUFTRAEGE.filter(function(x){ return x.id===sel; })[0];
  if(t){
    var idx = G_AUFTRAEGE.indexOf(t);
    return <div>
      <AuftragTask key={t.id} t={t} p={p} update={update} award={award} onDone={function(msg){ if(stopActive) stopActive(); setResult(msg); setSel(null); window.scrollTo(0,0); }}/>
      <div style={{display:'flex', gap:8}}>
        <button data-auf-list="1" onClick={function(){ if(stopActive) stopActive(); setSel(null); window.scrollTo(0,0); }} style={BtnStyle(G100, G600, {flex:1, padding:'10px'})}>☰ Alle Aufträge</button>
        {idx < G_AUFTRAEGE.length-1&&<button data-auf-next="1" onClick={function(){ pick(G_AUFTRAEGE[idx+1].id); }} style={BtnStyle(G100, G600, {flex:1, padding:'10px'})}>Nächster ›</button>}
      </div>
    </div>;
  }
  return <AuftragList p={p} onPick={pick} result={result}/>;
}

export { AuftraegeScreen, AuftragTask };

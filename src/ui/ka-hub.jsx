// 📝 Klassenarbeiten — Auswahl der Fächer, für die gerade eine Arbeit ansteht.
// Jedes Fach öffnet seine eigene Mini-App (NaWi, Musik, …).
import { kaDateText, kaDaysUntil, kaList } from '../core/ka-meta.js';
import { G400, G500 } from '../core/theme.js';

function kaPct(id, pid){ try{ var v = localStorage.getItem('ka_pct_'+id+'_'+pid); return v==null ? null : +v; }catch(e){ return null; } }
function dayText(days){
  if(days>1) return 'in '+days+' Tagen';
  if(days===1) return 'morgen!';
  if(days===0) return 'heute! 🍀';
  return 'geschafft ✓';
}

function KaHub({ player, onOpen, onExit }){
  var list = kaList();
  return <div style={{maxWidth:480, margin:'0 auto', minHeight:'100vh', display:'flex', flexDirection:'column', background:'#fafaff'}}>
    <div style={{background:'linear-gradient(135deg,#0f766e,#134e4a)', padding:'12px 14px', display:'flex', alignItems:'center', gap:10, position:'sticky', top:0, zIndex:50}}>
      <button onClick={onExit} style={{background:'rgba(255,255,255,0.2)', border:'none', color:'white', padding:'5px 10px', borderRadius:8, cursor:'pointer', fontSize:14, touchAction:'manipulation'}}>←</button>
      <div style={{flex:1}}>
        <div style={{fontWeight:'bold', fontSize:15, color:'white'}}>📝 Klassenarbeiten</div>
        <div style={{fontSize:10, color:'rgba(255,255,255,0.75)'}}>Wähle ein Fach · {player&&player.name}</div>
      </div>
      <div style={{fontSize:12, color:'white', fontWeight:'bold'}}>{player&&(player.total_score||0)} Pkt</div>
    </div>
    <div style={{flex:1, padding:'12px 10px 30px'}}>
      <div style={{fontSize:12.5, color:G500, margin:'2px 4px 12px', lineHeight:1.45}}>Für jede Arbeit gibt es eine Geschichte mit Fragen, Spiele, Lernkarten und am Ende eine Probe-Klassenarbeit mit Note.</div>
      {list.map(function(s){
        var days = kaDaysUntil(s.date), past = days!==null && days<0;
        var pct = kaPct(s.id, player && player.id);
        return <button key={s.id} data-ka={s.id} onClick={function(){ onOpen(s); }}
          style={{width:'100%', display:'flex', alignItems:'center', gap:12, padding:'14px', marginBottom:12, borderRadius:16, border:'none', cursor:'pointer', textAlign:'left', touchAction:'manipulation',
            background:'linear-gradient(135deg,'+s.c1+','+s.c2+')', boxShadow:'0 4px 14px '+s.c1+'55', opacity:past?0.7:1}}>
          <span style={{fontSize:34}}>{s.icon}</span>
          <div style={{flex:1}}>
            <div style={{fontWeight:'bold', fontSize:15, color:'white'}}>{s.subject} – {s.topic}</div>
            <div style={{fontSize:12, color:'rgba(255,255,255,0.88)'}}>{!s.date ? '✏️ Üben ohne Termin' : s.tentative ? '📅 Termin noch offen' : '📅 '+kaDateText(s.date)+' · '+dayText(days)}</div>
            {pct!=null&&<div style={{height:6, borderRadius:3, background:'rgba(255,255,255,0.25)', marginTop:6}}>
              <div style={{height:'100%', width:Math.min(100,pct)+'%', borderRadius:3, background:'white'}}/></div>}
            {pct!=null&&<div style={{fontSize:10.5, color:'rgba(255,255,255,0.8)', marginTop:2}}>{pct} % gelernt</div>}
          </div>
          <span style={{color:'white', fontSize:20}}>›</span>
        </button>;
      })}
      <div style={{fontSize:11, color:G400, textAlign:'center', marginTop:6}}>Neue Arbeit? Papa fotografiert die Lernblätter – dann kommt sie hier dazu.</div>
    </div>
  </div>;
}

export { KaHub };

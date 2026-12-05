// NAVI — Abbildungen zum Beschriften und das Beschriftungs-Labor.
//
// Die Bilder sind selbst gezeichnete SVGs nach dem Vorbild der Arbeitsblätter
// (keine Fotos/Scans: das Repo ist öffentlich, und Vektoren bleiben auf dem
// Handy scharf). Jede Beschriftung hat einen Kasten (bx/by = Mitte) und einen
// Zeigepunkt (ax/ay) am Bild; alts = weitere richtige Schreibweisen.
//
// Labor: Erst werden die Begriffe auf die Kästen geschoben (oder angetippt und
// dann den Kasten antippen). Nach DRAG_NEEDED gelungenen Runden muss selbst
// getippt werden — Tippfehler toleriert core/navi.js (naviCheck).
import { CREDIT, tallyAnswer } from '../core/leitner.js';
import { naviCheck, shuffled } from '../core/navi.js';
import { useEffect, useRef, useState } from '../core/react.js';
import { BtnStyle, G200, G400, G500, G600, G900, GR, RE, T } from '../core/theme.js';

var BLUE = '#60a5fa', RED = '#f87171', BLUE_D = '#1d4ed8', RED_D = '#b91c1c';
var MUSCLE = '#fecdd3', WALL = '#be123c', INK = '#334155';
var BOX_W = 98, BOX_H = 26;

// ─── Herz (Längsschnitt, Blick von vorn) ─────────────────────────────────────
// Regionen-IDs für das Ausmal-Spiel: blau = sauerstoffarm, rot = sauerstoffreich.
var HEART_REGIONS = {
  ohv:'blue', uhv:'blue', rVorhof:'blue', rKammer:'blue', lart:'blue',
  lVorhof:'red', lKammer:'red', aorta:'red', lven:'red',
};
var HEART_REGION_NAMES = {
  ohv:'obere Hohlvene', uhv:'untere Hohlvene', rVorhof:'rechter Vorhof', rKammer:'rechte Kammer', lart:'Lungenarterie',
  lVorhof:'linker Vorhof', lKammer:'linke Kammer', aorta:'Aorta', lven:'Lungenvenen',
};
// beat (nur Animation): a/v = Vorhöfe/Kammern ziehen sich zusammen (0–1),
// sail/pocket = Segel-/Taschenklappen offen (0–1).
function flap(px, py, len, deg, k){
  var r = deg*Math.PI/180, x2 = px+len*Math.cos(r), y2 = py+len*Math.sin(r);
  return <g key={k}><line x1={px} y1={py} x2={x2} y2={y2} stroke={INK} strokeWidth="5" strokeLinecap="round"/><line x1={px} y1={py} x2={x2} y2={y2} stroke="white" strokeWidth="3" strokeLinecap="round"/></g>;
}
function lerp(a, b, t){ return a+(b-a)*t; }
function scaleAt(cx, cy, s){ return 'translate('+cx+','+cy+') scale('+s+') translate('+(-cx)+','+(-cy)+')'; }
function HeartArt({ colors, onRegion, beat }){
  var bt = beat || null, sa = bt ? 1-0.16*bt.a : 1, sv = bt ? 1-0.14*bt.v : 1;
  function col(id){ var c = colors ? colors[id] : HEART_REGIONS[id]; return c==='blue' ? BLUE : c==='red' ? RED : c || '#e2e8f0'; }
  function tap(id){ return onRegion ? {onClick:function(){ onRegion(id); }, style:{cursor:'pointer'}} : {}; }
  return <g>
    {/* Lungenarterie (hinter der Aorta, Ast nach links und rechts) */}
    <g {...tap('lart')}>
      <path d="M182,172 L182,64 Q182,48 166,48 L108,48" fill="none" stroke={col('lart')} strokeWidth="15"/>
      <path d="M182,64 Q182,48 198,48 L236,48" fill="none" stroke={col('lart')} strokeWidth="15"/>
    </g>
    {/* Herzmuskel außen */}
    <path d="M114,150 Q110,96 150,92 L240,90 Q282,92 282,150 Q284,236 196,314 Q128,268 114,150 Z" fill={MUSCLE} stroke={WALL} strokeWidth="2"/>
    {/* Vorhöfe und Kammern */}
    <ellipse {...tap('rVorhof')} cx="146" cy="126" rx={28*sa} ry={27*sa} fill={col('rVorhof')} stroke={INK} strokeWidth="1.2"/>
    <ellipse {...tap('lVorhof')} cx="240" cy="120" rx={28*sa} ry={24*sa} fill={col('lVorhof')} stroke={INK} strokeWidth="1.2"/>
    <path {...tap('rKammer')} transform={bt?scaleAt(155,215,sv):undefined} d="M124,166 L186,166 L186,290 Q152,268 124,200 Z" fill={col('rKammer')} stroke={INK} strokeWidth="1.2"/>
    <path {...tap('lKammer')} transform={bt?scaleAt(233,215,sv):undefined} d="M198,166 L268,166 Q272,232 198,298 Z" fill={col('lKammer')} stroke={INK} strokeWidth="1.2"/>
    {/* Herzscheidewand */}
    <line x1="192" y1="96" x2="192" y2="306" stroke={WALL} strokeWidth="8" strokeLinecap="round"/>
    {/* Segelklappen zwischen Vorhof und Kammer */}
    {bt ? <g>{[flap(132,158,15,lerp(0,80,bt.sail),1), flap(162,158,15,lerp(180,100,bt.sail),2), flap(226,154,15,lerp(0,80,bt.sail),3), flap(256,154,15,lerp(180,100,bt.sail),4)]}</g>
    : <g fill="white" stroke={INK} strokeWidth="1">
      <polygon points="132,156 146,156 140,176"/><polygon points="148,156 162,156 156,176"/>
      <polygon points="226,152 240,152 234,172"/><polygon points="242,152 256,152 250,172"/>
    </g>}
    {/* Hohlvenen */}
    <path {...tap('ohv')} d="M140,14 L140,102" fill="none" stroke={col('ohv')} strokeWidth="16"/>
    <path {...tap('uhv')} d="M130,150 Q108,166 108,204 L108,326" fill="none" stroke={col('uhv')} strokeWidth="16"/>
    {/* Aorta mit Bogen */}
    <path {...tap('aorta')} d="M212,172 L212,46 Q212,22 237,22 Q262,22 262,48 L262,96" fill="none" stroke={col('aorta')} strokeWidth="16"/>
    {/* Lungenvenen */}
    <g {...tap('lven')}>
      <path d="M276,104 L262,108" stroke={col('lven')} strokeWidth="10"/>
      <path d="M276,134 L262,130" stroke={col('lven')} strokeWidth="10"/>
    </g>
    {/* Taschenklappen am Ausgang der Kammern */}
    {bt ? <g>{[flap(175,174,8,lerp(20,-80,bt.pocket),1), flap(189,174,8,lerp(160,260,bt.pocket),2), flap(205,174,8,lerp(20,-80,bt.pocket),3), flap(219,174,8,lerp(160,260,bt.pocket),4)]}</g>
    : <g fill="white" stroke={INK} strokeWidth="1">
      <path d="M175,170 Q182,182 189,170 Z"/><path d="M205,170 Q212,182 219,170 Z"/>
    </g>}
    {/* Fließrichtung */}
    {!bt&&<g fill={INK} fontSize="11" fontWeight="bold" textAnchor="middle">
      <text x="140" y="70">↓</text><text x="108" y="250">↑</text><text x="212" y="140">↑</text><text x="182" y="140">↑</text>
    </g>}
  </g>;
}

// ─── Atemwege ────────────────────────────────────────────────────────────────
function AirwaysArt(){
  return <g>
    <circle cx="190" cy="56" r="40" fill="#fde68a" stroke={INK} strokeWidth="1.5"/>
    <circle cx="176" cy="46" r="3" fill={INK}/><circle cx="204" cy="46" r="3" fill={INK}/>
    <path d="M190,50 L183,66 L197,66 Z" fill="#fcd34d" stroke={INK} strokeWidth="1.2"/>
    <path d="M178,78 Q190,86 202,78" fill="none" stroke={RE} strokeWidth="2.5" strokeLinecap="round"/>
    {/* Hals / Rachen */}
    <path d="M176,92 L176,112 L204,112 L204,92" fill="#fde68a" stroke={INK} strokeWidth="1.2"/>
    <ellipse cx="190" cy="104" rx="9" ry="6" fill="#fca5a5" stroke={INK} strokeWidth="1"/>
    {/* Lungenflügel */}
    <path d="M178,150 Q120,140 106,220 Q100,286 112,300 Q150,282 182,292 Z" fill="#fbcfe8" stroke={WALL} strokeWidth="1.5"/>
    <path d="M202,150 Q260,140 274,220 Q280,286 268,300 Q230,282 198,292 Z" fill="#fbcfe8" stroke={WALL} strokeWidth="1.5"/>
    {/* Luftröhre mit Knorpelringen */}
    <rect x="182" y="110" width="16" height="84" fill="#e0f2fe" stroke={INK} strokeWidth="1.2"/>
    {[0,1,2,3,4,5,6].map(function(i){ return <line key={i} x1="182" x2="198" y1={118+i*11} y2={118+i*11} stroke={G400} strokeWidth="1.5"/>; })}
    {/* Bronchien und Bronchiolen */}
    <g fill="none" stroke="#0369a1" strokeLinecap="round">
      <path d="M190,192 L158,220" strokeWidth="9"/><path d="M190,192 L222,220" strokeWidth="9"/>
      <path d="M158,220 L136,252 M158,220 L160,262 M136,252 L128,268 M136,252 L146,276" strokeWidth="3"/>
      <path d="M222,220 L244,252 M222,220 L220,262 M244,252 L252,270 M244,252 L236,278" strokeWidth="3"/>
    </g>
    {/* Lungenbläschen als Traube */}
    <g fill="#f9a8d4" stroke={WALL} strokeWidth="0.8">
      <circle cx="124" cy="272" r="5"/><circle cx="131" cy="276" r="5"/><circle cx="125" cy="280" r="5"/><circle cx="118" cy="277" r="4"/>
    </g>
    {/* Herz */}
    <path d="M206,250 C200,240 188,244 190,256 C192,266 206,274 210,280 C214,272 228,264 228,254 C228,244 214,240 210,250 Z" fill={RED} stroke={RED_D} strokeWidth="1"/>
    {/* Zwerchfell */}
    <path d="M96,312 Q190,262 284,312" fill="none" stroke="#9a3412" strokeWidth="7" strokeLinecap="round"/>
  </g>;
}

// ─── Brust- und Bauchatmung (phase 0 = ausgeatmet, 1 = eingeatmet) ───────────
// rib/dia getrennt (Animation Brust- vs. Bauchatmung), glow hebt arbeitende Muskeln hervor.
function BreathArt({ phase, rib, dia, glow }){
  var ph = phase || 0;
  var r = rib!=null ? rib : ph, d = dia!=null ? dia : ph;
  var lift = r*8, dome = 214 + d*44, lungBottom = 258 + d*24, spread = r*8;
  var gl = glow || {};
  var ribs = [0,1,2,3,4];
  return <g>
    {/* Brustkorb-Umriss */}
    <path d={'M120,60 Q'+(96-spread)+',150 '+(100-spread)+',300 L'+(280+spread)+',300 Q'+(284+spread)+',150 260,60 Z'} fill="#fff7ed" stroke={G400} strokeWidth="1.5"/>
    {/* Lungenflügel */}
    <path d={'M182,86 Q'+(124-spread)+',90 '+(116-spread)+',170 Q'+(112-spread)+','+(lungBottom-20)+' 130,'+lungBottom+' Q160,'+(lungBottom-14)+' 184,'+(lungBottom-4)+' Z'} fill="#fbcfe8" stroke={WALL} strokeWidth="1.5"/>
    <path d={'M198,86 Q'+(256+spread)+',90 '+(264+spread)+',170 Q'+(268+spread)+','+(lungBottom-20)+' 250,'+lungBottom+' Q220,'+(lungBottom-14)+' 196,'+(lungBottom-4)+' Z'} fill="#fbcfe8" stroke={WALL} strokeWidth="1.5"/>
    {/* Luftröhre */}
    <rect x="183" y="14" width="14" height="66" fill="#e0f2fe" stroke={INK} strokeWidth="1.2"/>
    <path d="M190,78 L170,100 M190,78 L210,100" stroke="#0369a1" strokeWidth="7" strokeLinecap="round"/>
    {/* Rippen + Zwischenrippenmuskeln */}
    {ribs.map(function(i){
      var y = 92 + i*36 - lift*(i+1)/3;
      var dy = 24 - r*10;
      return <g key={i}>
        <path d={'M190,'+y+' Q140,'+(y-6)+' '+(108-spread)+','+(y+dy)} fill="none" stroke="#a8a29e" strokeWidth="6" strokeLinecap="round"/>
        <path d={'M190,'+y+' Q240,'+(y-6)+' '+(272+spread)+','+(y+dy)} fill="none" stroke="#a8a29e" strokeWidth="6" strokeLinecap="round"/>
        {i<4&&[0,1,2].map(function(k){
          var x = 236 + k*12 + spread*0.6, y1 = y + 4 + k*4 + (dy*0.25), y2 = y1 + 28 - r*4;
          return <line key={k} x1={x} y1={y1} x2={x+6} y2={y2} stroke={gl.rib?'#dc2626':RE} strokeWidth={gl.rib?4:2.5} strokeLinecap="round"/>;
        })}
      </g>;
    })}
    {/* Brustbein */}
    <rect x="186" y="84" width="8" height="150" rx="3" fill="#d6d3d1" stroke={G400} strokeWidth="1"/>
    {/* Zwerchfell */}
    <path d={'M'+(100-spread)+',300 Q190,'+dome+' '+(280+spread)+',300'} fill="none" stroke={gl.dia?'#ea580c':'#9a3412'} strokeWidth={gl.dia?11:8} strokeLinecap="round"/>
  </g>;
}

// ─── Gasaustausch am Lungenbläschen ──────────────────────────────────────────
function GasArt({ bare }){
  var rbc = [[70,186],[110,206],[262,214],[300,196],[336,176]];
  return <g>
    <defs>
      <linearGradient id="naviCap" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor={BLUE}/><stop offset="0.45" stopColor="#a78bfa"/><stop offset="1" stopColor={RED}/>
      </linearGradient>
      <marker id="naviArr" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill={INK}/></marker>
    </defs>
    {/* Bronchiole */}
    <rect x="172" y="0" width="36" height="58" fill="#e0f2fe" stroke={INK} strokeWidth="1.2"/>
    {!bare&&<line x1="182" y1="6" x2="182" y2="50" stroke="#0369a1" strokeWidth="2.5" markerEnd="url(#naviArr)"/>}
    {!bare&&<line x1="198" y1="50" x2="198" y2="6" stroke="#64748b" strokeWidth="2.5" markerEnd="url(#naviArr)"/>}
    {/* Alveole */}
    <circle cx="190" cy="120" r="70" fill="#e0f2fe" stroke="#0369a1" strokeWidth="3"/>
    <text x="190" y="118" textAnchor="middle" fontSize="11" fill="#0369a1">Luft</text>
    {/* Kapillare */}
    <path d="M30,166 Q190,296 350,166" fill="none" stroke={INK} strokeWidth="26" strokeLinecap="round"/>
    <path d="M30,166 Q190,296 350,166" fill="none" stroke="url(#naviCap)" strokeWidth="22" strokeLinecap="round"/>
    {!bare&&rbc.map(function(p,i){ return <ellipse key={i} cx={p[0]} cy={p[1]} rx="8" ry="5" fill={RED_D} stroke="white" strokeWidth="1"/>; })}
    {/* Gase */}
    {!bare&&<g>
    <line x1="164" y1="160" x2="164" y2="214" stroke={RED_D} strokeWidth="3" markerEnd="url(#naviArr)"/>
    <text x="150" y="190" textAnchor="end" fontSize="11" fontWeight="bold" fill={RED_D}>O₂</text>
    <line x1="216" y1="216" x2="216" y2="162" stroke={BLUE_D} strokeWidth="3" markerEnd="url(#naviArr)"/>
    <text x="230" y="190" fontSize="11" fontWeight="bold" fill={BLUE_D}>CO₂</text>
    <text x="40" y="214" fontSize="16" fill={INK}>→</text><text x="326" y="214" fontSize="16" fill={INK}>→</text>
    </g>}
  </g>;
}

// ─── Blutkreislauf (schematisch) ─────────────────────────────────────────────
function CirculationArt(){
  return <g>
    <defs>
      <linearGradient id="naviBed" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor={BLUE}/><stop offset="1" stopColor={RED}/>
      </linearGradient>
      <linearGradient id="naviBed2" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor={BLUE}/><stop offset="1" stopColor={RED}/>
      </linearGradient>
      <marker id="naviArr2" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill={INK}/></marker>
    </defs>
    {/* Lunge oben */}
    <rect x="132" y="18" width="116" height="44" rx="18" fill="url(#naviBed)" stroke={INK} strokeWidth="1.2"/>
    <text x="190" y="44" textAnchor="middle" fontSize="11" fill="white" fontWeight="bold">Lunge</text>
    {/* Körper unten (Kapillarnetz) */}
    <rect x="132" y="330" width="116" height="44" rx="18" fill="url(#naviBed2)" stroke={INK} strokeWidth="1.2"/>
    <path d="M140,352 q8,-10 16,0 t16,0 t16,0 t16,0 t16,0 t16,0 t16,0" fill="none" stroke="white" strokeWidth="1.5"/>
    <text x="190" y="368" textAnchor="middle" fontSize="10" fill="white" fontWeight="bold">Körper</text>
    {/* Herz */}
    <rect x="140" y="176" width="48" height="74" rx="10" fill={BLUE} stroke={INK} strokeWidth="1.2"/>
    <rect x="192" y="176" width="48" height="74" rx="10" fill={RED} stroke={INK} strokeWidth="1.2"/>
    <text x="164" y="218" textAnchor="middle" fontSize="10" fill="white" fontWeight="bold">R</text>
    <text x="216" y="218" textAnchor="middle" fontSize="10" fill="white" fontWeight="bold">L</text>
    {/* Lungenarterie / Lungenvene */}
    <line x1="164" y1="176" x2="164" y2="66" stroke={BLUE_D} strokeWidth="9"/>
    <line x1="164" y1="140" x2="164" y2="112" stroke="white" strokeWidth="2" markerEnd="url(#naviArr2)"/>
    <line x1="216" y1="62" x2="216" y2="176" stroke={RED_D} strokeWidth="9"/>
    <line x1="216" y1="100" x2="216" y2="130" stroke="white" strokeWidth="2" markerEnd="url(#naviArr2)"/>
    {/* Körperarterie (Aorta) rechts, Körpervene links */}
    <path d="M240,212 L268,212 L268,352 L248,352" fill="none" stroke={RED_D} strokeWidth="9"/>
    <line x1="268" y1="250" x2="268" y2="290" stroke="white" strokeWidth="2" markerEnd="url(#naviArr2)"/>
    <path d="M132,352 L112,352 L112,212 L140,212" fill="none" stroke={BLUE_D} strokeWidth="9"/>
    <line x1="112" y1="300" x2="112" y2="260" stroke="white" strokeWidth="2" markerEnd="url(#naviArr2)"/>
    {/* Kreisläufe andeuten */}
    <ellipse cx="190" cy="112" rx="58" ry="78" fill="none" stroke={G400} strokeWidth="1" strokeDasharray="4 4"/>
    <ellipse cx="190" cy="282" rx="102" ry="104" fill="none" stroke={G400} strokeWidth="1" strokeDasharray="4 4"/>
  </g>;
}

// ─── Bilder mit Beschriftungen ───────────────────────────────────────────────
var L = 51, R = 329; // Mitte der linken/rechten Kasten-Spalte
var NAVI_FIG = {
  herz: {title:'Das Herz', icon:'❤️', w:380, h:330, art:HeartArt,
    hint:'Spiegel-Trick: Die rechte Herzhälfte ist auf deiner linken Bildseite!',
    labels:[
      {id:'rv',  text:'rechter Vorhof', alts:['rechter Vorhof','rechte Vorkammer','rechtes Atrium'], bx:L, by:110, ax:146, ay:122},
      {id:'kl',  text:'Herzklappe', alts:['Segelklappe','Klappe','Herzklappen','Segelklappen'], bx:L, by:176, ax:140, ay:166},
      {id:'rk',  text:'rechte Kammer', alts:['rechte Herzkammer','rechter Ventrikel','rechte Hauptkammer'], bx:L, by:244, ax:156, ay:226},
      {id:'ao',  text:'Aorta', alts:['Körperschlagader','Hauptschlagader','Aorta (Körperschlagader)'], bx:R, by:36, ax:250, ay:26},
      {id:'lv',  text:'linker Vorhof', alts:['linke Vorkammer','linkes Atrium'], bx:R, by:116, ax:240, ay:120},
      {id:'lk',  text:'linke Kammer', alts:['linke Herzkammer','linker Ventrikel','linke Hauptkammer'], bx:R, by:200, ax:238, ay:214},
      {id:'hs',  text:'Herzscheidewand', alts:['Scheidewand','Septum','Herzscheidewand (Septum)'], bx:R, by:282, ax:192, ay:272},
    ]},
  herz_profi: {title:'Das Herz (Profi)', icon:'🫀', w:380, h:330, art:HeartArt,
    hint:'Blau = sauerstoffarm (rechte Hälfte), rot = sauerstoffreich (linke Hälfte).',
    labels:[
      {id:'la',  text:'Lungenarterie', alts:['Lungenarterien','Lungenschlagader'], bx:L, by:30, ax:120, ay:48},
      {id:'ohv', text:'obere Hohlvene', alts:['Hohlvene','obere Hohlvene'], bx:L, by:80, ax:140, ay:74},
      {id:'rv',  text:'rechter Vorhof', alts:['rechte Vorkammer','rechtes Atrium'], bx:L, by:130, ax:146, ay:126},
      {id:'sk',  text:'Segelklappe', alts:['Segelklappen'], bx:L, by:180, ax:140, ay:166},
      {id:'rk',  text:'rechte Kammer', alts:['rechte Herzkammer','rechter Ventrikel','rechte Hauptkammer'], bx:L, by:232, ax:156, ay:226},
      {id:'uhv', text:'untere Hohlvene', alts:['Hohlvene','untere Hohlvene'], bx:L, by:290, ax:108, ay:290},
      {id:'ao',  text:'Aorta', alts:['Körperschlagader','Hauptschlagader','Körperarterie'], bx:R, by:30, ax:252, ay:24},
      {id:'lve', text:'Lungenvenen', alts:['Lungenvene'], bx:R, by:80, ax:272, ay:106},
      {id:'lv',  text:'linker Vorhof', alts:['linke Vorkammer','linkes Atrium'], bx:R, by:132, ax:242, ay:124},
      {id:'tk',  text:'Taschenklappe', alts:['Taschenklappen'], bx:R, by:182, ax:214, ay:174},
      {id:'lk',  text:'linke Kammer', alts:['linke Herzkammer','linker Ventrikel','linke Hauptkammer'], bx:R, by:234, ax:238, ay:220},
      {id:'hs',  text:'Herzscheidewand', alts:['Scheidewand','Septum'], bx:R, by:290, ax:192, ay:280},
    ]},
  atemwege: {title:'Die Atemwege', icon:'👃', w:380, h:330, art:AirwaysArt,
    hint:'Folge der Luft: Nase → Rachen → Luftröhre → Bronchien → Lungenbläschen.',
    labels:[
      {id:'na', text:'Nase', alts:['Nasenhöhle'], bx:L, by:40, ax:188, ay:60},
      {id:'ra', text:'Rachen', alts:['Rachenraum'], bx:L, by:104, ax:182, ay:104},
      {id:'br', text:'Bronchien', alts:['Bronchie','Bronchus'], bx:L, by:180, ax:170, ay:209},
      {id:'lb', text:'Lungenbläschen', alts:['Alveolen','Alveole','Lungenbläschen (Alveolen)','Lungenbläschen'], bx:L, by:244, ax:122, ay:276},
      {id:'zw', text:'Zwerchfell', alts:[], bx:L, by:310, ax:120, ay:302},
      {id:'mu', text:'Mund', alts:['Mundhöhle'], bx:R, by:40, ax:202, ay:80},
      {id:'lr', text:'Luftröhre', alts:['Trachea'], bx:R, by:124, ax:198, ay:150},
      {id:'lf', text:'Lungenflügel', alts:['Lunge','Lungenflügel'], bx:R, by:186, ax:256, ay:200},
      {id:'hz', text:'Herz', alts:[], bx:R, by:262, ax:226, ay:256},
    ]},
  atmung: {title:'Brust- und Bauchatmung', icon:'🫁', w:380, h:320, art:BreathArt,
    hint:'Die Lunge hat keine Muskeln — wer bewegt sie?',
    labels:[
      {id:'lr', text:'Luftröhre', alts:['Trachea'], bx:L, by:30, ax:184, ay:40},
      {id:'ri', text:'Rippen', alts:['Rippe','Rippenbogen'], bx:L, by:120, ax:136, ay:126},
      {id:'lf', text:'Lungenflügel', alts:['Lunge'], bx:L, by:206, ax:136, ay:200},
      {id:'zw', text:'Zwerchfell', alts:[], bx:L, by:292, ax:130, ay:286},
      {id:'bb', text:'Brustbein', alts:[], bx:R, by:40, ax:194, ay:96},
      {id:'zm', text:'Zwischenrippenmuskeln', alts:['Zwischenrippenmuskel','Zwischenrippenmuskulatur'], bx:R, by:130, ax:250, ay:130},
    ]},
  gasaustausch: {title:'Gasaustausch', icon:'🔄', w:380, h:300, art:GasArt,
    hint:'Sauerstoff geht ins Blut, Kohlenstoffdioxid kommt heraus.',
    labels:[
      {id:'fl', text:'frische Luft', alts:['Frischluft','sauerstoffreiche Luft','eingeatmete Luft'], bx:L, by:22, ax:178, ay:20},
      {id:'al', text:'Alveole', alts:['Lungenbläschen','Alveolen'], bx:L, by:96, ax:136, ay:96},
      {id:'o2', text:'Sauerstoff', alts:['O2'], bx:L, by:150, ax:162, ay:176},
      {id:'cb', text:'kohlenstoffdioxidreiches Blut', alts:['kohlendioxidreiches Blut','sauerstoffarmes Blut','CO2-reiches Blut'], bx:L, by:262, ax:44, ay:180},
      {id:'vl', text:'verbrauchte Luft', alts:['ausgeatmete Luft','kohlenstoffdioxidreiche Luft'], bx:R, by:22, ax:202, ay:20},
      {id:'kp', text:'Kapillare', alts:['Kapillaren','Blutkapillare','Haargefäß'], bx:R, by:96, ax:320, ay:182},
      {id:'co', text:'Kohlenstoffdioxid', alts:['Kohlendioxid','CO2'], bx:R, by:150, ax:218, ay:178},
      {id:'sb', text:'sauerstoffreiches Blut', alts:['sauerstoffreiches Blut','O2-reiches Blut'], bx:R, by:262, ax:344, ay:176},
      {id:'rb', text:'rote Blutzellen', alts:['rote Blutzelle','rote Blutkörperchen','Erythrozyten','Erythrozyt'], bx:190, by:286, ax:262, ay:216},
    ]},
  kreislauf: {title:'Der Blutkreislauf', icon:'🔁', w:380, h:390, art:CirculationArt,
    hint:'Arterien fahren ab (vom Herzen weg), Venen fahren heim (zum Herzen hin).',
    labels:[
      {id:'la', text:'Lungenarterie', alts:['Lungenarterien'], bx:L, by:44, ax:164, ay:96},
      {id:'rh', text:'rechte Herzhälfte', alts:['rechte Hälfte','rechtes Herz','rechte Herzseite'], bx:L, by:176, ax:150, ay:196},
      {id:'kv', text:'Körpervene', alts:['Körpervenen','Hohlvene','Hohlvenen'], bx:L, by:268, ax:112, ay:268},
      {id:'kp', text:'Kapillaren', alts:['Kapillare','Kapillarnetz','Haargefäße'], bx:L, by:372, ax:146, ay:352},
      {id:'lve', text:'Lungenvene', alts:['Lungenvenen'], bx:R, by:44, ax:216, ay:96},
      {id:'lk', text:'Lungenkreislauf', alts:['kleiner Kreislauf','kleiner Blutkreislauf','Lungenkreislauf (kleiner Kreislauf)'], bx:R, by:112, ax:246, ay:120},
      {id:'lh', text:'linke Herzhälfte', alts:['linke Hälfte','linkes Herz','linke Herzseite'], bx:R, by:176, ax:230, ay:196},
      {id:'ka', text:'Körperarterie (Aorta)', alts:['Körperarterie','Aorta','Hauptschlagader','Körperschlagader'], bx:R, by:268, ax:268, ay:268},
      {id:'kk', text:'Körperkreislauf', alts:['großer Kreislauf','großer Blutkreislauf','Körperkreislauf (großer Kreislauf)'], bx:R, by:340, ax:288, ay:320},
    ]},
};

function wrapLabel(text){
  if(text.length<=14) return [text];
  var mid = Math.floor(text.length/2), best=-1;
  for(var i=0;i<text.length;i++) if(text[i]===' ' && (best<0 || Math.abs(i-mid)<Math.abs(best-mid))) best=i;
  if(best<0) return [text];
  return [text.slice(0,best), text.slice(best+1)];
}

// Kasten-Kante, an der die Zeigelinie ansetzt.
function edgePoint(lb){
  if(Math.abs(lb.bx-lb.ax) < BOX_W/2) return [lb.bx, lb.ay < lb.by ? lb.by-BOX_H/2 : lb.by+BOX_H/2];
  return [lb.ax > lb.bx ? lb.bx+BOX_W/2 : lb.bx-BOX_W/2, lb.by];
}

// Das Bild mit Kästen. slots[id] = {text, status:'ok'|'bad'|'typo'|'pending'}.
function LabelFigure({ figId, slots, numbered, onSlotTap, highlight, flash, artProps }){
  var fig = NAVI_FIG[figId]; if(!fig) return null;
  var Art = fig.art;
  slots = slots || {};
  return <svg viewBox={'0 0 '+fig.w+' '+fig.h} style={{width:'100%', maxWidth:460, display:'block', margin:'0 auto', touchAction:'manipulation', userSelect:'none', WebkitUserSelect:'none'}}>
    <Art {...(artProps||{})}/>
    {fig.labels.map(function(lb, i){
      var s = slots[lb.id] || {};
      var e = edgePoint(lb);
      var fl = flash && flash.id===lb.id ? flash.ok : null;
      var stroke = fl===true ? GR : fl===false ? RE : s.status==='ok'||s.status==='typo' ? GR : s.status==='bad' ? RE : highlight ? T : G400;
      var fill = s.status==='ok'||s.status==='typo' ? '#dcfce7' : s.status==='bad' ? '#fee2e2' : fl===false ? '#fee2e2' : highlight ? '#f0fdfa' : 'white';
      var txt = s.text || '';
      var lines = txt ? wrapLabel(txt) : [];
      var fs = lines.length>1 || txt.length>13 ? 8.6 : 10;
      return <g key={lb.id}>
        <line x1={e[0]} y1={e[1]} x2={lb.ax} y2={lb.ay} stroke={INK} strokeWidth="1"/>
        <circle cx={lb.ax} cy={lb.ay} r="3" fill={INK} stroke="white" strokeWidth="1"/>
        <g data-slot={lb.id} onClick={onSlotTap ? function(){ onSlotTap(lb.id); } : undefined} style={{cursor:onSlotTap?'pointer':'default'}}>
          <rect x={lb.bx-BOX_W/2-6} y={lb.by-BOX_H/2-6} width={BOX_W+12} height={BOX_H+12} fill="transparent"/>
          <rect x={lb.bx-BOX_W/2} y={lb.by-BOX_H/2} width={BOX_W} height={BOX_H} rx="6" fill={fill} stroke={stroke}
            strokeWidth={highlight||fl!=null?2:1.3} strokeDasharray={!txt&&!numbered?'4 3':'none'}/>
          {numbered&&<g>
            <circle cx={lb.bx-BOX_W/2+9} cy={lb.by} r="7" fill={T}/>
            <text x={lb.bx-BOX_W/2+9} y={lb.by+3.5} textAnchor="middle" fontSize="9" fontWeight="bold" fill="white">{i+1}</text>
          </g>}
          {lines.map(function(ln, k){
            var y = lb.by + (lines.length>1 ? (k===0?-2.5:7.5) : 3.5);
            return <text key={k} x={lb.bx+(numbered?7:0)} y={y} textAnchor="middle" fontSize={fs} fontWeight="bold"
              fill={s.status==='bad'?RED_D:s.status==='pending'?G500:G900}>{ln}</text>;
          })}
        </g>
      </g>;
    })}
  </svg>;
}

// ─── Labor: eine Runde ───────────────────────────────────────────────────────
// mode: 'drag' (Begriffe schieben), 'type' (selbst tippen, Hilfe möglich),
// 'test' (selbst tippen, ohne Hilfe). onFinish({errors,total,wrong,helpUsed}).
function LabelRound({ figId, mode, onFinish }){
  var fig = NAVI_FIG[figId];
  var [chips] = useState(function(){ return shuffled(fig.labels.map(function(l){ return l.id; })); });
  var [placed, setPlaced] = useState({});
  var [sel, setSel] = useState(null);
  var [ghost, setGhost] = useState(null);
  var [flash, setFlash] = useState(null);
  var [msg, setMsg] = useState(null);
  var [errors, setErrors] = useState(0);
  var [wrong, setWrong] = useState({});
  var [inputs, setInputs] = useState({});
  var [checked, setChecked] = useState(null);
  var [help, setHelp] = useState(false);
  var dragRef = useRef(null);
  var inputRefs = useRef({});
  var doneRef = useRef(false);
  var byId = {}; fig.labels.forEach(function(l){ byId[l.id]=l; });

  useEffect(function(){
    if(mode!=='drag' || doneRef.current) return;
    if(Object.keys(placed).length === fig.labels.length){
      doneRef.current = true;
      setTimeout(function(){ onFinish({errors:errors, total:fig.labels.length, wrong:Object.keys(wrong), helpUsed:false}); }, 700);
    }
  }, [placed]);

  function doFlash(id, ok){ setFlash({id:id, ok:ok}); setTimeout(function(){ setFlash(function(f){ return f&&f.id===id ? null : f; }); }, 650); }

  function place(chipId, slotId){
    if(!chipId || !slotId || placed[slotId]) return;
    if(chipId === slotId){
      setPlaced(function(p){ var n=Object.assign({},p); n[slotId]=true; return n; });
      setSel(null); setMsg(null); doFlash(slotId, true);
      tallyAnswer(true, false, CREDIT.choice);
    } else {
      setErrors(function(e){ return e+1; });
      setWrong(function(w){ var n=Object.assign({},w); n[chipId]=(n[chipId]||0)+1; return n; });
      doFlash(slotId, false);
      setMsg('„'+byId[chipId].text+'" gehört woanders hin — versuch es nochmal!');
      tallyAnswer(false, false);
    }
  }

  function onChipDown(e, id){
    dragRef.current = {id:id, x0:e.clientX, y0:e.clientY, moved:false};
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch(err){}
  }
  function onChipMove(e){
    var d = dragRef.current; if(!d) return;
    if(!d.moved && Math.abs(e.clientX-d.x0)+Math.abs(e.clientY-d.y0) > 8) d.moved = true;
    if(d.moved) setGhost({id:d.id, x:e.clientX, y:e.clientY});
  }
  function onChipUp(e){
    var d = dragRef.current; dragRef.current = null; setGhost(null);
    if(!d) return;
    if(!d.moved){ setSel(function(s){ return s===d.id ? null : d.id; }); return; }
    var el = document.elementFromPoint(e.clientX, e.clientY);
    var slot = el && el.closest ? el.closest('[data-slot]') : null;
    if(slot) place(d.id, slot.getAttribute('data-slot'));
  }

  function check(){
    var res = {}, errs = 0, wr = [];
    fig.labels.forEach(function(l){
      var r = naviCheck(inputs[l.id]||'', [l.text].concat(l.alts||[]));
      res[l.id] = r;
      if(!r){ errs++; wr.push(l.id); }
      tallyAnswer(!!r, !(inputs[l.id]||'').trim(), CREDIT.typed);
    });
    setChecked(res);
    onFinish({errors:errs, total:fig.labels.length, wrong:wr, helpUsed:help});
  }

  var slots = {};
  fig.labels.forEach(function(l){
    if(mode==='drag'){ if(placed[l.id]) slots[l.id] = {text:l.text, status:'ok'}; }
    else if(checked){ var r = checked[l.id]; slots[l.id] = r ? {text:l.text, status:r==='typo'?'typo':'ok'} : {text:inputs[l.id]||'?', status:'bad'}; }
    else if(inputs[l.id]) slots[l.id] = {text:inputs[l.id], status:'pending'};
  });

  var restChips = chips.filter(function(id){ return !placed[id]; });

  return <div>
    {fig.hint&&mode!=='test'&&<div style={{fontSize:11, color:G500, textAlign:'center', marginBottom:4}}>💡 {fig.hint}</div>}
    <LabelFigure figId={figId} slots={slots} numbered={mode!=='drag'} highlight={mode==='drag' && !!sel} flash={flash}
      onSlotTap={mode==='drag' ? function(id){ if(sel) place(sel, id); } : function(id){ var r=inputRefs.current[id]; if(r){ r.focus(); r.scrollIntoView({block:'center', behavior:'smooth'}); } }}/>

    {mode==='drag'&&<div style={{position:'sticky', bottom:0, background:'rgba(255,255,255,0.97)', borderTop:'1px solid '+G200, padding:'8px 4px 10px', marginTop:6, zIndex:5}}>
      <div style={{fontSize:11, color:msg?RED_D:G600, textAlign:'center', marginBottom:6, minHeight:14}}>
        {msg || (sel ? 'Jetzt den richtigen Kasten antippen' : 'Begriff auf den Kasten ziehen — oder antippen und dann den Kasten tippen')}
      </div>
      <div style={{display:'flex', flexWrap:'wrap', gap:6, justifyContent:'center'}}>
        {restChips.map(function(id){
          var on = sel===id;
          return <button key={id} onPointerDown={function(e){ onChipDown(e,id); }} onPointerMove={onChipMove} onPointerUp={onChipUp}
            onPointerCancel={function(){ dragRef.current=null; setGhost(null); }}
            style={{padding:'8px 11px', borderRadius:18, border:'2px solid '+(on?T:G200), background:on?'#ccfbf1':'white', color:G900,
              fontSize:13, fontWeight:'bold', touchAction:'none', cursor:'grab', opacity:ghost&&ghost.id===id?0.35:1, boxShadow:'0 1px 3px rgba(0,0,0,0.12)'}}>
            {byId[id].text}
          </button>;
        })}
      </div>
    </div>}

    {mode!=='drag'&&<div style={{marginTop:8}}>
      {mode==='type'&&!checked&&<div style={{textAlign:'center', marginBottom:6}}>
        <button onClick={function(){ setHelp(!help); }} style={BtnStyle(help?'#fef3c7':'#f1f5f9', '#92400e', {fontSize:11, padding:'5px 10px'})}>
          {help ? '🙈 Wörter verstecken' : '💡 Wörter zeigen (Runde zählt dann nicht)'}</button>
        {help&&<div style={{fontSize:12, color:G600, marginTop:6, lineHeight:1.6}}>{chips.map(function(id){ return byId[id].text; }).join(' · ')}</div>}
      </div>}
      {fig.labels.map(function(l, i){
        var r = checked ? checked[l.id] : null;
        return <div key={l.id} style={{display:'flex', alignItems:'center', gap:6, marginBottom:5}}>
          <span style={{width:22, height:22, borderRadius:11, background:T, color:'white', fontSize:11, fontWeight:'bold', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0}}>{i+1}</span>
          <input ref={function(el){ inputRefs.current[l.id]=el; }} value={inputs[l.id]||''} disabled={!!checked}
            autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint={i<fig.labels.length-1?'next':'done'}
            onChange={function(e){ var v=e.target.value; setInputs(function(p){ var n=Object.assign({},p); n[l.id]=v; return n; }); }}
            onKeyDown={function(e){ if(e.key==='Enter'){ var nx=fig.labels[i+1]; if(nx&&inputRefs.current[nx.id]) inputRefs.current[nx.id].focus(); else e.target.blur(); } }}
            placeholder="Begriff eintippen"
            style={{flex:1, padding:'8px 10px', borderRadius:8, fontSize:15, border:'1.5px solid '+(r==null?G200:r?GR:RE), background:r==null?'white':r?'#f0fdf4':'#fef2f2'}}/>
          {checked&&<span style={{fontSize:16}}>{r?'✅':'❌'}</span>}
        </div>;
      })}
      {checked&&fig.labels.some(function(l){ return checked[l.id]!=='ok'; })&&<div style={{background:'#fff7ed', borderRadius:10, padding:'8px 10px', fontSize:12, color:'#9a3412', marginTop:6}}>
        {fig.labels.filter(function(l){ return checked[l.id]!=='ok'; }).map(function(l){
          var idx = fig.labels.indexOf(l)+1;
          return <div key={l.id}>{idx}. {checked[l.id]==='typo' ? '✏️ fast — richtig geschrieben: ' : '❌ richtig wäre: '}<b>{l.text}</b></div>;
        })}
      </div>}
      {!checked&&<button onClick={check} style={BtnStyle(T,'white',{width:'100%', padding:'12px', fontSize:15, marginTop:6})}>Prüfen ✔</button>}
    </div>}

    {ghost&&<div style={{position:'fixed', left:ghost.x, top:ghost.y, transform:'translate(-50%,-130%)', pointerEvents:'none', zIndex:1000,
      padding:'8px 12px', borderRadius:18, background:T, color:'white', fontSize:13, fontWeight:'bold', boxShadow:'0 4px 12px rgba(0,0,0,0.3)', whiteSpace:'nowrap'}}>
      {byId[ghost.id].text}</div>}
  </div>;
}

export { NAVI_FIG, HEART_REGIONS, HEART_REGION_NAMES, HeartArt, BreathArt, GasArt, CirculationArt, LabelFigure, LabelRound };

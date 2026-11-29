var VOICE_LANG = { en:'en-GB', es:'es-ES', fr:'fr-FR', la:'it-IT', de:'de-DE' };

function ttsSupported(){ return typeof window !== 'undefined' && 'speechSynthesis' in window; }

// Vokabeleinträge sind oft Listen ("big/large", "Haus, Gebäude") oder haben
// Klammerzusätze ("(the) hotel") — die Aussprache soll nur die erste Variante
// sagen, sonst liest die Stimme Kommas/Slashes/Klammern laut mit.
function speakableText(raw){
  var s = String(raw||'').replace(/\([^)]*\)/g,'').split(',')[0].split('/')[0];
  return s.replace(/\s+/g,' ').trim();
}

var voiceCache = null;
function refreshVoices(){
  if(!ttsSupported()) return;
  var list = window.speechSynthesis.getVoices();
  if(list && list.length) voiceCache = list;
}
if(ttsSupported()){
  refreshVoices();
  if('onvoiceschanged' in window.speechSynthesis){
    window.speechSynthesis.onvoiceschanged = refreshVoices;
  }
}

// iOS/macOS liefern pro Sprache oft mehrere Stimmen: robotische "Compact"-
// Systemstimmen und nachgeladene "Enhanced/Premium"-Stimmen, die deutlich
// natürlicher klingen. Android/Chrome hat meist eine gute "Google …"-Stimme.
// Wir bevorzugen die beste verfügbare, statt einfach die erste zu nehmen.
function prefKey(base){ return 'lernapp_voice_'+base; }
function getPreferredVoiceURI(base){ try{ return localStorage.getItem(prefKey(base))||''; }catch(e){ return ''; } }
function setPreferredVoiceURI(base, uri){ try{ if(uri) localStorage.setItem(prefKey(base), uri); else localStorage.removeItem(prefKey(base)); }catch(e){} }
// Alle installierten Stimmen einer Sprache (z.B. 'es'), beste zuerst.
function listVoices(base){
  refreshVoices();
  if(!voiceCache) return [];
  return voiceCache.filter(function(v){ return v.lang && v.lang.split('-')[0] === base; })
    .sort(function(a,b){ return voiceScore(b, base) - voiceScore(a, base); });
}
function voiceScore(v, langCode){
  var n = (v.name||'') + ' ' + (v.voiceURI||'');
  if(v.lang === langCode && /enhanced|premium|neural/i.test(n)) return 4;
  if(/enhanced|premium|neural/i.test(n)) return 3;
  if(v.lang === langCode && /google/i.test(n)) return 3;
  if(/google/i.test(n)) return 2;
  if(v.lang === langCode) return 1;
  if(/compact/i.test(n)) return -1;
  return 0;
}

function pickVoice(langCode){
  if(!voiceCache || !voiceCache.length) return null;
  var base = langCode.split('-')[0];
  var pref = getPreferredVoiceURI(base);
  if(pref){
    var pv = voiceCache.filter(function(v){ return v.voiceURI === pref; })[0];
    if(pv) return pv;
  }
  var candidates = voiceCache.filter(function(v){ return v.lang && v.lang.split('-')[0] === base; });
  if(!candidates.length) return null;
  function score(v){
    var n = (v.name||'') + ' ' + (v.voiceURI||'');
    if(v.lang === langCode && /enhanced|premium|neural/i.test(n)) return 4;
    if(/enhanced|premium|neural/i.test(n)) return 3;
    if(v.lang === langCode && /google/i.test(n)) return 3;
    if(/google/i.test(n)) return 2;
    if(v.lang === langCode) return 1;
    if(/compact/i.test(n)) return -1;
    return 0;
  }
  candidates.sort(function(a,b){ return score(b) - score(a); });
  return candidates[0];
}

function speak(text, lang, opts){
  if(!ttsSupported()) return;
  var s = speakableText(text);
  if(!s) return;
  var rate = (opts && opts.rate) || 0.72;
  try{
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(s);
    var langCode = VOICE_LANG[lang] || VOICE_LANG.en;
    u.lang = langCode;
    u.rate = rate;
    u.pitch = 1;
    var v = pickVoice(langCode);
    if(v) u.voice = v;
    window.speechSynthesis.speak(u);
  }catch(e){}
}

// Mehrere Teile nacheinander sprechen, mit Pause dazwischen (Buchstabieren).
// Gibt eine Abbruch-Funktion zurück. iOS feuert onend nicht immer — darum
// Notfall-Timer pro Teil.
function speakSeq(parts, lang, opts){
  if(!ttsSupported() || !parts || !parts.length) return function(){};
  var rate = (opts && opts.rate) || 0.6, gap = (opts && opts.gap) || 900;
  var cancelled = false, i = 0, timer = null, guard = null;
  var langCode = VOICE_LANG[lang] || VOICE_LANG.en;
  try{ window.speechSynthesis.cancel(); }catch(e){}
  function next(){
    if(cancelled) return;
    if(i >= parts.length){ if(opts && opts.onEnd) opts.onEnd(); return; }
    var part = parts[i++], done = false;
    function fin(){
      if(done || cancelled) return;
      done = true; clearTimeout(guard);
      timer = setTimeout(next, gap);
    }
    try{
      var u = new SpeechSynthesisUtterance(part);
      u.lang = langCode; u.rate = rate; u.pitch = 1;
      var v = pickVoice(langCode); if(v) u.voice = v;
      u.onend = fin; u.onerror = fin;
      guard = setTimeout(fin, 3500);
      window.speechSynthesis.speak(u);
    }catch(e){ fin(); }
  }
  next();
  return function(){
    cancelled = true; clearTimeout(timer); clearTimeout(guard);
    try{ window.speechSynthesis.cancel(); }catch(e){}
  };
}

// ─── Längere deutsche Texte vorlesen (NaWi: Eris Geschichte, Fragen, Karten) ──
// Anders als speak(): ganzer Text, nicht nur die erste Variante. Zeichen, die
// die Stimme falsch oder gar nicht spricht (Emojis, ₂, →, ≈ …), werden vorher
// in Wörter übersetzt. Satzweise, weil iOS lange Äußerungen abschneidet.
function readableGerman(raw){
  var s = String(raw||'');
  s = s.replace(/CO₂/g, 'C O 2').replace(/O₂/g, 'O 2').replace(/H₂O/g, 'H 2 O')
       .replace(/C₆H₁₂O₆/g, 'C 6 H 12 O 6').replace(/m²/g, ' Quadratmeter')
       .replace(/≈\s*/g, 'etwa ').replace(/\s*→\s*/g, ', dann ').replace(/\s*[—–]\s*/g, ', ')
       .replace(/\s*\/\s*/g, ' oder ').replace(/[•…]/g, ' ').replace(/\n+/g, '. ')
       .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{20E3}]/gu, '')
       .replace(/[„“"»«]/g, '').replace(/\s*\.\s*\.(\s*\.)*/g, '. ').replace(/\s+([,.!?])/g, '$1');
  return s.replace(/\s+/g, ' ').trim();
}
function splitSentences(s){
  var parts = s.match(/[^.!?]+[.!?]*/g) || [s];
  return parts.map(function(t){ return t.trim(); }).filter(function(t){ return /[A-Za-zÄÖÜäöüß0-9]/.test(t); });
}
// Gibt eine Abbruch-Funktion zurück; opts.onEnd wird am Ende (nicht bei Abbruch) gerufen.
function speakLong(text, opts){
  opts = opts || {};
  if(!ttsSupported()) return function(){};
  var parts = splitSentences(readableGerman(text));
  if(!parts.length) return function(){};
  var rate = opts.rate || 0.92;
  var langCode = VOICE_LANG.de;
  var cancelled = false, i = 0, guard = null;
  try{ window.speechSynthesis.cancel(); }catch(e){}
  function next(){
    if(cancelled) return;
    if(i >= parts.length){ if(opts.onEnd) opts.onEnd(); return; }
    var part = parts[i++], done = false;
    function fin(){ if(done || cancelled) return; done = true; clearTimeout(guard); setTimeout(next, 120); }
    try{
      var u = new SpeechSynthesisUtterance(part);
      u.lang = langCode; u.rate = rate; u.pitch = opts.pitch || 1;
      var v = pickVoice(langCode); if(v) u.voice = v;
      u.onend = fin; u.onerror = fin;
      // Notfall-Timer (iOS feuert onend nicht immer): großzügig nach Textlänge.
      guard = setTimeout(fin, 2500 + part.length * 110 / rate);
      window.speechSynthesis.speak(u);
    }catch(e){ fin(); }
  }
  // Chrome braucht nach cancel() einen Moment, sonst wird das erste speak verschluckt.
  setTimeout(next, 60);
  return function(){
    cancelled = true; clearTimeout(guard);
    try{ window.speechSynthesis.cancel(); }catch(e){}
  };
}

export { ttsSupported, speakableText, speak, speakSeq, speakLong, readableGerman, listVoices, getPreferredVoiceURI, setPreferredVoiceURI, VOICE_LANG };

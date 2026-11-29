// Schlüssel für vorab erzeugte Audiodateien (audio/<sprache>/<key>.mp3).
// Browser und Generator-Skript (scripts/audio/build.mjs) nutzen dieselbe Funktion,
// sonst passen Dateiname und Text nicht zusammen. cyrb53-Hash, synchron, 14 Hexzeichen.
function audioKey(voice, text){
  var s = voice + '|' + text, h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for(var i = 0; i < s.length; i++){
    var c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
}
export { audioKey };

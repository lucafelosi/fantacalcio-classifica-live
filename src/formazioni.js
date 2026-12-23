// Legge il file CSV delle formazioni di una giornata.
// Colonne: squadra;tipo;ordine;ruolo;calciatore;club;voto;fantavoto
const { numero } = require('./voti');

function leggiFormazioni(testo) {
  const squadre = new Map();
  const righe = testo.replace(/^\uFEFF/, '').split(/\r?\n/).filter(r => r.trim());
  for (const riga of righe.slice(1)) {
    const c = riga.split(';');
    const nome = c[0];
    if (nome.startsWith('#')) continue;
    if (!squadre.has(nome)) squadre.set(nome, { nome, titolari: [], panchina: [], ufficiale: null, note: '', modificatorePagina: null, recuperata: false });
    const s = squadre.get(nome);
    if (c[1] === 'TOTALE') { s.ufficiale = numero(c[7]); continue; }
    if (c[1] === 'NOTE') {
      s.note = c.slice(7).join(';');
      const m = s.note.match(/modificatore difesa (\d+(?:[.,]\d+)?)/);
      s.modificatorePagina = m ? numero(m[1]) : 0;
      s.recuperata = /Recuperata/i.test(s.note);
      continue;
    }
    const giocatore = { ordine: Number(c[2]), ruolo: c[3], nome: c[4], club: c[5], votoPagina: numero(c[6]), fantavotoPagina: numero(c[7]) };
    (c[1] === 'T' ? s.titolari : s.panchina).push(giocatore);
  }
  for (const s of squadre.values()) {
    s.titolari.sort((a, b) => a.ordine - b.ordine);
    s.panchina.sort((a, b) => a.ordine - b.ordine);
  }
  return [...squadre.values()];
}

// Giornata scritta nel file con una riga "#giornata;17" (facoltativa).
function giornataDelFile(testo) {
  const m = testo.match(/^#\s*giornata\s*;\s*(\d+)/im);
  return m ? Number(m[1]) : null;
}

module.exports = { leggiFormazioni, giornataDelFile };

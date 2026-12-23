// Calcola il punteggio di giornata di ogni squadra con le regole della lega.
const { normalizza, chiaveClub } = require('./voti');

// Indice dei voti per nome. Se piu' calciatori hanno lo stesso nome, sceglie per club e ruolo.
function creaIndice(voti) {
  const indice = new Map();
  for (const v of voti) {
    if (!indice.has(v.chiave)) indice.set(v.chiave, []);
    indice.get(v.chiave).push(v);
  }
  return indice;
}

function trovaVoto(indice, giocatore) {
  const candidati = indice.get(normalizza(giocatore.nome));
  if (!candidati) return null;
  if (candidati.length === 1) return candidati[0];
  const club = normalizza(giocatore.club);
  return candidati.find(c => normalizza(c.club) === club && c.ruolo === giocatore.ruolo)
    || candidati.find(c => normalizza(c.club) === club)
    || candidati.find(c => c.ruolo === giocatore.ruolo)
    || candidati[0];
}

// Voto e fantavoto di un calciatore. Restituisce null se non ha voto.
function fantavoto(v, regole, fonte) {
  if (!v) return null;
  const f = v.fonti[fonte];
  if (!f || f.voto === null) return null;
  let fv = f.voto
    + regole.gol * v.gol
    + regole.rigoreSegnato * v.rigoriSegnati
    + regole.assist * v.assist
    + regole.rigoreParato * v.rigoriParati
    + regole.golSubito * v.golSubiti
    + regole.autogol * v.autogol
    + regole.rigoreSbagliato * v.rigoriSbagliati;
  if (f.espulso) fv += regole.espulsione;
  else if (f.ammonito) fv += regole.ammonizione;
  if (v.ruolo === 'P' && v.golSubiti === 0) fv += regole.portaInviolata;
  return { voto: f.voto, fantavoto: fv };
}

function modificatoreDifesa(schierati, regole) {
  const portiere = schierati.find(g => g.ruolo === 'P');
  const difensori = schierati.filter(g => g.ruolo === 'D').map(g => g.voto).sort((a, b) => b - a);
  if (!portiere || difensori.length < 4) return 0;
  const media = (portiere.voto + difensori[0] + difensori[1] + difensori[2]) / 4;
  for (const [soglia, bonus] of regole.modificatoreDifesa) if (media >= soglia) return bonus;
  return 0;
}

// Stato di un calciatore: 'voto' (ha il voto), 'senza' (partita finita, niente voto),
// 'attesa' (la sua partita non ha ancora i voti).
// "giocati" e' l'insieme dei club con i voti pubblicati; se manca, la giornata e' finita.
function stato(g, indice, regole, fonte, giocati) {
  const v = trovaVoto(indice, g);
  const r = fantavoto(v, regole, fonte);
  if (r) return { tipo: 'voto', ...g, ...r };
  if (!giocati) return { tipo: 'senza' };
  const club = chiaveClub(v ? v.club : g.club);
  return { tipo: giocati.has(club) ? 'senza' : 'attesa' };
}

function calcolaSquadra(squadra, indice, regole, fonte, giocati) {
  const schierati = [];
  const usati = new Set();
  let sostituzioni = 0, senzaVoto = 0, inAttesa = 0;
  for (const titolare of squadra.titolari) {
    const t = stato(titolare, indice, regole, fonte, giocati);
    if (t.tipo === 'voto') { schierati.push(t); continue; }
    if (t.tipo === 'attesa') { inAttesa++; continue; }
    // Titolare senza voto: entra la prima riserva dello stesso ruolo, in ordine di panchina.
    let entrato = null, sospesa = false;
    if (sostituzioni < regole.maxSostituzioni) {
      for (const riserva of squadra.panchina) {
        if (usati.has(riserva.ordine) || riserva.ruolo !== titolare.ruolo) continue;
        const r = stato(riserva, indice, regole, fonte, giocati);
        if (r.tipo === 'attesa') { sospesa = true; usati.add(riserva.ordine); break; }
        if (r.tipo === 'voto') { entrato = r; usati.add(riserva.ordine); break; }
      }
    }
    if (entrato) { schierati.push({ ...entrato, entratoPer: titolare.nome }); sostituzioni++; }
    else if (sospesa) { inAttesa++; sostituzioni++; }
    else senzaVoto++;
  }
  const somma = schierati.reduce((t, g) => t + g.fantavoto, 0);
  const modificatore = modificatoreDifesa(schierati, regole);
  return { nome: squadra.nome, punteggio: somma + modificatore, somma, modificatore, sostituzioni, conVoto: schierati.length, senzaVoto, inAttesa, schierati };
}

function classifica(squadre, voti, regole, fonte, giocati) {
  const indice = creaIndice(voti);
  const risultati = squadre.map(s => calcolaSquadra(s, indice, regole, fonte, giocati));
  risultati.sort((a, b) => b.punteggio - a.punteggio || a.nome.localeCompare(b.nome));
  let posizione = 0, precedente = null;
  risultati.forEach((r, i) => {
    if (r.punteggio !== precedente) { posizione = i + 1; precedente = r.punteggio; }
    r.posizione = posizione;
  });
  return risultati;
}

module.exports = { classifica, calcolaSquadra, creaIndice, trovaVoto, fantavoto };

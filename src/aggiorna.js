// Calcola la classifica provvisoria della giornata e scrive il file del risultato.
// Uso: node src/aggiorna.js <formazioni.csv> <pagina-voti.html> <risultato.json> [giornata]
const fs = require('fs');
const path = require('path');
const { leggiVoti, clubConVoti, giornataDellaPagina } = require('./voti');
const { leggiFormazioni, giornataDelFile } = require('./formazioni');
const { classifica } = require('./calcolo');

const PARTITE_PER_GIORNATA = 10;
const config = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'config.json'), 'utf8'));
const [fileFormazioni, fileVoti, fileRisultato, giornataRichiesta] = process.argv.slice(2);

const testo = fs.readFileSync(fileFormazioni, 'utf8');
const squadre = leggiFormazioni(testo);
const html = fs.existsSync(fileVoti) ? fs.readFileSync(fileVoti, 'utf8') : '';
const giornata = Number(giornataRichiesta) || giornataDelFile(testo) || giornataDellaPagina(html);
const giornataVoti = giornataDellaPagina(html);

// Se la pagina dei voti e' di un'altra giornata, quella richiesta non ha ancora voti.
const voti = giornataVoti === giornata ? leggiVoti(html) : [];
const giocati = clubConVoti(voti, config.fonteVoti);
const partiteConVoti = Math.floor(giocati.size / 2);
const definitiva = partiteConVoti >= PARTITE_PER_GIORNATA;
const risultati = classifica(squadre, voti, config.regole, config.fonteVoti, definitiva ? null : giocati);

// Punteggio simulato: punti gia' fatti + 6 per ogni calciatore che deve ancora giocare.
// La posizione usa il simulato, cosi' il confronto e' corretto anche a giornata in corso.
const VOTO_SIMULATO = 6;
for (const r of risultati) r.simulato = r.punteggio + VOTO_SIMULATO * r.inAttesa;
risultati.sort((a, b) => b.simulato - a.simulato || b.punteggio - a.punteggio || a.nome.localeCompare(b.nome));
let pos = 0, prec = null;
risultati.forEach((r, i) => { if (r.simulato !== prec) { pos = i + 1; prec = r.simulato; } r.posizione = pos; });
const prima = risultati[0] ? risultati[0].simulato : 0;

const riga = r => ({ p: r.posizione, n: r.nome, pt: r.punteggio, sim: r.simulato, att: r.inAttesa });
const risultato = {
  giornata,
  aggiornato: new Date().toISOString(),
  partiteConVoti,
  partiteTotali: PARTITE_PER_GIORNATA,
  definitiva,
  squadre: risultati.length,
  mie: risultati.filter(r => config.mieSquadre.includes(r.nome)).map(r => ({
    nome: r.nome, posizione: r.posizione, punti: r.punteggio, simulato: r.simulato, inAttesa: r.inAttesa, distaccoDallaPrima: prima - r.simulato,
  })),
  classifica: risultati.map(riga),
};
// Se i dati sono uguali a quelli gia' scritti, il file non cambia (resta il vecchio orario).
const senzaOrario = r => JSON.stringify({ ...r, aggiornato: null });
let precedente = null;
try { precedente = JSON.parse(fs.readFileSync(fileRisultato, 'utf8')); } catch { /* primo calcolo */ }
if (precedente && senzaOrario(precedente) === senzaOrario(risultato)) {
  console.log('nessun cambiamento');
} else {
  fs.mkdirSync(path.dirname(path.resolve(fileRisultato)), { recursive: true });
  fs.writeFileSync(fileRisultato, JSON.stringify(risultato, null, 1) + '\n');
  console.log('risultato aggiornato');
}
console.log(`giornata ${giornata}: ${partiteConVoti}/${PARTITE_PER_GIORNATA} partite con voti, ${risultati.length} squadre`);
for (const m of risultato.mie) console.log(`  ${m.nome}: posizione ${m.posizione}, punti ${m.punti}, simulato ${m.simulato}, in attesa ${m.inAttesa}, distacco ${m.distaccoDallaPrima}`);

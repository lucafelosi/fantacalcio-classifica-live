// Legge la pagina pubblica dei voti di Fantacalcio e restituisce i calciatori.
// Ogni calciatore ha tre fonti di voto; "fonte" sceglie quale usare (0, 1 o 2).

const SENZA_VOTO = 55; // la pagina scrive 55 quando il calciatore non ha voto

function numero(testo) {
  if (testo === undefined || testo === null || testo === '') return null;
  const n = Number(String(testo).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

function normalizza(nome) {
  return String(nome)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/['’`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

// Converte i codici HTML (per esempio &#xE8; o &amp;) nei caratteri normali.
function decodifica(testo) {
  return String(testo)
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

function leggiVoti(html) {
  const calciatori = [];
  const righe = html.split('<div class="player-item cell">').slice(1);
  for (const pezzo of righe) {
    const riga = pezzo.split('</tr>')[0];
    const ruolo = (riga.match(/class="role" data-value="(\w)"/) || [])[1];
    const link = riga.match(/\/serie-a\/squadre\/([^/"]+)\/([^/"]+)\/(\d+)"/);
    const grezzo = (riga.match(/<span>([^<]+)<\/span>/) || [])[1];
    if (!ruolo || !grezzo) continue;
    const nome = decodifica(grezzo);
    const fonti = [];
    const re = /class="player-grade ([^"]*)" data-value="([^"]*)"/g;
    let m;
    while ((m = re.exec(riga))) {
      const voto = numero(m[2]);
      fonti.push({
        voto: voto === null || voto === SENZA_VOTO ? null : voto,
        ammonito: /yellow-card/.test(m[1]),
        espulso: /red-card/.test(m[1]),
      });
    }
    const eventi = {};
    const reB = /data-value="(\d+)" title="([^"]+)"/g;
    while ((m = reB.exec(riga))) eventi[m[2]] = Number(m[1]);
    calciatori.push({
      id: link ? Number(link[3]) : null,
      nome: nome.trim(),
      chiave: normalizza(nome),
      club: link ? link[1] : '',
      ruolo: ruolo.toUpperCase(),
      fonti,
      gol: eventi['Gol segnati'] || 0,
      golSubiti: eventi['Gol subiti'] || 0,
      autogol: eventi['Autoreti'] || 0,
      rigoriSegnati: eventi['Rigori segnati'] || 0,
      rigoriSbagliati: eventi['Rigori sbagliati'] || 0,
      rigoriParati: eventi['Rigori parati'] || 0,
      assist: eventi['Assist'] || 0,
    });
  }
  return calciatori;
}

// Club di Serie A che hanno gia' i voti pubblicati (partita finita).
function clubConVoti(voti, fonte) {
  const club = new Set();
  for (const v of voti) if (v.fonti[fonte] && v.fonti[fonte].voto !== null) club.add(chiaveClub(v.club));
  return club;
}

// Rende confrontabili "Hellas Verona" (lega) e "verona" (pagina dei voti).
function chiaveClub(nome) {
  const n = normalizza(nome).replace(/\b(hellas|ac|fc|us|ss|as|calcio)\b/g, '').replace(/\s+/g, '');
  return n;
}

// Numero della giornata scritto nel titolo della pagina dei voti.
function giornataDellaPagina(html) {
  const m = html.match(/<title>[^<]*?(\d+)\s*giornata/i);
  return m ? Number(m[1]) : null;
}

module.exports = { leggiVoti, normalizza, numero, clubConVoti, chiaveClub, giornataDellaPagina };

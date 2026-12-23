// Scarica dalla cartella Drive condivisa il file delle formazioni piu' recente.
// La cartella contiene file con nome "Formazioni_giornata_<numero>.csv".
// Uso: node src/drive.js <id-cartella> <file-di-uscita>   -> stampa il numero della giornata
const fs = require('fs');

async function testo(url) {
  const r = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!r.ok) throw new Error(`risposta ${r.status} da Drive`);
  return r.text();
}

async function elenco(cartella) {
  const html = await testo(`https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(cartella)}#list`);
  const file = [];
  const re = /id="entry-([\w-]+)"[\s\S]*?class="flip-entry-title">([^<]+)</g;
  let m;
  while ((m = re.exec(html))) file.push({ id: m[1], nome: m[2].trim() });
  return file;
}

async function main() {
  const [cartella, uscita] = process.argv.slice(2);
  if (!cartella) throw new Error('manca l\'identificativo della cartella Drive');
  const file = (await elenco(cartella))
    .map(f => ({ ...f, giornata: Number((f.nome.match(/giornata[_\s-]*(\d+)/i) || [])[1]) }))
    .filter(f => f.giornata && /\.csv$/i.test(f.nome))
    .sort((a, b) => b.giornata - a.giornata);
  if (!file.length) throw new Error('nessun file "Formazioni_giornata_<numero>.csv" nella cartella');
  const scelto = file[0];
  const csv = await testo(`https://drive.usercontent.google.com/download?id=${scelto.id}&export=download`);
  if (!/^\uFEFF?squadra;tipo;/i.test(csv)) throw new Error('il file scaricato non e\' un CSV di formazioni');
  fs.writeFileSync(uscita, csv);
  console.error(`formazioni: giornata ${scelto.giornata}, ${csv.split('\n').length} righe, ${file.length} file nella cartella`);
  console.log(scelto.giornata);
}

main().catch(e => { console.error('Errore Drive:', e.message); process.exit(1); });

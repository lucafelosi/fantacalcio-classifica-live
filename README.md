# fantacalcio-classifica-live

Calcola la classifica provvisoria di giornata di una lega di fantacalcio e la
scrive in `risultato.json`, letto da un widget sul telefono.

## Come funziona

1. Le formazioni di tutte le squadre stanno in una cartella Google Drive, in un
   file `Formazioni_giornata_<numero>.csv`, caricato una volta per giornata.
2. Ogni 15 minuti GitHub Actions scarica il file piu' recente e la pagina
   pubblica dei voti di Fantacalcio.
3. `src/calcolo.js` applica le regole della lega scritte in `config.json`
   (bonus, malus, massimo 5 sostituzioni pari ruolo, modificatore difesa).
4. Se il risultato cambia, `risultato.json` viene aggiornato.

Le formazioni non vengono salvate in questo archivio.

## Il file del risultato

- `punti`: somma dei calciatori che hanno gia' il voto
- `simulato`: punti + 6 per ogni calciatore che deve ancora giocare
- `posizione` e `distaccoDallaPrima`: calcolati sul punteggio simulato
- `definitiva`: vero quando tutte le partite hanno i voti

La classifica resta provvisoria fino al calcolo dell'amministratore della lega.

## Formato del file delle formazioni

    squadra;tipo;ordine;ruolo;calciatore;club;voto;fantavoto

`tipo` e' `T` (titolare) o `P` (panchina). `ordine` e' la posizione in lista.
Le colonne `voto` e `fantavoto` possono essere vuote: i voti arrivano dalla
pagina pubblica.

# FCO Recensioni Trattorini

App mobile-first in italiano per recensire i trattorini aeroportuali FCO.

## Funzioni

- Ricerca per codice mezzo, per esempio `AS05`
- Creazione guidata della scheda se il codice cercato non esiste
- Foto caricate dagli utenti
- Valutazione velocita, batteria e rumorosita
- Stato specchietti sinistro, centrale e destro con contorni SVG verde/arancione/rosso
- Difetti fatali in rosso e simbolo di pericolo accanto al codice
- Recensioni sotto la scheda principale
- Area admin protetta da codice a 4 cifre per approvare o eliminare recensioni
- Tema automatico giorno/notte tramite preferenza di sistema

## Sviluppo locale

```bash
npm install
npm run dev
```

Apri `http://127.0.0.1:5173/`.

Senza Vercel Blob configurato, l'app usa `localStorage` come fallback locale. Questo rende possibile sviluppare e provare l'interfaccia senza servizi esterni.

## Deploy su Vercel

1. Pubblica questo repository su GitHub.
2. Importa il repository in Vercel.
3. Aggiungi Vercel Blob al progetto.
4. Configura le variabili ambiente:

```bash
BLOB_READ_WRITE_TOKEN=...
ADMIN_PIN=2408
VITE_ADMIN_PIN=2408
```

`BLOB_READ_WRITE_TOKEN` abilita l'archivio condiviso per schede, immagini e recensioni. `ADMIN_PIN` protegge le azioni di moderazione sul server. `VITE_ADMIN_PIN` abilita lo sblocco dell'interfaccia admin nel client e deve avere lo stesso valore di `ADMIN_PIN`. Se mancano, entrambi usano `2408`.

## Comandi

```bash
npm run build
npm run lint
```

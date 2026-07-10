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
- Tema automatico giorno/notte in base all'ora locale
- Ricerca istantanea, filtri rapidi e segnali visivi per confrontare i mezzi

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
ADMIN_SESSION_SECRET=una-stringa-lunga-casuale
```

`BLOB_READ_WRITE_TOKEN` abilita l'archivio condiviso per schede, immagini e recensioni. `ADMIN_PIN` viene verificato solo dal server quando si apre l'area admin. `ADMIN_SESSION_SECRET` firma le sessioni admin temporanee; impostalo con un valore lungo e casuale. Nessun PIN viene incluso nel bundle del browser.

## Comandi

```bash
npm run build
npm run lint
```

# Mission Paris

Web app per un open day di francese destinato a bambini di 10 anni senza conoscenze pregresse.

## Esperienza

- escape room “Le secret des lumières” con quattro enigmi;
- protagonista realistica: Élise, ragazzina parigina di 10 anni;
- parole e pronuncia presentate prima della sfida;
- conto alla rovescia di 12 minuti senza eliminazione allo scadere;
- tappe su colori, oggetti, saluti e numeri;
- musica originale in stile valzer musette, regolabile;
- modalità a schermo intero e layout per PC, tablet e telefono;
- passaporto personale scaricabile in PNG;
- QR code per trasferire il passaporto dal PC al telefono;
- installazione come web app e funzionamento offline dopo il primo caricamento.

## Prova in locale

```bash
python -m http.server 8000
```

Apri poi `http://localhost:8000`.

## Pubblicazione con GitHub Pages

Carica i file nella radice del repository `mission-paris` e pubblica il branch `main` dalla cartella radice. L'app non usa servizi esterni o chiavi API.

## Audio

Per rispettare le regole dei browser, musica e schermo intero si attivano dopo il primo tocco. La pronuncia usa la voce francese del dispositivo (`fr-FR`), che può variare tra browser.

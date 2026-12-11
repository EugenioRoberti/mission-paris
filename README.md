# Mission Paris

Prototipo di web app per un open day di francese destinato a bambini di 10 anni senza conoscenze pregresse.

## Cosa contiene

- introduzione cinematografica ambientata a Parigi;
- protagonista-guida Élise;
- personalizzazione con il nome del visitatore;
- fase di scoperta con immagini e pronuncia francese;
- missione interattiva “La valise magique” con trascinamento e uso touch;
- colonna sonora originale in stile valzer parigino, voce ed effetti sonori;
- modalità a schermo intero attivata con il pulsante “Commencer”;
- punteggio, coriandoli e passaporto finale stampabile o scaricabile in PNG;
- QR code personale per trasferire il passaporto dal PC al telefono;
- modalità installabile e funzionamento offline dopo il primo caricamento.

## Prova in locale

Per una prova rapida puoi aprire direttamente `index.html` con Chrome o Edge. Il gioco funzionerà normalmente.

Per verificare anche installazione e modalità offline, avvia invece un piccolo server locale.

Con Python:

```bash
python -m http.server 8000
```

Poi apri `http://localhost:8000`.

## Pubblicazione con GitHub Pages

1. Crea un repository pubblico chiamato `mission-paris`.
2. Carica nella radice tutti i file e la cartella `assets`.
3. Apri **Settings → Pages**.
4. In **Build and deployment**, scegli **Deploy from a branch**.
5. Seleziona il branch `main`, cartella `/ (root)`, quindi salva.

L'app sarà disponibile all'indirizzo indicato da GitHub Pages.

## Note su audio e schermo intero

Per rispettare le regole dei browser, la musica e lo schermo intero si attivano con il primo clic su **Commencer**. La pronuncia usa la sintesi vocale del dispositivo (`fr-FR`), quindi la voce può cambiare leggermente tra Chrome, Edge, Android e iPad.

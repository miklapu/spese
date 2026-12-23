# Lash Studio — app PWA per Lashmaker

App web installabile su Android, pubblicabile come sito statico su Netlify. Non usa server applicativi né database online: clienti, schede e immagini vengono salvati in IndexedDB nel browser del dispositivo.

## Pubblicazione su Netlify

1. Estrai `lash-studio-netlify.zip` sul computer.
2. Vai su https://app.netlify.com/drop (accedi o crea un account Netlify).
3. Trascina la cartella `lash-studio` estratta nell'area di caricamento.
4. Attendi la pubblicazione e apri l'indirizzo HTTPS generato.

Non rinominare o spostare singoli file: `index.html`, `app.js`, `styles.css`, `manifest.webmanifest`, `service-worker.js` e `icons/` devono restare insieme.

## Installazione su Android

1. Apri l'indirizzo Netlify con Google Chrome su Android.
2. Dal menu ⋮ scegli **Installa app** oppure **Aggiungi a schermata Home**.
3. Conferma. Avvia Lash Studio dalla nuova icona.

## Funzioni

- Archivio clienti con numero progressivo automatico, nome, cognome e foto.
- Ricerca per nome, cognome o numero.
- Scheda cliente con note personali.
- Storico trattamenti: data, tecnica, effetto, curvatura, spessore, mappatura in cinque zone, note e foto.
- Modifica ed eliminazione di clienti e trattamenti.
- Backup completo JSON con fotografie e ripristino.

## Attenzione: archiviazione locale

I dati sono legati al browser/profilo Android in cui vengono creati. Non vengono sincronizzati automaticamente con altri dispositivi e non sono conservati da Netlify. Evita di cancellare i dati di Chrome o disinstallare/reimpostare il browser prima di aver esportato un backup. Il backup contiene dati personali e fotografie: conservalo in modo protetto.

Per passare a un altro telefono, esporta il backup dal vecchio dispositivo, trasferisci il file in modo sicuro e usa “Ripristina da backup” sul nuovo.

## Privacy e uso professionale

Questa versione è un archivio locale senza autenticazione. Chiunque abbia accesso al telefono sbloccato e al profilo del browser potrebbe vedere le schede. Chiedi alle clienti il consenso appropriato prima di raccogliere e conservare fotografie e informazioni; evita di inserire dati sanitari non necessari. Valuta le tue esigenze GDPR e la protezione del dispositivo.

## Nota tecnica

L'app usa IndexedDB e Service Worker, disponibili su HTTPS (Netlify fornisce HTTPS). La prima apertura richiede una connessione; dopo il caricamento iniziale, le risorse dell'app sono memorizzate nella cache e l'interfaccia può riaprirsi offline. L'eventuale disponibilità offline dipende dalle politiche del browser. Le immagini vengono ridimensionate e compresse in JPEG per contenere lo spazio utilizzato.

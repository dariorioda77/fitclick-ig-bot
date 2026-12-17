# Bot Instagram FitClick

Crea post e storie animate per l'Instagram di FitClick, te li manda per email da approvare e
pubblica solo quelli che approvi. Gira su GitHub Actions ogni 30 minuti: va anche con PC e
telefono spenti.

## Cadenza attuale

- **Post**: ogni martedì alle 12:00.
- **Reel**: giovedì e sabato alle 12:00 (dalla cartella `reel/`).
- **Storie** (video di 12 s): **ogni giorno** alle 12:00, ogni giorno un tipo diverso:

| Giorno | Tipo | Cosa mostra |
|---|---|---|
| lunedì | Consiglio del lunedì | 3 consigli pratici di gestione |
| martedì | Ti ritrovi? | un problema quotidiano del PT |
| mercoledì | Dentro l'app | una schermata vera di FitClick (in `public/app/`, dati DEMO) |
| giovedì | Anteprima del reel | 12 s del reel che esce quel giorno + "Guarda il reel" |
| venerdì | La domanda del cliente | chat col cliente, poi come risponde FitClick |
| sabato | Tu come fai? | domanda con 3 risposte: "rispondimi in DM col numero" |
| domenica | Prima / Dopo | a mano contro FitClick + "scrivimi PROVA in DM" |

  I tipi si cambiano in `bot/config.json` → `storie.formati`. Se scarti il reel del giovedì,
  la storia che lo annuncia viene scartata da sola.
- I contenuti vengono preparati **3 giorni prima** e li approvi dal CRM.

## Come approvi

**Dal CRM** (se su GitHub c'è il segreto `CRM_KEY`): apri il CRM di Dielle Consulting
(https://ods-click.onrender.com/crm) → **FitClick** → scheda **Instagram**. Ogni contenuto ha
anteprima, didascalia e tre bottoni: **Approva**, **Modifica** (scrivi cosa cambiare: il bot lo rifà e
torna lì; nei reel cambia solo la didascalia) e **Scarta**. Il bot legge le decisioni a ogni giro
(ogni 30 minuti). Con il CRM attivo non arrivano più email da approvare: solo un'email se qualcosa
si rompe mentre prepara un contenuto.

**Via email** (solo se `CRM_KEY` non c'è): ti arriva un'email con oggetto `[FitClick #...] Post/Storia da approvare – <giorno e ora>` e
l'anteprima allegata. **Rispondi all'email**:

| Rispondi | Cosa succede |
|---|---|
| `SI` | approvato: esce da solo all'ora indicata |
| `NO` | scartato: in quello spazio non esce nulla |
| qualsiasi frase (es. "parla delle schede", "titolo più corto") | lo rifaccio come chiedi e ti arriva la nuova versione |

Senza la tua risposta **non esce mai nulla**: all'ora di uscita diventa "scaduto".

## Dove vedi cosa è successo

- `REGISTRO.md`: tutto quello che il bot ha fatto, con data e ora (creati, approvati, pubblicati, errori).
- `coda/stato.json`: la coda completa; `coda/<id>/` contiene immagine o video e i testi.
- Dopo ogni pubblicazione ti arriva anche un'email con il link.

## Come cambiare la cadenza

Modifica `bot/config.json` (da GitHub: apri il file → matita → "Commit changes"):

```json
"post":   { "attivo": true, "giorniSettimana": ["martedi"], "ora": "12:00" },
"storie": { "attivo": true, "ogniGiorni": 1, "ora": "12:00", "dataPartenza": "2026-12-10",
            "formati": { "lunedi": "consiglio", "martedi": "ritrovi", "mercoledi": "app", "giovedi": "reel",
                         "venerdi": "chat", "sabato": "sondaggio", "domenica": "primadopo" } },
"anticipoGiorni": 3
```

- Più post a settimana: `"giorniSettimana": ["martedi", "venerdi"]`.
- Storie ogni giorno: `"ogniGiorni": 1`.
- Solo post o solo storie: metti `"attivo": false` sull'altro.

## Come fermarlo

- **Pausa veloce**: in `bot/config.json` metti `"botAttivo": false`. Non crea, non manda email, non pubblica.
- **Fermare solo la pubblicazione** (continua a prepararti i contenuti): `"pubblicazioneAttiva": false`.
- **Spegnerlo del tutto**: su GitHub → repository → Actions → "Sveglia del bot" → `...` → **Disable workflow** (è lei che lancia il giro ogni 30 minuti), e se vuoi anche "Bot Instagram FitClick".
  Per riaccenderlo: stesso menu → **Enable workflow**.

## Come lanciarlo a mano

GitHub → Actions → "Bot Instagram FitClick" → **Run workflow**:
- `giro`: fa subito un giro normale;
- `verifica`: controlla chiave Claude, email e Instagram **senza pubblicare** e ti manda l'esito per email.

## Le chiavi (segreti di GitHub)

Repository → Settings → Secrets and variables → Actions:

| Nome | Cos'è |
|---|---|
| `ANTHROPIC_API_KEY` | chiave API di Claude (console.anthropic.com), costo a consumo |
| `GMAIL_USER` | l'indirizzo Gmail che manda e legge le email |
| `GMAIL_APP_PASSWORD` | "password per le app" di Google (16 lettere), non la password dell'account |
| `EMAIL_DESTINATARIO` | facoltativo: chi approva, se diverso da `GMAIL_USER` |
| `IG_ACCESS_TOKEN` | token Meta con permesso di pubblicare su Instagram |
| `IG_USER_ID` | facoltativo: il bot lo ricava dal token |
| `CRM_KEY` | la chiave dei webhook del CRM (Impostazioni del CRM): con questa si approva dal CRM invece che via email |
| `CRM_URL` | facoltativo: indirizzo del CRM, di default `https://ods-click.onrender.com` |

## Regole sui contenuti

Testi scritti da Claude con tono professionale sobrio, solo funzioni reali di FitClick
(`bot/fatti-fitclick.md`), niente numeri o testimonianze inventati, mai "gratis",
CTA "PROVA 14 GIORNI". Il bot controlla queste regole da solo e fa riscrivere il testo
se non le rispetta. Temi a rotazione: problema → soluzione → consiglio → funzione.

Grafica variabile: 6 layout per i post, 6 per le storie, 5 sfondi, 4 stili di animazione,
rimescolati a ogni giro così due contenuti di fila non si somigliano.

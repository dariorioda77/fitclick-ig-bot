# Reel pronti

Ogni Reel è una cartella qui dentro (`001-nome`, `002-nome`, ...), pubblicate a rotazione in ordine di nome:

- `video.mp4`: il video rimontato, verticale 9:16
- `copertina.jpg`: la copertina (da Canva)
- `reel.json`: `{ "titolo": "...", "didascalia": "..." }`

Escono giovedì e sabato alle 12 (`reel` in `bot/config.json`), sempre dopo il tuo SI via email.
Rispondendo con una frase diversa da SI/NO, il bot riscrive solo la didascalia.

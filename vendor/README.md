# vendor/

Reserved for `makefun-game.ts` from the official make.fun game kit.

Per the build coordinator's instruction, the kit file is copied into this
folder **unchanged by the coordinator** at submission time (it was not
downloaded or executed during this build session). The game builds and runs
fully without it: `node main.ts` writes `game/index.html` + `game/dossier.json`
from `src/index.html`, and the game itself is a single static offline HTML file.

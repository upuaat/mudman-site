# The Mud Man 1.0-JCB

Drilling fluids field app. Plain HTML and JavaScript: no build step, no server, no accounts. Entries stay on the phone.

| File | What is in it |
|---|---|
| `engine.js` | Units, constants and every calculator (`CALCS`) |
| `content.js` | Test procedures (`TESTS`), problems (`FIXES`), tables, starting product list |
| `app.js` | Screens, storage, timers, mud log, user-made tools |
| `index.html` | Page and styles |
| `sw.js` | Offline copy. **Change `V` with every release** |
| `test.js`, `check.js` | Run `node test.js && node check.js` before every release |

## Add a calculator
Copy a short object in `CALCS` (start with `hydro`). Give it a new `id` and a group `g`.
Inputs arrive in base units (SG, m, in, m³, L/min, bar, kg, kg/m³, °C, Pa); the app converts for the screen.
Return `o` (results), `w` (working), `n` (notes) and `c` (a check). It then shows up in lists and search by itself.

## Release
1. Raise `VERSION` in `app.js` and `V` in `sw.js`.
2. Run the tests.
3. Push. Phones update the next time they open the app with a signal, and show it on the opening after that.

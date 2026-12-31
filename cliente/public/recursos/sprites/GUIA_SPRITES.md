# Pack Oficial de Sprites 2D (Pokémon Blanco y Negro) — Metaverso UCAB

Todos los sprites de esta carpeta tienen **fondo 100% transparente** y recorte exacto al píxel (rip oficial de Nintendo DS por Barubary), listos para usar en **Phaser 3** (`FilterMode.NEAREST`) o en interfaces HTML (`image-rendering: pixelated`).

---

## 1. Hojas de Caminata Overworld (`256x256 px` · Grilla `4x4` de `64x64 px`)

Archivos listos para `this.load.spritesheet(clave, ruta, { frameWidth: 64, frameHeight: 64 })`:

* `walk_hilbert.png` — Protagonista Masculino (*Hilbert*)
* `walk_hilda.png` — Protagonista Femenina (*Hilda / Liza*)
* `walk_cheren.png` — Estudiante Universitario (*Cheren*, blazer azul)
* `walk_n.png` — Estudiante (*N*, gorra y camisa blanca)
* `walk_bianca.png` — Estudiante Universitaria (*Bel*, boina verde)
* `walk_encina.png` — Profesora / Guía (*Prof. Encina*)

### Guía de Filas y Columnas (Estándar para Jugadores y NPCs)
| Fila | Frames | Dirección |
| :---: | :---: | :--- |
| **Fila 0** | `0, 1, 2, 3` | **Abajo (`↓`)** — `0` y `2` = Quieto, `1` = Paso izq., `3` = Paso der. |
| **Fila 1** | `4, 5, 6, 7` | **Izquierda (`←`)** — `4` y `6` = Quieto, `5` = Paso 1, `7` = Paso 2 |
| **Fila 2** | `8, 9, 10, 11` | **Derecha (`→`)** — `8` y `10` = Quieto, `9` = Paso 1, `11` = Paso 2 |
| **Fila 3** | `12, 13, 14, 15` | **Arriba (`↑`)** — `12` y `14` = Quieto, `13` = Paso 1, `15` = Paso 2 |

---

## 2. Retratos de Cuerpo Completo / Diálogos NPC (`trainer_*.png`)

Ideales para cuadros de diálogo de **NPCs Guías / Reactivos**, minijuegos, tienda y perfiles:

* **Estudiantes y Protagonistas:** `trainer_hilbert.png`, `trainer_hilda.png`, `trainer_cheren.png`, `trainer_bianca.png`, `trainer_n.png`, `trainer_estudiante_m.png`, `trainer_estudiante_f.png`, `trainer_joven.png`, `trainer_mochilero.png`, `trainer_mochilera.png`, `trainer_tesista_m.png`, `trainer_tesista_f.png`, `trainer_audifonos_f.png`, `trainer_cultura_f.png`, `trainer_deportista_f.png`, `trainer_abrigo_f.png`
* **Profesores, Bibliotecaria y Guías UCAB:** `trainer_bibliotecaria.png`, `trainer_profesor.png`, `trainer_profesora.png`, `trainer_guia_m.png`, `trainer_guia_f.png`, `trainer_salud_f.png`

---

## 3. Hojas Originales Completas (`/originales`)

* `originales/protagonistas_pokemon_bw.png` — Todos los frames extra (correr, saludar, bicicleta, poses) de Hilbert y Hilda.
* `originales/entrenadores_pokemon_bw.png` — Los 96 entrenadores completos en celdas exactas de `86x128 px`.

#  Metaverso UCAB Guayana

> Proyecto Final de la cátedra **Tópicos Especiales de Programación**  
> Escuela de Ingeniería Informática — **Universidad Católica Andrés Bello (UCAB), Extensión Guayana**  
> **Entrega final:** 06/01/2027 (`tag v1.0-final`)

---

## Descripción del Proyecto

**Metaverso UCAB Guayana** es una aplicación web multijugador 2D en tiempo real inspirada en mundos virtuales clásicos como **Club Penguin** (cámara frontal 2D con profundidad por eje `Y`). El sistema recrea espacios del campus universitario donde múltiples usuarios pueden conectarse simultáneamente con avatares personalizables, recorrer salas temáticas aisladas, chatear en tiempo real, interactuar con NPCs dinámicos y completar minijuegos educativos basados en los **Objetivos de Desarrollo Sostenible (ODS)**.

###  Salas Temáticas Asignadas
1. **Biblioteca (Piso 2)** (`biblioteca-p2`)
   * **Minijuego 1 (ODS 4 — Educación de Calidad):** *Detector de Fuentes Académicas* (validación de fuentes confiables vs. desinformación).
   * **Minijuego 2 (ODS 4 / ODS 16 — Educación de Calidad y Normas Justas):** *¡Carnet, Por Favor! (Control de Salas UCAB)* — estilo *Papers, Please* en el mostrador de solicitud de salas de estudio, validando carnets UCAB vs. documentos inválidos/falsos o cédulas mediante Programación Funcional pura.
2. **Desarrollo Estudiantil** (`desarrollo-estudiantil`)
   * **Minijuego 3 (ODS 3 y ODS 10 — Bienestar y Reducción de Desigualdades):** *Kits Solidarios UCAB* (emparejamiento/organización de insumos comunitarios).

*(El mapa general del campus permite acceder únicamente a estas dos salas; el resto de edificaciones del campus muestran un banner de **"En construcción"**).*

---

## Enlace del Proyecto Desplegado

* **URL de Producción:** `[PENDIENTE - Insertar URL de Vercel al desplegar]`
* **API / WebSockets:** `[PENDIENTE - Insertar URL de Render/Railway al desplegar]`
* **Informe Técnico (PDF):** Ubicado en [`/docs`](./docs)

---

##  Stack Tecnológico (100% TypeScript)

Todo el ecosistema del proyecto (Frontend, Backend y Tipos Compartidos) está desarrollado en **TypeScript en modo estricto (`"strict": true`)**, garantizando seguridad de tipos, mantenibilidad y reutilización entre cliente y servidor.

| Capa | Tecnología | Propósito |
| :--- | :--- | :--- |
| **Lenguaje Principal** | **TypeScript 5+** | Tipado estático fuerte, interfaces inmutables, genéricos y decoradores en todo el monorepo. |
| **Motor 2D (Cliente)** | **Phaser 3** + **Vite** | Renderizado 2D estilo *Club Penguin*, colisiones, *click-to-move*, *depth sorting* y animaciones. |
| **Diseño de Mapas** | **Tiled Map Editor** (Ortogonal) / Assets 2D | Modelado de capas (`Suelo`, `Obstaculos`, `Zonas`) exportado en JSON para Phaser 3. |
| **Interfaz Web (UI/HUD)** | **HTML5 + Tailwind CSS** | Pantallas responsive de Login, Registro, Personalización, Inventario, Chat y Modales de Minijuegos. |
| **Backend (HTTP + RT)** | **Node.js + Express + Socket.io** | API RESTful para persistencia/auth y WebSockets con salas aisladas en tiempo real. |
| **POA (Aspectos)** | **`@aspectjs/core` + `@aspectjs/common`** | Decoradores y aspectos reales (`@Auditable`, `@MeasureTime`) + middlewares de seguridad. |
| **Base de Datos y ORM** | **PostgreSQL + Prisma ORM** | Persistencia tipada y transacciones atómicas para prevenir condiciones de carrera. |
| **Despliegue Cloud** | **Vercel** (Front) + **Render/Railway** (Back) + **Supabase/Neon** (BD) | Infraestructura pública accesible desde cualquier navegador con soporte WebSockets. |

---

## Paradigmas y Principios de Ingeniería Aplicados

* **Programación Funcional:** Funciones puras, inmutabilidad y funciones de orden superior (`map`, `filter`, `reduce`, composición) en el filtro de palabras prohibidas del chat, procesamiento del inventario y reglas/puntajes de los minijuegos ODS.
* **Programación Orientada a Eventos y Asíncrona:** Arquitectura *Event-Driven* y *Pub-Sub* mediante Socket.io (aislamiento por salas), *EventBus* desacoplado en cliente, `async/await` con manejo riguroso de errores y **transacciones atómicas** en BD para eliminar condiciones de carrera.
* **Sistema de Tipos y Programación Genérica:** Tipado estricto compartido en `/compartido` (`PaqueteSocket<T>`, `RespuestaApi<T>`) y **herencia paramétrica** en el backend (`RepositorioBase<T>` → `RepositorioUsuario`, `RepositorioInventario`, `RepositorioPuntaje`).
* **Programación Orientada a Aspectos (POA):** Eliminación de *Code Scattering* y *Code Tangling* mediante aspectos con `@aspectjs/core` (`@Aspect()`, `@Around()`, `AnnotationFactory`, `getWeaver()`) para auditoría, medición de tiempos y middlewares de autenticación JWT.
* **Patrones de Diseño:** Repository, Observer/Pub-Sub, State (estados del avatar), Strategy (reglas de minijuegos) y Factory (creación de entidades/escenas).

---

## Estructura del Monorepo

```text
MetaversoUCAB/
├── docs/                              # Informe Técnico final en PDF (20-25 págs.) y diagramas
├── compartido/                        # Código TypeScript compartido entre cliente y servidor
│   ├── tipos/                         # Interfaces estrictas y tipos genéricos (PaqueteSocket<T>, RespuestaApi<T>)
│   ├── constantes/                    # IDs de salas ('biblioteca-p2', 'desarrollo-estudiantil') y lista negra
│   └── funcional/                     # Funciones puras (filtro de chat y cálculo de puntajes ODS)
│
├── servidor/                          # Backend en TypeScript (Node.js + Express + Socket.io + Prisma)
│   ├── prisma/                        # Esquema schema.prisma y migraciones PostgreSQL
│   └── src/
│       ├── aspectos/                  # Aspectos @aspectjs (@Auditable, @MedirTiempo) y Weaver
│       ├── base_datos/                # RepositorioBase<T> y repositorios concretos
│       ├── middlewares/               # Autenticación JWT y manejo transversal de errores
│       ├── salas/                     # Aislamiento lógico de salas (biblioteca-p2 / desarrollo-estudiantil)
│       ├── rutas/                     # API RESTful (autenticacion, avatar, inventario, recompensas)
│       ├── servicios/                 # Lógica de negocio y control de concurrencia / transacciones
│       └── sockets/                   # Manejadores de eventos en tiempo real (movimiento, chat, acciones)
│
├── cliente/                           # Frontend en TypeScript (Vite + Phaser 3 + Tailwind CSS)
│   ├── public/recursos/               # Mapas (Campus, Biblioteca, Desarrollo), tilesets y sprites 2D
│   └── src/
│       ├── entidades/                 # Jugador.ts, NPC.ts, BurbujaChat.ts
│       ├── minijuegos/                # Minijuegos ODS (biblioteca-fuentes, biblioteca-salas, desarrollo-kits)
│       ├── red/                       # Cliente HTTP (REST) y cliente Socket.io tipado
│       ├── escenas/                   # EscenaCampus.ts, EscenaBiblioteca.ts, EscenaDesarrollo.ts
│       └── interfaz/                  # Interfaces HTML/Tailwind (autenticacion, avatar, inventario, chat, hud)
│
├── README.md
└── .gitignore
```

---

## Equipo y Organización de Tareas

Cada integrante es responsable de un módulo independiente en TypeScript con su propia rama de trabajo, asegurando trazabilidad individual equitativa en GitHub:

### 1. Elliooth Kizer — *Base de Datos, API REST, Concurrencia, Minijuego Control de Salas e Infraestructura*
* **Rama:** `feature/elliooth-base-datos`
* **Carpetas:** `/compartido/tipos`, `/servidor/prisma`, `/servidor/src/base_datos`, `/servidor/src/rutas`, `/servidor/src/servicios`, `/cliente/src/minijuegos/biblioteca-salas`
* **Tareas:**
  - [x] Inicializar repositorio, ramas (`main`/`develop`), agregar a las profesoras y definir los tipos compartidos en `/compartido/tipos`.
  - [x] Modelar y migrar la base de datos en PostgreSQL + Prisma (`Usuario`, `Avatar`, `ItemCatalogo`, `ItemUsuario`, `PuntajeMinijuego`) + catálogo inicial (`seed.ts`).
  - [x] Implementar `RepositorioBase<T>` con **herencia paramétrica** (`RepositorioUsuario`).
  - [x] Desarrollar API RESTful en Express + TS: registro/login (`bcrypt` + JWT), perfil/personalización de avatar, inventario, compras y acreditación de recompensas.
  - [x] Implementar prevención de **condiciones de carrera** con transacciones atómicas (`prisma.$transaction`) y cola secuencial por usuario (`ControlConcurrencia`).
  - [x] Construir el **Minijuego estilo *Papers, Please* en el mostrador de Biblioteca Piso 2 (ODS 4 / ODS 16)**: *¡Carnet, Por Favor! (Control de Salas UCAB)* con retratos 2D, sellos animados y **Programación Funcional pura** (`map`/`filter`/`reduce`).
  - [ ] Configurar despliegue en producción (BD + Backend + Frontend) y documentación final del enlace en `README.md`.

### 2. Bárbara García — *WebSockets (Salas Aisladas), POA (`@aspectjs`), Chat Funcional y Minijuego ODS 1*
* **Rama:** `feature/barbara-tiempo-real-poa`
* **Carpetas:** `/servidor/src/sockets`, `/servidor/src/salas`, `/servidor/src/aspectos`, `/compartido/funcional`, `/cliente/src/interfaz/chat`, `/cliente/src/minijuegos/biblioteca-fuentes`
* **Tareas:**
  - [ ] Implementar servidor Socket.io en TypeScript con `PaqueteSocket<T>` y **aislamiento estricto de salas** (`biblioteca-p2` y `desarrollo-estudiantil`).
  - [ ] Sincronizar en tiempo real: entrada/salida de sala, coordenadas de movimiento, cambios estéticos, animaciones y emojis flotantes.
  - [ ] Implementar **POA con `@aspectjs/core`** (`@Auditable()`, `@MedirTiempo()`) y middlewares transversales de autenticación JWT en HTTP/Sockets.
  - [ ] Programar el **filtro de palabras prohibidas con Programación Funcional pura** (inmutabilidad, composición, `map`/`filter`/`reduce`).
  - [ ] Desarrollar el **chat en tiempo real** en el cliente con **burbujas de diálogo flotantes** sobre los avatares.
  - [ ] Construir el **Minijuego ODS 4 (Biblioteca Piso 2)**: *Detector de Fuentes Académicas* con cálculo funcional puro y acreditación de monedas.

### 3. Daniela Gómez — *Mapas (Estilo Club Penguin), Phaser 3 y Movimiento del Avatar*
* **Rama:** `feature/daniela-mapas-phaser`
* **Carpetas:** `/cliente/public/recursos`, `/cliente/src/escenas`, `/cliente/src/entidades/Jugador.ts`, `/cliente/src/interfaz/hud`
* **Tareas:**
  - [ ] Diseñar y programar el **Mapa del Campus UCAB Guayana** (`EscenaCampus`): acceso activo solo a *Biblioteca (Piso 2)* y *Desarrollo Estudiantil*; resto de zonas con banner **"En construcción"**.
  - [ ] Crear los 2 escenarios 2D estilo *Club Penguin* (`1280x720`, vista frontal ortogonal) con zonas caminables, colisiones y puntos de interés (`SpawnPoint`, `SalidaCampus`, `NPC_Guia`, `NPC_Reactivo`, `Zona_Minijuego`, `Zona_Mostrador_Salas`, `Objeto_Sala`).
  - [ ] Implementar `EscenaBiblioteca` y `EscenaDesarrollo` en Phaser 3 con *depth sorting* (`setDepth(y)`).
  - [ ] Implementar movimiento **Click-to-Move 2D** y renderizado sincronizado de jugadores locales y remotos con su ropa/colores.
  - [ ] Implementar barra HUD de acciones rápidas: **bailar, saludar, sentarse** y **emojis flotantes** sobre la cabeza del avatar.

### 4. Nataly Rodríguez — *UI Web (Acceso/Avatar/Inventario), NPCs Vivos y Minijuego ODS 2*
* **Rama:** `feature/nataly-interfaz-npcs`
* **Carpetas:** `/cliente/src/interfaz/autenticacion`, `/cliente/src/interfaz/avatar`, `/cliente/src/interfaz/inventario`, `/cliente/src/entidades/NPC.ts`, `/cliente/src/minijuegos/desarrollo-kits`
* **Tareas:**
  - [ ] Crear formularios responsive (HTML5 + Tailwind CSS) de **Inicio de Sesión** y **Registro** conectados a la API REST.
  - [ ] Desarrollar el modal de **Personalización de Avatar** (colores, ropa y accesorios persistentes en BD).
  - [ ] Desarrollar el modal de **Inventario** (monedas, objetos encontrados en salas, ítems estéticos e historial de puntajes) con filtros funcionales inmutables.
  - [ ] Programar los **NPCs vivos** en ambas salas:
    * 2 **NPCs Guías** (*Lic. Carmen* en Biblioteca y *Prof. Andrés* en Desarrollo Estudiantil) con cuadros de diálogo interactivos que explican e inician cada minijuego.
    * 2 **NPCs Reactivos** (*Estudiante Tesista* y *Delegada Estudiantil*) que cambian de posición y emiten diálogos aleatorios.
  - [ ] Construir el **Minijuego ODS 3 / ODS 10 (Desarrollo Estudiantil)**: *Kits Solidarios UCAB* con cálculo funcional puro y acreditación de monedas.

---

## Endpoints de la API REST (Listos para integrar)

Todas las respuestas siguen el formato genérico `RespuestaApi<T>`: `{ exito, datos?, mensaje?, marcaTiempo }`.  
Las rutas privadas requieren la cabecera: `Authorization: Bearer <token_jwt>`.

| Método | Ruta | Auth | Cuerpo JSON / Uso |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/salud` | No | Verifica que el servidor esté activo. |
| `POST` | `/api/autenticacion/registro` | No | `{ "nombreUsuario", "correo", "contrasena" }` → crea usuario + avatar y devuelve `token`. |
| `POST` | `/api/autenticacion/login` | No | `{ "identificador", "contrasena" }` → inicia sesión por correo o usuario y devuelve `token`. |
| `GET` | `/api/avatar` | Sí | Obtiene `{ colorPiel, colorRopa, ropaId, accesorioId }` del usuario autenticado. |
| `PUT` | `/api/avatar` | Sí | `{ "colorPiel?", "colorRopa?", "ropaId?", "accesorioId?" }` → guarda personalización. |
| `GET` | `/api/inventario` | Sí | Devuelve `{ monedas, items, catalogo, puntajesRecientes }`. |
| `POST` | `/api/inventario/recompensa` | Sí | `{ "salaId", "minijuegoCodigo", "puntaje", "monedasGanadas" }` → acredita monedas sin condiciones de carrera. |
| `POST` | `/api/inventario/objeto-sala` | Sí | `{ "codigoItem" }` (ej. `"carnet-dorado"` o `"pin-voluntariado"`) → guarda objeto encontrado en sala. |
| `POST` | `/api/inventario/comprar` | Sí | `{ "codigoItem" }` → compra ítem del catálogo descontando monedas de forma atómica. |

---

## Metodología de Trabajo en GitHub

Para cumplir con el **Esquema de Evaluación Continua** de la cátedra:

1. **Ramas protegidas:**
   * `main`: Solo código estable y desplegable. Se congela el **06/01/2027** con el tag **`v1.0-final`**.
   * `develop`: Rama principal de integración continua.
   * `feature/<nombre>-<modulo>`: Cada integrante trabaja exclusivamente en su rama y solicita **Pull Request** hacia `develop`.
2. **Commits progresivos y trazables:**
   * Cada integrante realiza commits frecuentes desde su propia cuenta de GitHub (prohibidas las entregas masivas de última hora).
3. **Convención formal de mensajes (Conventional Commits):**
   * `feat(modulo): descripcion clara del cambio`
   * `fix(modulo): correccion especifica realizada`
   * `refactor(modulo): mejora interna sin cambiar comportamiento`
   * `docs(modulo): actualizacion de documentacion o informe`

---

## Cronograma de Hitos (21 Dic 2026 — 06 Ene 2027)

| Hito | Fechas | Objetivo Principal |
| :--- | :--- | :--- |
| **Hito 1 — Cimientos** | 21 – 24 Dic | Repo configurado, `/compartido/tipos`, BD + Auth REST, Socket.io básico, Mapa Campus y primer escenario en Phaser. |
| **Hito 2 — Núcleo Multijugador** | 26 – 30 Dic | Salas aisladas, *click-to-move* sincronizado, Chat con burbujas + filtro funcional, POA (`@aspectjs`), Personalización e Inventario. |
| **Hito 3 — Gameplay y Despliegue** | 31 Dic – 03 Ene | 4 NPCs activos, Minijuegos ODS acreditando sin race conditions, animaciones/emojis y **despliegue en producción**. |
| **Hito 4 — Cierre e Informe** | 04 – 06 Ene | Pruebas con los 4 en producción, capturas, Informe PDF (20–25 págs.) en `/docs`, merge a `main` y tag **`v1.0-final`**. |

---

##  Instalación y Ejecución Local

### Prerrequisitos
* **Node.js** `v18+` y **npm**
* Instancia de **PostgreSQL** (local o Supabase/Neon)

### 1. Clonar el repositorio
```bash
git clone https://github.com/<usuario>/MetaversoUCAB.git
cd MetaversoUCAB
```

### 2. Configurar variables de entorno
Crear `servidor/.env`:
```env
PORT=3000
DATABASE_URL="postgresql://usuario:password@localhost:5432/metaverso_ucab"
JWT_SECRET="tu_clave_secreta_jwt"
CLIENT_URL="http://localhost:5173"
```

Crear `cliente/.env`:
```env
VITE_API_URL="http://localhost:3000"
VITE_SOCKET_URL="http://localhost:3000"
```

### 3. Instalar dependencias y migrar la base de datos
```bash
# Backend
cd servidor
npm install
npx prisma migrate dev --name inicio

# Frontend
cd ../cliente
npm install
```

### 4. Ejecutar en desarrollo
```bash
# Terminal 1 - Servidor (Express + Socket.io + AspectJS)
cd servidor && npm run dev

# Terminal 2 - Cliente (Vite + Phaser 3 + TypeScript)
cd cliente && npm run dev
```

---

## 👩‍🏫 Auditoría Académica
* **Prof. Jannelly Bello** — `jbelloch@gmail.com`
* **Prof. Noraimar Mora** — `noraimar.mora@gmail.com`

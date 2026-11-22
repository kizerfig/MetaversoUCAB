# 🌐 Metaverso UCAB Guayana

> Proyecto semestral de la cátedra **Tópicos Especiales de Programación** — Escuela de Ingeniería Informática, **Universidad Católica Andrés Bello (UCAB) - Extensión Guayana**.

---

## 📌 Descripción General

El **Metaverso UCAB Guayana** es una plataforma web 2D multijugador en tiempo real inspirada en la arquitectura de mundos virtuales habitables como *Habbo Hotel* y *Club Penguin*. El sistema recrea espacios emblemáticos del campus universitario donde los usuarios pueden interactuar mediante avatares personalizables, comunicarse en salas temáticas aisladas y participar en minijuegos formativos basados en los **Objetivos de Desarrollo Sostenible (ODS)**.

El objetivo central del proyecto es la aplicación práctica y transversal de arquitecturas concurrentes, modelos desacoplados y los diversos paradigmas de desarrollo de software modernos.

---

## 🚀 Enlace del Proyecto Desplegado

* **Aplicación en Producción:** [https://tu-metaverso-ucab.onrender.com](https://tu-metaverso-ucab.onrender.com) *(URL de despliegue)*
* **Estado del Servidor:** [![Status](https://img.shields.io/badge/status-online-brightgreen)]()

---

## 🛠️ Stack Tecnológico

El proyecto está diseñado sobre un ecosistema unificado en **TypeScript** tanto en el cliente como en el servidor, garantizando consistencia y tipado estricto extremo:

### Frontend (Cliente Web)
* **Lenguaje:** [TypeScript](https://www.typescriptlang.org/)
* **Motor Gráfico 2D:** [Phaser 3](https://phaser.io/) (Renderizado Canvas/WebGL, gestión de spritesheets, cámaras y mapas de baldosas).
* **Diseño de Escenarios:** [Tiled Map Editor](https://www.mapeditor.org/) (Modelado de capas y colisiones de las salas).
* **Capa de Interfaz (UI):** HTML5 Canvas superpuesto con CSS3 / Tailwind para el chat, inventario y menús modales.
* **Cliente de Red:** Socket.io-Client (comunicación bidireccional basada en eventos).

### Backend (Servidor de Eventos y Lógica)
* **Entorno de Ejecución:** [Node.js](https://nodejs.org/)
* **Framework Web:** Express.js / Fastify con TypeScript.
* **Red en Tiempo Real:** [Socket.io](https://socket.io/) (Manejo de salas aisladas, sincronización de estados y difusión de eventos).
* **Seguridad y Aspectos:** Middlewares transversales (AOP) para validación de sesiones JWT, rate-limiting y auditoría.

### Persistencia y Base de Datos
* **Base de Datos:** PostgreSQL (alojada en Supabase / Neon / Render).
* **ORM:** [Prisma ORM](https://www.prisma.io/) (Definición de modelos fuertemente tipados, migraciones y transacciones atómicas para prevenir condiciones de carrera).

### Infraestructura y Despliegue
* **Alojamiento Frontend:** Vercel / Netlify.
* **Alojamiento Backend:** Render / Railway (con soporte para WebSockets en producción).
* **Control de Versiones:** Git y GitHub con integración y auditoría continua.

---

## 🧠 Paradigmas y Principios de Ingeniería Aplicados

El desarrollo implementa de manera estricta los requerimientos paradigmáticos de la materia:

* **Programación Funcional:** Funciones puras, inmutabilidad de datos y funciones de orden superior (`map`, `filter`, `reduce`) utilizadas en el filtrado de palabras del chat, procesamiento del inventario y reglas de los minijuegos.
* **Programación Orientada a Eventos y Asincronía:** Arquitectura desacoplada en tiempo real mediante WebSockets, promesas, flujos `async/await` y control riguroso de condiciones de carrera en transacciones de monedas/puntos.
* **Sistemas de Tipos Fuertes y Genéricos:** Estructuras fuertemente tipadas y uso de tipos genéricos compartidos (`/shared`) entre cliente y servidor para paquetes de red y eventos.
* **Programación Orientada a Aspectos (AOP):** Interceptores y middlewares transversales para registro (logging), telemetría de tiempos de respuesta, autenticación y auditoría sin alterar la lógica de negocio.
* **Patrones de Diseño:** Implementación de patrones de software (Observer, State, Factory, Pub-Sub) para mantener alta cohesión y bajo acoplamiento.

---

## 👥 Integrantes del Equipo

* **Estudiante 1:** Nombre Completo — `correo@ucab.edu.ve` — [@usuarioGithub1](https://github.com/usuario1)
* **Estudiante 2:** Nombre Completo — `correo@ucab.edu.ve` — [@usuarioGithub2](https://github.com/usuario2)
* **Estudiante 3:** Nombre Completo — `correo@ucab.edu.ve` — [@usuarioGithub3](https://github.com/usuario3)
* **Estudiante 4:** Nombre Completo — `correo@ucab.edu.ve` — [@usuarioGithub4](https://github.com/usuario4)

---

## 💻 Instrucciones para Ejecución Local

### Prerrequisitos
* Node.js v18.0.0 o superior
* Gestor de paquetes npm o pnpm
* Base de datos PostgreSQL (local o instancia en la nube)

### 1. Clonar el repositorio
```bash
git clone https://github.com/tu-usuario/metaverso-ucab.git
cd metaverso-ucab
```

### 2. Configurar variables de entorno
Crear un archivo `.env` en la raíz (o dentro de `/server`) guiándose del ejemplo:
```env
PORT=3000
DATABASE_URL="postgresql://usuario:password@localhost:5432/metaverso_ucab"
JWT_SECRET="clave_secreta_para_tokens"
CLIENT_URL="http://localhost:5173"
```

### 3. Instalar dependencias
```bash
npm install
```

### 4. Inicializar base de datos
```bash
npx prisma migrate dev --name init
```

### 5. Iniciar en modo desarrollo
```bash
# Iniciar servidor y cliente simultáneamente
npm run dev
```

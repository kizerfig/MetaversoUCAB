-- CreateTable
CREATE TABLE "Usuario" (
    "id" TEXT NOT NULL,
    "nombreUsuario" TEXT NOT NULL,
    "correo" TEXT NOT NULL,
    "contrasenaHash" TEXT NOT NULL,
    "monedas" INTEGER NOT NULL DEFAULT 0,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Avatar" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "colorPiel" TEXT NOT NULL DEFAULT '#f1c27d',
    "colorRopa" TEXT NOT NULL DEFAULT '#003366',
    "ropaId" TEXT NOT NULL DEFAULT 'camisa-ucab',
    "accesorioId" TEXT,

    CONSTRAINT "Avatar_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ItemCatalogo" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "categoria" TEXT NOT NULL,
    "precio" INTEGER NOT NULL DEFAULT 0,
    "descripcion" TEXT,

    CONSTRAINT "ItemCatalogo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ItemUsuario" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "equipado" BOOLEAN NOT NULL DEFAULT false,
    "obtenidoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ItemUsuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PuntajeMinijuego" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "salaId" TEXT NOT NULL,
    "minijuegoCodigo" TEXT NOT NULL,
    "puntaje" INTEGER NOT NULL,
    "monedasGanadas" INTEGER NOT NULL,
    "jugadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PuntajeMinijuego_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_nombreUsuario_key" ON "Usuario"("nombreUsuario");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_correo_key" ON "Usuario"("correo");

-- CreateIndex
CREATE UNIQUE INDEX "Avatar_usuarioId_key" ON "Avatar"("usuarioId");

-- CreateIndex
CREATE UNIQUE INDEX "ItemCatalogo_codigo_key" ON "ItemCatalogo"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "ItemUsuario_usuarioId_itemId_key" ON "ItemUsuario"("usuarioId", "itemId");

-- AddForeignKey
ALTER TABLE "Avatar" ADD CONSTRAINT "Avatar_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemUsuario" ADD CONSTRAINT "ItemUsuario_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemUsuario" ADD CONSTRAINT "ItemUsuario_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "ItemCatalogo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PuntajeMinijuego" ADD CONSTRAINT "PuntajeMinijuego_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

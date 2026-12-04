# Sonito

**Sonito** es el nombre definitivo de la web. `StickersAudioAZ` es el nombre del repositorio.

Editor web pensado para celular. Convierte una imagen o un fragmento de video en un sticker WebP sin sonido, o en un video con audio original, otro audio o tu voz.

## En línea

[Sonito](https://sonito.onrender.com) está publicado en Render como un servicio Node separado, en el plan Free. Se despliega desde la rama `main` de este repositorio. El editor funciona desde el navegador; la importación por enlaces sigue sujeta a restricciones de cada plataforma.

## Funciones

- Imágenes PNG/JPG/WebP y videos compatibles con el navegador, hasta 30 MB.
- Importación desde enlaces públicos de TikTok, Instagram, Facebook y YouTube mediante un servidor. Se solicita un punto de inicio y hasta 30 segundos para cargar al editor.
- Recorte del video con inicio exacto y duración de entre 0.5 y 10 segundos.
- Inicio del audio propio independiente del inicio del video. Reemplaza el sonido original; no los mezcla.
- Exportación WebP de 512 × 512: estático hasta 100 KiB o animado hasta 500 KiB. Ajusta calidad y cuadros por segundo; si sigue pesando demasiado, pide un fragmento más corto.
- Exportación con sonido en MP4 cuando el navegador lo admite; WebM como alternativa explícita.
- Texto, fondo, encuadre, descarga, hoja nativa de compartir y colección optativa en IndexedDB.
- Editor móvil con vista previa y botón de creación siempre visibles. Las herramientas se organizan en Archivo, Recortar, Audio y Texto y fondo, con desplazamiento dentro del panel de edición.
- Tema claro y oscuro con preferencia guardada en el navegador. El tema de la web es independiente del fondo del sticker.

**La integración que añade o envía stickers a WhatsApp sigue pendiente.** Compartir un WebP no garantiza que WhatsApp lo agregue como sticker. Los stickers sin sonido necesitan una herramienta de packs compatible. Las reacciones con sonido se comparten como video. No hay bot, sesión vinculada de WhatsApp ni uso de su API interna en esta versión.

## Tecnologías y decisiones

| Tecnología | Para qué se usa |
| --- | --- |
| HTML, CSS y JavaScript con módulos | Interfaz adaptable a celular, controles y lógica del editor. No utiliza un framework de interfaz. |
| Canvas 2D | Encuadre, texto y composición de las imágenes/cuadros. |
| Web Audio API | Decodificar el audio, elegir su punto de inicio y reemplazar el sonido original. |
| MediaRecorder y captura de Canvas | Exportar videos con audio en el navegador. |
| WebP y contenedor RIFF propio | Empaquetar cuadros de video en un WebP animado sin sonido. |
| IndexedDB | Guardar opcionalmente las creaciones en este navegador, sin cuentas. |
| Node.js 24 | Servir la página y coordinar la API de importación. Usa los módulos estándar de Node, sin Express. |
| Python y yt-dlp | Obtener fragmentos desde enlaces de plataformas compatibles. Python se utiliza como herramienta del importador, no como segundo servidor web. |
| FFmpeg | Recortar y convertir el video importado a MP4 H.264/AAC para el editor móvil. |
| Render | Alojamiento del servidor y de la web, con HTTPS. URL pública: https://sonito.onrender.com. |
| Docker, opcional | Empaquetar también las dependencias del sistema para otros alojamientos o para tener más control del entorno. |

Para el prototipo se recomienda mantener esta arquitectura. No requiere React, una base de datos o servicios de pago para editar archivos. Una interfaz con una línea de tiempo compleja podría justificar componentes y TypeScript más adelante. Si aparecen cuentas, colecciones compartidas o trabajos largos, se evaluarán almacenamiento persistente y una cola de procesamiento según las necesidades comprobadas. La integración nativa con WhatsApp es una decisión aparte: ninguna de estas tecnologías la habilita automáticamente.

## Ejecutar

Node.js 24 LTS. El servidor no tiene dependencias npm.

En Windows, desde la carpeta del proyecto:

```powershell
.\iniciar-local.ps1
```

Abrir http://localhost:4173. El script reconoce las dependencias locales existentes sin instalar nada. Para otro puerto: `.\iniciar-local.ps1 -Port 4174`. Detener el servidor con `Ctrl+C`. El puerto 3000 queda disponible para el proyecto de ofertas de juegos.

Para ejecutar directamente, en cualquier sistema:

```sh
node server.mjs
```

Abrir http://localhost:4173. Sin Python/yt-dlp/FFmpeg, funciona el editor de archivos y la interfaz indica que los enlaces no están disponibles.

Para habilitar enlaces: Python 3.11 o superior, FFmpeg y el paquete oficial `yt-dlp[default]==2026.11.23`. Node también resuelve los desafíos JavaScript que soporta yt-dlp.

```sh
python -m venv .venv
# Linux/macOS; FFmpeg debe estar instalado
.venv/bin/pip install 'yt-dlp[default]==2026.11.23'
PYTHON_BIN="$PWD/.venv/bin/python" FFMPEG_PATH=ffmpeg node server.mjs
```

```powershell
# Windows; ffmpeg.exe debe estar instalado en PATH
python -m venv .venv
.venv/Scripts/python -m pip install 'yt-dlp[default]==2026.11.23'
$env:PYTHON_BIN = (Resolve-Path '.venv/Scripts/python.exe').Path
$env:FFMPEG_PATH = (Get-Command ffmpeg).Source
node server.mjs
```

Con Docker:

```sh
docker build -t sonito .
docker run --rm -p 4173:10000 sonito
```

El Dockerfile incluye Node, Python, FFmpeg y yt-dlp; ejecuta la aplicación sin privilegios. Micrófono y compartir requieren HTTPS o localhost: una dirección HTTP de la red local no equivale a localhost en el teléfono.

## GitHub y Render

Repositorio: [AntonioZarateJ/StickersAudioAZ](https://github.com/AntonioZarateJ/StickersAudioAZ). Los archivos de esta carpeta están en la raíz del repositorio: en Render, dejar Root Directory vacío.

`.venv`, `.tools`, `.env`, temporales y videos de prueba están excluidos de Git. No se necesitan claves de plataformas ni una base de datos.

1. Crear un **Web Service** en Render y conectar este repositorio, rama `main`.
2. Elegir **Node**. Build Command: `python3 -m pip install --target .render-python -r requirements-import.txt`.
3. Start Command: `PYTHONPATH="$PWD/.render-python" node server.mjs`. Configurar `NODE_VERSION=24`, `ENABLE_LINK_IMPORT=true` y `TRUST_PROXY=true`. Usar `/health` como Health Check Path. Se escucha en `0.0.0.0` y se respeta `PORT`.
4. Como alternativa, crear un Blueprint con `render.yaml`, que contiene esos valores. El archivo solicita el plan gratuito para probar; revisar las opciones mostradas por la cuenta al crear el servicio.
5. Abrir la URL HTTPS de Render desde Android/iPhone y validar archivos y enlaces.

Docker es opcional: el entorno nativo de Render ya incluye FFmpeg y herramientas de Python. El Dockerfile ofrece una alternativa para controlar también las dependencias del sistema. Para usarlo en Render, elegir Docker en lugar de Node y conservar su comando de arranque predeterminado. `PYTHONPATH` permite que los procesos de importación encuentren los paquetes Python instalados en el proyecto sin modificar el Python del sistema.

La web ya está desplegada en Render mediante su integración, con runtime Node y comprobaciones TCP predeterminadas. `/health` está disponible para verificación HTTP; la herramienta de creación de servicios no expone el ajuste de esa ruta en Render. El contenedor Docker opcional todavía no se ha construido.

Referencias: [Docker en Render](https://render.com/docs/docker), [Blueprints](https://render.com/docs/blueprint-spec).

### Vista privada estática

La vista privada de Sites sirve `dist/`: permite editar archivos y exportar WebP/video, pero **no ejecuta el importador Node**. La interfaz detecta esto y desactiva los enlaces. El proyecto completo para Render incluye `server.mjs` e `importer.mjs`.

## Compatibilidad de enlaces

Se aceptan enlaces HTTPS individuales: YouTube `watch`/`shorts`/`youtu.be`, TikTok de video y enlaces cortos, Instagram `reel`/`reels`/`p`, Facebook `reel`/`watch`/`videos`/`share` y `fb.watch`. No se aceptan playlists, hosts arbitrarios, cookies, sesiones ni publicaciones privadas.

Cada plataforma puede bloquear descargas, pedir autenticación, restringir por región o cambiar sus formatos. Ante un fallo, se ofrece subir un archivo descargado. Actualizar yt-dlp en `requirements-import.txt` y volver a desplegar cuando cambien los extractores. No se garantiza que cualquier enlace funcione, ni que el origen permita descargar un fragmento sin transferir datos adicionales.

El importador usa argumentos separados sin shell, extractores limitados, configuración y plugins externos desactivados, una importación simultánea, cinco solicitudes por dirección en diez minutos, tiempo acotado, control de tamaño y borrado de temporales después de responder. Entrega un archivo de hasta 30 MB. Los límites de frecuencia son locales al proceso y se reinician con este.

Los archivos subidos se editan en el navegador. Para enlaces, el servidor descarga y convierte el fragmento en una carpeta temporal; no conserva una biblioteca de archivos. Google Fonts recibe solicitudes normales de tipografía. Borrar los datos del navegador elimina la colección. El manifest permite abrir como aplicación donde se admita, pero no incluye funcionamiento offline.

## Comprobaciones

```sh
node --check server.mjs
node --check importer.mjs
node --check dist/app.js
node --test test/*.test.mjs
```

Validado el 3 de diciembre de 2026, hora de Ciudad de México:

- Nueve pruebas automatizadas aprobadas: enlaces y límites, hosts no permitidos, argumentos, interrupción por tiempo, HTTP, streaming y limpieza, frecuencia y estructura WebP.
- Navegador: video recortado del segundo 2 al 4, exportado como WebP de 24 cuadros, 2000 ms exactos, 512 × 512 y 230 KB. Decodificado cuadro a cuadro con Pillow.
- Navegador: WebP estático de 512 × 512 y 10 KB; guardado del WebP animado en la colección.
- Navegador: MP4 de dos segundos con audio reemplazado; decodificado y verificado con el tono nuevo de 880 Hz en lugar del original de 440 Hz.
- Importación real por API y desde la interfaz: tres segundos desde el segundo 65 de un video público de YouTube. MP4 H.264/AAC de tres segundos, 480 × 270 y 87 613 bytes antes del ajuste final a audio estéreo.
- Vista móvil sin desbordamiento horizontal a 390 px y sin errores de consola en el recorrido probado.

Pendientes: enlaces reales de TikTok, Instagram y Facebook; construcción Docker; micrófono en teléfonos físicos; integración de stickers nativos y recepción/favoritos/reenvío en WhatsApp Android/iPhone.

## Referencias

Código propio. No se incorporó código de los repositorios estudiados. En particular, `Shirtep/WA-audio-stickers` declara una licencia no comercial; no se reutiliza su implementación.

- [Contenedor WebP](https://developers.google.com/speed/webp/docs/riff_container)
- [yt-dlp y descarga de secciones](https://github.com/yt-dlp/yt-dlp#download-options)
- [StikSound](https://github.com/SilverFeit/StikSound)
- [WA-audio-stickers](https://github.com/Shirtep/WA-audio-stickers)
- [BotStickers](https://github.com/opgbl/BotStickers)

Exportar un archivo con sonido no demuestra que se haya enviado un sticker nativo: esa integración necesita su propia validación.

## Verificación de publicación

El 4 de diciembre de 2026 se verificó el despliegue en estado `live`, respuesta HTTP 200 en la página y `/health`, y detección de yt-dlp y FFmpeg en el servidor. Se amplió la espera de arranque a 60 segundos para instancias pequeñas. La suite actual contiene once pruebas aprobadas. Los errores del importador distinguen autenticación, restricciones de acceso y formatos incompatibles sin exponer la salida del proceso. Una prueba de descarga de YouTube desde Render falló; habilitar el importador no garantiza que una plataforma permita descargar desde el alojamiento. La alternativa es cargar un archivo del dispositivo.

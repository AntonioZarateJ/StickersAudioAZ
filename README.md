# Sonito · primer prototipo

Editor móvil, estático y sin backend. Código propio; no se ha incorporado código de los repositorios investigados.

## Ejecutar

Node.js 20 o superior: `node preview.cjs`. Abrir http://127.0.0.1:4173. Para grabar o compartir desde otro dispositivo, usar un despliegue HTTPS; localhost solo sirve en la computadora donde corre el servidor.

## Funciones

- Imagen PNG/JPG/WebP, o video compatible con el navegador (hasta 30 MB).
- Tres ejemplos gráficos y sonidos sintetizados originales.
- Audio de archivo, voz del micrófono (máximo diez segundos) o audio original del video.
- Inicio y duración ajustables, hasta diez segundos; texto, fondo y encuadre.
- Exportación real con Canvas, Web Audio y MediaRecorder. MP4 cuando está disponible, WebM como alternativa explícita. La exportación ocurre en tiempo real: conservar la pestaña en primer plano.
- Compartir archivo mediante la hoja nativa cuando el navegador lo permite; descarga en los demás casos. No se selecciona un contacto ni se envía automáticamente.
- Colección optativa en IndexedDB, con reproducción, compartir y eliminación.
- Manifest para abrir como aplicación independiente en navegadores compatibles. No hay service worker ni promesa de funcionamiento sin conexión.

## Límite central

**Este prototipo exporta video con audio. No envía stickers nativos con sonido.** Un MP4 o un WebP compartido desde la web no construye por sí mismo el mensaje especial de WhatsApp.

La documentación comunitaria de Shirtep describe un `audioStickerMessage` con sticker WebP y audio como medios separados. El envío depende de funciones internas de WhatsApp Web. Esta conclusión es una hipótesis técnica basada en el repositorio, no una API pública garantizada ni una prueba en teléfonos propios.

Fuentes revisadas el 3 de diciembre de 2026:

- https://github.com/Shirtep/WA-audio-stickers/blob/main/docs/como-funciona.md
- https://github.com/Shirtep/WA-audio-stickers (licencia no comercial: no reutilizar su implementación en un producto comercial sin resolver permisos).
- https://github.com/opgbl/BotStickers (bot con sesión vinculada; base para investigar una prueba aislada).
- https://github.com/SilverFeit/StikSound (ofrece distintos tipos de exportación; no confundir video con sticker nativo).

## Validación siguiente en celular

1. Abrir la URL HTTPS en Chrome Android y Safari iPhone.
2. Exportar un ejemplo, comprobar sonido y compartir el archivo a un chat de prueba. Confirmar recepción como video; no registrar este resultado como éxito del sticker.
3. Probar foto + voz y video con audio original, incluidos recorte y cancelación de permisos.
4. En una integración separada, conectar una cuenta de prueba autorizada a un puente de WhatsApp, crear el mensaje nativo y enviarlo solo al chat de prueba elegido. La web actual no vincula cuentas ni guarda sesiones de WhatsApp.
5. Confirmar en ambos sistemas que el receptor puede reproducir, guardar en favoritos y reenviar conservando sonido. Registrar versión de WhatsApp y fecha. No prometer compatibilidad universal hasta completar esta matriz.

La alternativa a explorar para la experiencia móvil es una web que entregue al usuario un sticker desde un bot, para guardarlo después en favoritos. Antes de productizarla hay que verificar el protocolo, el mantenimiento y la estabilidad de la cuenta. Una app nativa tampoco garantiza acceso a mensajes de audio-sticker.

## Comprobaciones realizadas

- Sintaxis JavaScript verificada con `node --check dist/app.js`.
- Servidor local responde HTTP 200.
- Prueba de navegador: exportación de ejemplo con texto a MP4, tres segundos, 49 KB; guardado en colección y visualización posterior.
- Vista de 390 px revisada y ajuste de desbordamiento aplicado. El envío a WhatsApp desde teléfono físico sigue pendiente.

Todos los archivos del usuario se procesan localmente. El sitio solicita tipografías de Google Fonts; el proveedor de alojamiento recibe las solicitudes normales de la página. No hay analítica, servidor de archivos ni registro de cuentas.

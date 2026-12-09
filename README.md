# enVivo 360° — Respaldo cifrado en GitHub

## Qué hace

- Cifra los datos en el navegador con AES-256-GCM.
- Deriva la llave desde una contraseña maestra usando PBKDF2-SHA-256 (600,000 iteraciones y sal aleatoria por archivo).
- Envía a Cloudflare Worker únicamente el sobre cifrado.
- El Worker usa un token de GitHub guardado como Secret para escribir los archivos `.enc.json` en `historial/`.
- La web recupera los archivos y los descifra en el navegador al ingresar la contraseña maestra.
- Mantiene los nombres de eventos y encargados dentro del contenido cifrado. La ruta del archivo revela solo fecha y un identificador aleatorio.

## IMPORTANTE ANTES DE CONFIGURAR

El token de GitHub que se compartió anteriormente en el chat debe considerarse comprometido y revocarse. Crea un token Fine-grained nuevo; no lo pegues en el HTML, en `config.js`, en el repositorio ni en conversaciones.

El token nuevo debe:
- Tener acceso solo al repositorio `envivo`.
- Tener `Contents: Read and write`.
- No tener otros permisos innecesarios.

## 1. Crear el Cloudflare Worker

1. Entra a https://dash.cloudflare.com/
2. Abre **Workers & Pages**.
3. Pulsa **Create application** y luego **Create Worker**.
4. Pon el nombre `envivo-360-vault`.
5. Despliega el Worker y luego abre **Edit code**.
6. Reemplaza el contenido con `worker.js` de este paquete y pulsa **Deploy**.

## 2. Añadir configuración y secretos al Worker

En el Worker, entra a **Settings → Variables and Secrets**.

Añade como **Secret**:
- `GITHUB_TOKEN`: el token Fine-grained nuevo de GitHub.
- `APP_KEY`: crea una clave aleatoria larga (al menos 32 caracteres). No uses la contraseña maestra de cifrado como APP_KEY.

Añade como variables de texto:
- `GITHUB_OWNER` = `carlosmarcenaro64-cell`
- `GITHUB_REPO` = `envivo`
- `GITHUB_BRANCH` = `main`
- `ALLOWED_ORIGIN` = `https://carlosmarcenaro64.github.io`

Pulsa **Deploy** después de guardar los valores.

La guía oficial de Cloudflare explica cómo agregar secretos desde el panel y que sus valores no se muestran después de guardarlos:
https://developers.cloudflare.com/workers/configuration/secrets/

## 3. Configurar la página web

Después de desplegar el Worker, copia su URL, por ejemplo:
`https://envivo-360-vault.TU-CUENTA.workers.dev`

Abre `config.js` y reemplaza:
`https://REEMPLAZA-CON-TU-WORKER.workers.dev`
por la URL real.

Sube `config.js`, `index.html` y `assets/logo-envivo.png` al repositorio `envivo`, manteniendo la carpeta `assets`.

La web seguirá alojada por ahora en:
https://carlosmarcenaro64-cell.github.io/envivo/

## 4. Conectar y usar

1. Abre la web en HTTPS.
2. Pulsa **Conectar respaldo cifrado**.
3. Escribe el `APP_KEY` configurado como secreto en Cloudflare.
4. Escribe una contraseña maestra fuerte (recomendado: 5 o más palabras aleatorias, 20+ caracteres).
5. La aplicación cargará los resúmenes de eventos que ya existan en GitHub.
6. Los cambios se guardarán localmente y se sincronizarán automáticamente con GitHub cuando haya conexión.

Usa la misma APP_KEY y la misma contraseña maestra en cada dispositivo. No compartas ambas con personas no autorizadas. La APP_KEY da permiso para escribir y leer archivos cifrados; la contraseña maestra permite descifrarlos.

## 5. Estructura de archivos cifrados

```text
historial/
  2026/
    12/
      2026-12-09_UUID-ALEATORIO/
        resumen.enc.json
        barra-01.enc.json
        barra-02.enc.json
```

Los valores de evento, encargado, productos, unidades, pagos y totales van cifrados. La ruta conserva la fecha y el identificador aleatorio, pero no el nombre del evento.

## Seguridad y límites

- El token GitHub no se entrega al navegador: solo existe como Secret en Cloudflare Worker.
- La contraseña maestra no se envía al Worker; el cifrado y descifrado ocurren en el navegador.
- Los archivos subidos a GitHub son ciphertext, no JSON de inventario legible.
- Si pierdes la contraseña maestra, los archivos no se pueden recuperar. Guárdala en un gestor de contraseñas.
- Si alguien obtiene una copia de los archivos cifrados, podría intentar adivinar una contraseña débil sin llamar al Worker. Usa una contraseña larga, única y aleatoria.
- La clave APP_KEY es una protección adicional del API, no reemplaza el cifrado.
- No borres las carpetas `historial/` del repositorio si quieres conservar los respaldos.
- La sincronización automática requiere que el Worker se haya desplegado y `config.js` tenga su URL real. En este paquete `config.js` contiene un marcador de posición, así que no sincronizará hasta configurarlo.
- Esta integración es para el operador autorizado del sistema; `APP_KEY` no es un sistema de cuentas individuales para cada encargado.

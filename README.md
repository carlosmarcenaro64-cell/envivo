# enVivo 360° — Control de barras

Aplicación estática compatible con GitHub Pages. No requiere servidor para abrirse.

## Publicar en GitHub Pages

1. Descomprime el paquete.
2. Copia `index.html` a la raíz del repositorio `envivo` y reemplaza el anterior.
3. Copia la carpeta `historial/` a la raíz del repositorio.
4. Confirma los cambios en la rama `main`.
5. Abre https://carlosmarcenaro64-cell.github.io/envivo/

## Cómo funciona el guardado

- Los cambios del formulario se guardan automáticamente en el almacenamiento local del navegador que se está utilizando.
- Puedes crear varios eventos; cada evento conserva su propia fecha, barras, encargados, inventarios, averías y liquidación.
- Usa **Descargar respaldo para GitHub** para generar un ZIP ordenado así:

```text
historial/
  AÑO/
    MES/
      FECHA_nombre-del-evento/
        resumen-evento.json
        barra-01_nombre-de-barra.json
        barra-02_nombre-de-barra.json
```

- Extrae el ZIP del evento y sube la carpeta `historial/` a este repositorio para conservar una copia en GitHub.

## Importante: privacidad

El repositorio `envivo` actualmente es público. Todo archivo JSON que subas a `historial/` será visible y descargable por cualquier persona. Los respaldos incluyen nombres de encargados e importes de efectivo/ventas. No subas respaldos reales mientras el repositorio siga siendo público; hazlo privado o usa un almacenamiento privado antes.

## Limitaciones de esta versión

GitHub Pages sirve archivos estáticos y no puede escribir por sí mismo en el repositorio. Por eso esta versión no realiza sincronización automática en la nube: crea un respaldo ZIP que luego se sube a GitHub manualmente. No introduzcas tokens de GitHub en el HTML ni los compartas en chats.


## Identidad visual y animaciones
Se integra el logo oficial `assets/logo-envivo.png` en la cabecera, el icono del sitio y la pantalla inicial. Incluye animaciones de entrada, brillo del logo, luces ambientales, tarjetas, botones, pestañas, barras, importes, filas y transiciones entre secciones. Respeta `prefers-reduced-motion` para usuarios que reducen movimiento.


## Importante: privacidad
No subas respaldos reales con nombres de encargados o cifras comerciales mientras este repositorio sea público. Los archivos JSON son descargables por cualquier visitante. Los datos actuales se guardan localmente en el navegador y el respaldo se exporta para subirlo manualmente.

# Temperatura v2 — Clima con Open Meteo

Proyecto sencillo que consulta la API de Open-Meteo para obtener el clima actual de una ciudad.

**Imágenes (generadas)**

Diagrama de flujo:

<img src="assets/diagrama-flujo-800.png" srcset="assets/diagrama-flujo-800.png 800w, assets/diagrama-flujo-1600.png 1600w" sizes="(max-width:800px) 100vw, 800px" alt="Diagrama de flujo" />

Mockup UI:

<img src="assets/mockup-ui-800.png" srcset="assets/mockup-ui-800.png 800w, assets/mockup-ui-1600.png 1600w" sizes="(max-width:800px) 100vw, 800px" alt="Mockup UI" />

Captura de ejecución:

<img src="assets/ejecucion-800.png" srcset="assets/ejecucion-800.png 800w, assets/ejecucion-1600.png 1600w" sizes="(max-width:800px) 100vw, 800px" alt="Captura de ejecución" />

También están disponibles las versiones vectoriales (SVG) en la carpeta [assets](assets/):
- [diagrama-flujo.svg](assets/diagrama-flujo.svg)
- [mockup-ui.svg](assets/mockup-ui.svg)
- [ejecucion.svg](assets/ejecucion.svg)

**Etapas de desarrollo**
- Diseño: definición de objetivos y estructura HTML.
- Maquetado: creación de `index.html` y `styles.css`.
- Lógica: implementación en `script.js` para geocodificación y consumo de la API de clima.
- Pruebas: pruebas unitarias con `vitest` en `script.test.js`.
- Ajustes visuales: mejoras CSS y mensajes de usuario.
- Preparación: añadir README, assets y documentar uso.

**Instalación y ejecución**

1. Instala dependencias de desarrollo:

```bash
npm install
```

2. Ejecuta los tests:

```bash
npm test
```

3. Abre `index.html` en un navegador para probar la aplicación.

4. Convertir los SVG a PNG (opcional):

Instala dependencias y ejecuta el script de conversión:

```bash
npm install
npm run convert-images
```

Los PNG resultantes se guardarán en `assets/` junto a los SVG.

**Descripción general de los archivos**
- [index.html](index.html): estructura de la interfaz.
- [styles.css](styles.css): estilos y responsive.
- [script.js](script.js): lógica principal — manejo del formulario, geocodificación y consulta de clima.
- [script.test.js](script.test.js): tests automatizados con `vitest`.
- [package.json](package.json): dependencias y scripts de desarrollo.

**Detalles línea por línea**

Nota: las descripciones usan fragmentos y explicaciones; lee los archivos si necesitas el contexto completo.

-- index.html --

1-3: `<!DOCTYPE html>`, apertura de `html` y lenguaje `es` — declara documento HTML5 y el idioma.
4-7: Metadatos (`charset`, viewport) y título de la página.
8: Enlace a `styles.css` para los estilos.
10-13: Estructura principal del `body` con un `main` que contiene la app.
15: Título principal `Clima con Open Meteo`.
16: Párrafo con instrucción al usuario.
18-24: Formulario `city-form` con etiqueta, campo `input` para la ciudad y botón `submit`.
26-36: Sección `result` (inicialmente oculta con clase `hidden`) que muestra:
  - `city-name`: nombre de la ciudad
  - `temperature`: temperatura en °C
  - `wind-speed`: velocidad del viento
  - `wind-direction`: dirección del viento
  - `time`: hora del dato
38: Contenedor `message` para mostrar avisos al usuario (errores o estados).
41: Inclusión de `script.js` al final del `body` para que el DOM cargue antes del script.

-- styles.css --

1-3: Regla global `box-sizing: border-box` para manejo de dimensiones.
5-15: Estilos de `body`: tipografía, gradiente de fondo, color de texto, centrado vertical y padding.
17-25: `.app-container`: ancho máximo, fondo semitransparente, bordes redondeados y sombra.
27-31: `h1` — márgenes y tamaño responsivo con `clamp()`.
33-36: `p` — espaciado y line-height.
38-47: `.city-form` y sus elementos: grid, espaciado y ancho completo para `input` y `button`.
49-58: Estilos de `input`: fondo oscuro, color de texto y borde sutil; `:focus` con outline claro.
60-70: Estilos de `button`: color azul, transición y efecto hover.
72-76: `.result` y `.result.hidden` para ocultar la sección hasta tener datos.
78-88: `.weather-card` con fondo semitransparente, borde y padding.
90-98: `.message` con estados `.error` y `.success` para colorear el texto adecuadamente.

-- script.js --

1-10: Selección del DOM — obtiene referencias a los elementos necesarios:
  - `cityForm`, `cityInput`, `resultSection`, `cityNameElement`, `temperatureElement`, `windSpeedElement`, `windDirectionElement`, `timeElement`, `messageElement`.

12-13: Constantes con URLs de APIs:
  - `GEO_API_URL` para geocodificación
  - `WEATHER_API_URL` para consulta de clima

15-38: Listener para el evento `submit` del formulario:
  - `event.preventDefault()` evita recarga de la página.
  - Se lee y limpia el valor de `city` con `trim()`.
  - Si el campo está vacío, muestra mensaje de error y sale.
  - Muestra mensaje informativo mientras busca la ubicación.
  - Llama `fetchLocation(city)` para obtener coordenadas.
  - Si no hay `location`, muestra mensaje de error y oculta resultados.
  - Si hay ubicación, muestra mensaje y llama `fetchWeather(latitude, longitude)`.
  - Actualiza la UI con `updateResult(city, weather)` y muestra mensaje de éxito.
  - Captura errores y muestra mensaje genérico, además de ocultar la sección de resultados.

40-48: `fetchLocation(city)` — función async que construye la URL de geocodificación:
  - Usa `encodeURIComponent(city)` para evitar problemas con espacios y caracteres.
  - Llama `fetch(url)` y comprueba `response.ok`.
  - Parsea JSON y retorna el primer resultado `data.results?.[0] ?? null`.

50-58: `fetchWeather(latitude, longitude)` — función async que construye la URL de clima:
  - Pide `current_weather=true` y unidades en Celsius y km/h.
  - Llama `fetch` y valida `response.ok`.
  - Retorna `data.current_weather`.

60-68: `updateResult(city, weather)` — actualiza los elementos del DOM con los datos:
  - `cityNameElement.textContent = city` muestra la ciudad buscada.
  - `temperatureElement.textContent = weather.temperature.toFixed(1)` formatea temperatura con un decimal.
  - `windSpeedElement.textContent = weather.windspeed.toFixed(1)` formatea velocidad.
  - `windDirectionElement.textContent = weather.winddirection.toFixed(0)` redondea la dirección.
  - `timeElement.textContent = weather.time` muestra la hora proporcionada.
  - Quita la clase `hidden` para mostrar `resultSection`.

70-74: `showMessage(text, type)` — maneja mensajes al usuario:
  - Actualiza `messageElement.textContent` con `text`.
  - Ajusta `messageElement.className` a `message ${type}` para controlar estilo (`error`/`success`).

-- script.test.js --

1-6: Importaciones para pruebas con `vitest` y `@testing-library`.

8-27: HTML de prueba inyectado en `document.body` que replica el formulario y la sección de resultados.

29-38: `beforeEach`:
  - Reinicia el HTML del documento antes de cada test.
  - `vi.resetModules()` para limpiar cache de módulos.
  - Mock de `global.fetch` con `vi.fn()`.
  - Importa `./script.js` para ejecutar la lógica en el entorno de pruebas (jsdom).

40-48: Test 1 — campo de ciudad vacío:
  - Dispara `submit` y espera.
  - Verifica que aparezca el mensaje de error correspondiente.

50-77: Test 2 — flujo exitoso cuando la ciudad existe:
  - Mock de `fetch` para geocodificación y para la API de clima (dos respuestas encadenadas).
  - Simula tipeo y click del usuario.
  - Verifica mensajes y que los elementos del DOM contienen los valores esperados.

79-96: Test 3 — geocodificación sin resultados:
  - Mock de `fetch` que devuelve `results: []`.
  - Verifica que se muestre mensaje de 'No se encontró la ciudad' y que `result` siga oculto.

98-112: Test 4 — fetch lanza excepción:
  - Mock de `fetch` que rechaza la promesa.
  - Verifica mensaje de error genérico y que `result` esté oculto.

114-135: Test 5 — verificación de encoding en la URL:
  - Mock de `fetch` y luego verifica que la primera llamada incluya `name=Nueva%20York`.

-- package.json --

Contiene metadatos del proyecto, `type: module`, script `test` que ejecuta `vitest` y las `devDependencies` necesarias para las pruebas en `jsdom`.

**Notas finales y recomendaciones**
- Añade las imágenes en `assets/` mencionadas arriba.
- Considera manejar caché/localStorage si quieres persistir la última ciudad consultada.
- Para producción, añade manejo de límites de API y mejores mensajes de error.

Si quieres, actualizo el README para incluir capturas reales o diagramas generados.

# Rolling Kitchen Blueprint

Quiero crear un configurador de Plano 2D interactivo para food trailers con cuadrícula exacta donde 1 cuadro = 1 ft. 1. Medidas del tráiler:

Ancho fijo: 8.5 ft.

Selector de largo: de 8 ft hasta 30 ft (incrementos de 2 ft), mostrando las cotas exteriores en pies y pulgadas arriba y a la izquierda.

Elementos fijos estructurales del plano: puerta de acceso trasera izquierda (3 ft), ventana de servicio en el lado inferior (5 ft - Serving Side), área de SINK 92" + HW en el frente derecho con etiqueta superior A/C 12k BTU, lanza/tirón frontal con espacios para propano y generador, y zona marcada CLEAR 1.5ft. 2. Catálogo y acomodo interactivo (Drag & Drop):

Barra lateral con los equipos disponibles (Freidora 40 lb 18", Plancha 3ft, Estufa 2 quemadores 12", Mesa de Trabajo 2ft, Refrigerador 1 Puerta 30", Mesa 5x1.5ft, etc.).

Permite arrastrar equipos al plano con ajuste magnético (snap to grid cada 0.5 ft o 1 ft), rotarlos 90°, moverlos libremente dentro del área de trabajo y eliminarlos.

Evita que los equipos se empalmen entre sí o salgan de las paredes del tráiler. 3. Botón de transición:

En la esquina superior derecha agrega un botón llamativo que diga 'VISTA 3D' (por ahora solo deja el botón listo con un estado viewMode: '2d' | '3d' que guarde la lista actual de equipos con sus coordenadas x, y, ancho, alto y rotación)

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/a580080e-f87a-4b9e-b892-165ed107025c).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

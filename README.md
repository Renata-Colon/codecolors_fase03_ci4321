# CodeColors - Proyecto, Fase 02: CI4321 (Sep - Dic 2026)

## Integrantes del equipo CodeColors
- Renata Colón
- Alejandra Mármol

## ¿En qué consiste la entrega?
Se trata de las funcionalidades e implementaciones básicas de un juego de artillería en 3D con temática del Mundo de Bowser. En este, el jugador controlará una especie de cañón con el objetivo de destruir esferas flotantes calculando la trayectoria, el ángulo de elevación y la fuerza del disparo. 

El proyecto implementa un **árbol de escena jerárquico** utilizando matrices de transformación, donde los componentes del tanque (base inferior, base superior, cañón y proyectil) heredan las transformaciones de sus nodos padres.

## Instrucciones para correr el proyecto

1. Asegúrese de tener [Node.js](https://nodejs.org/) instalado en su computadora.
2. Clone este repositorio (o descargue el código fuente).
3. Abra una terminal en la carpeta raíz del proyecto.
4. Instale las dependencias ejecutando:
   ```bash
   npm install 
   ```
5. Inicie el servidor con:
   ```bash
   npm run dev
   ```
6. Abra su navegador y vaya a la dirección que indica la terminal (por lo general es http://localhost:5173)
7. Disfrute :)

## Controles del juego
| Tecla | Acción |
| :--- | :--- |
| **`A` / `D`** | Ocasionan los giros del tanque en sentido horario o antihorario|
| **`W` / `S`**  | Desplaza hacia adelante o hacia atrás el tanque |
| **`Flecha Arriba` / `Flecha Abajo`** | Aumenta o disminuye el ángulo del cañón |
| **`Espacio`** | Disparar el proyectil |
| **`F`** | Cambiar el nivel de fuerza de 1 en 1 |
| **`V`** | Cambiar el color del tanque |
| **`C`** | Cambia el tipo de cámara: cenital, tercera persona y primera persona |
| **`T`** | Desactiva la prediccion de la trayectoria |
| **`1`, `2`, `3`** | Seleccionar directamente el nivel de fuerza |
| **+** | Sorpresa, mira al cielo y encuentralo!!!|

## Arquitectura de esta fase
El código está organizado dentro de la carpeta `src/`, separando claramente las responsabilidades para mantener la lógica del juego desacoplada de los gráficos:

- **`main.ts`**: es el punto de entrada y orquestador principal. Este inicializa el contexto WebGL y sincroniza la física con la escena.
- **`escena.ts`**: responsable exclusivo de los gráficos, es quien maneja los VAOs de WebGL2, el árbol de escena jerárquico y el renderizado de las primitivas.
- **`fisica.ts`**: motor de física independiente; calcula la trayectoria parabólica, la gravedad y la detección de colisiones.
- **`entrada.ts`**: manejador de eventos. Captura el teclado, previene el scroll del navegador y gestiona los controles del jugador.
- **`geometria.ts`**: generador de mallas que contiene las funciones matemáticas para la creación de las primitivas.
- **`camara.ts`**: configuración de la cámara, este genera y actualiza las matrices de Vista y Proyección.
- **`tipos.ts`**: contratos e interfaces donde se definen las estructuras de datos compartidas que comunican la lógica con la vista.
- **`texturas.ts`**: módulo encargado de cargar y generar las texturas WebGL2 para la escena, la interfaz y los elementos del juego.
- **`style.css`**: los estilos básicos para el contenedor del canvas y la interfaz.
- **`vendor/ff/`**: librería *FixedFunction* (proporcionada por el profe). 

## Recursos usados y bibliografía 
### Recursos gráficos
Usamos los recursos ofrecidos por https://itch.io/game-assets/free/tag-textures, específicamente:
1. https://juliovii.itch.io/stylized-stone-wood

Por el uso de las demás imágenes utilizadas en la escena (cielo de galaxia gris, suelo de roca volcánica y textura del mar de lava), agradecemos a sus respectivos autores y creadores.

### Apoyo bibliográfico
Como apoyo bibliográfico y referencia técnica para el desarrollo de las mecánicas de iluminación, normales, texturas y cámaras en WebGL2, resultaron de gran utilidad e interés los siguientes enlaces:

1. **WebGL2 Fundamentals — Texturas 2D (`TEXTURE_2D`)**: [https://webgl2fundamentals.org/webgl/lessons/webgl-3d-textures.html](https://webgl2fundamentals.org/webgl/lessons/webgl-3d-textures.html)
2. **WebGL2 Fundamentals — Iluminación Direccional y Normales**: [https://webgl2fundamentals.org/webgl/lessons/webgl-3d-lighting-directional.html](https://webgl2fundamentals.org/webgl/lessons/webgl-3d-lighting-directional.html)
3. **WebGL2 Fundamentals — Cámaras (`lookAt`)**: [https://webgl2fundamentals.org/webgl/lessons/webgl-3d-camera.html](https://webgl2fundamentals.org/webgl/lessons/webgl-3d-camera.html)
4. **WebGL2 Fundamentals — Renderizado de Texto con Glifos (*Bitmap Font*)**: [https://webgl2fundamentals.org/webgl/lessons/webgl-text-glyphs.html](https://webgl2fundamentals.org/webgl/lessons/webgl-text-glyphs.html)
5. **LearnOpenGL — Iluminación Básica y Materiales**: [https://learnopengl.com/Lighting/Basic-Lighting](https://learnopengl.com/Lighting/Basic-Lighting)
6. **glMatrix — Documentación de `mat3.normalFromMat4` y `mat4`**: [https://glmatrix.net/docs/module-mat3.html](https://glmatrix.net/docs/module-mat3.html)
7. **Computer Graphics Stack Exchange — Matriz Normal (Transpuesta Inversa)**: [https://computergraphics.stackexchange.com/questions/1502/why-is-the-transposed-inverse-of-the-model-view-matrix-used-to-transform-the-normal](https://computergraphics.stackexchange.com/questions/1502/why-is-the-transposed-inverse-of-the-model-view-matrix-used-to-transform-the-normal)
8. **Stack Overflow — Cylindrical Billboarding (Antorchas mirando a la cámara)**: [https://stackoverflow.com/questions/5467007/inverting-rotation-in-3d-to-make-an-object-always-face-the-camera](https://stackoverflow.com/questions/5467007/inverting-rotation-in-3d-to-make-an-object-always-face-the-camera)
9. **Game Development Stack Exchange — Cámara en Tercera Persona**: [https://gamedev.stackexchange.com/questions/12731/third-person-camera-implementation](https://gamedev.stackexchange.com/questions/12731/third-person-camera-implementation)
10. **MDN Web Docs — Detección de Colisiones 3D (AABB y Esferas)**: [https://developer.mozilla.org/en-US/docs/Games/Techniques/3D_collision_detection](https://developer.mozilla.org/en-US/docs/Games/Techniques/3D_collision_detection)

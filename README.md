# CodeColors - Proyecto, Fase 03: CI4321 (Sep - Dic 2026)

## Integrantes del equipo CodeColors
- Renata Colón
- Alejandra Mármol

## ¿En qué consiste la entrega?
Se trata de un juego de artillería en 3D con temática del Mundo de Bowser. En este, el jugador controla un tanque con el objetivo de destruir esferas flotantes calculando la trayectoria, el ángulo de elevación y la fuerza del disparo. 

El proyecto implementa un **árbol de escena jerárquico** utilizando matrices de transformación, donde los componentes del tanque (base inferior, caparazón, cañón, ruedas y proyectil) heredan las transformaciones de sus nodos padres. En esta fase se incorporó un **sistema de partículas** con pooling, fuerzas físicas (gravedad, arrastre, rebote y steering), interpolación no lineal y blending aditivo/normal para efectos como brasas, humo, escombros, ceniza volcánica, magia y fuegos artificiales.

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
| **`A` / `D`** | Gira el tanque en sentido horario o antihorario |
| **`W` / `S`**  | Desplaza hacia adelante o hacia atrás el tanque |
| **`Flecha Arriba` / `Flecha Abajo`** | Aumenta o disminuye el ángulo del cañón |
| **`Espacio`** | Dispara el proyectil |
| **`F`** | Cambia el nivel de fuerza de 1 en 1 |
| **`V`** | Cambia el aspecto del caparazón del tanque |
| **`C`** | Cambia el tipo de cámara: tercera persona, cenital y primera persona |
| **`T`** | Activa o desactiva la predicción de la trayectoria |
| **`R`** | Reinicia la partida |
| **`1`, `2`, `3`** | Selecciona directamente el nivel de fuerza |
| **`+`** | Activa la sorpresa en el cielo con fuegos artificiales |

## Arquitectura del proyecto
El código está organizado dentro de la carpeta `src/`, separando la lógica del juego de los gráficos:

- **`main.ts`**: punto de entrada y orquestador principal. Inicializa WebGL2, las luces y sincroniza la física, las partículas y la cámara con la escena.
- **`escena.ts`**: responsable de los gráficos; maneja los VAOs de WebGL2, el árbol de escena jerárquico, las animaciones y el renderizado.
- **`fisica.ts`**: motor de física independiente; calcula el movimiento del tanque, la caída de la plataforma, la trayectoria parabólica y las colisiones.
- **`entrada.ts`**: manejador de eventos de teclado que captura las teclas presionadas y gestiona los controles del jugador.
- **`geometria.ts`**: generador de mallas con las funciones para construir las primitivas 3D.
- **`camara.ts`**: configuración y transición suave de la cámara en tercera persona, cenital y primera persona, además del temblor al disparar o impactar.
- **`particulas.ts`**: sistema de partículas con pool reutilizable, presets de emisores y simulación de gravedad, arrastre, rebote y steering.
- **`particulasRender.ts`**: renderizador de partículas en WebGL2 usando billboards esféricos, ordenamiento por profundidad y blending aditivo o normal.
- **`interpolacion.ts`**: funciones de suavizado (*easing*) e interpolación de escalares, vectores y colores RGBA.
- **`tipos.ts`**: interfaces y tipos compartidos entre los distintos módulos del juego.
- **`texturas.ts`**: módulo encargado de cargar imágenes y generar texturas procedurales para la escena, la mira, la fuente y las partículas.
- **`style.css`**: estilos básicos para el canvas y la interfaz.
- **`vendor/ff/`**: librería *FixedFunction* (proporcionada por el profe).

## Recursos usados y bibliografía 
### Recursos gráficos
Usamos los recursos ofrecidos por https://itch.io/game-assets/free/tag-textures, específicamente:
1. https://juliovii.itch.io/stylized-stone-wood

Por el uso de las demás imágenes utilizadas en la escena (cielo de galaxia gris, suelo de roca volcánica y textura del mar de lava), agradecemos a sus respectivos autores y creadores.

### Apoyo bibliográfico
Como apoyo bibliográfico y referencia técnica para el desarrollo de las mecánicas de iluminación, normales, texturas, cámaras y partículas en WebGL2, resultaron de gran utilidad los siguientes enlaces:

1. **WebGL2 Fundamentals — Texturas 2D (`TEXTURE_2D`)**: [https://webgl2fundamentals.org/webgl/lessons/webgl-3d-textures.html](https://webgl2fundamentals.org/webgl/lessons/webgl-3d-textures.html)
2. **WebGL2 Fundamentals — Iluminación Direccional y Normales**: [https://webgl2fundamentals.org/webgl/lessons/webgl-3d-lighting-directional.html](https://webgl2fundamentals.org/webgl/lessons/webgl-3d-lighting-directional.html)
3. **WebGL2 Fundamentals — Cámaras (`lookAt`)**: [https://webgl2fundamentals.org/webgl/lessons/webgl-3d-camera.html](https://webgl2fundamentals.org/webgl/lessons/webgl-3d-camera.html)
4. **WebGL2 Fundamentals — Renderizado de Texto con Glifos (*Bitmap Font*)**: [https://webgl2fundamentals.org/webgl/lessons/webgl-text-glyphs.html](https://webgl2fundamentals.org/webgl/lessons/webgl-text-glyphs.html)
5. **LearnOpenGL — Iluminación Básica y Materiales**: [https://learnopengl.com/Lighting/Basic-Lighting](https://learnopengl.com/Lighting/Basic-Lighting)
6. **LearnOpenGL — Blending y Transparencia**: [https://learnopengl.com/Advanced-OpenGL/Blending](https://learnopengl.com/Advanced-OpenGL/Blending)
7. **glMatrix — Documentación de `mat3.normalFromMat4` y `mat4`**: [https://glmatrix.net/docs/module-mat3.html](https://glmatrix.net/docs/module-mat3.html)
8. **Computer Graphics Stack Exchange — Matriz Normal (Transpuesta Inversa)**: [https://computergraphics.stackexchange.com/questions/1502/why-is-the-transposed-inverse-of-the-model-view-matrix-used-to-transform-the-normal](https://computergraphics.stackexchange.com/questions/1502/why-is-the-transposed-inverse-of-the-model-view-matrix-used-to-transform-the-normal)
9. **Stack Overflow — Cylindrical y Spherical Billboarding**: [https://stackoverflow.com/questions/5467007/inverting-rotation-in-3d-to-make-an-object-always-face-the-camera](https://stackoverflow.com/questions/5467007/inverting-rotation-in-3d-to-make-an-object-always-face-the-camera)
10. **Game Development Stack Exchange — Cámara en Tercera Persona**: [https://gamedev.stackexchange.com/questions/12731/third-person-camera-implementation](https://gamedev.stackexchange.com/questions/12731/third-person-camera-implementation)
11. **MDN Web Docs — Detección de Colisiones 3D (AABB y Esferas)**: [https://developer.mozilla.org/en-US/docs/Games/Techniques/3D_collision_detection](https://developer.mozilla.org/en-US/docs/Games/Techniques/3D_collision_detection)
12. **Easings.net — Funciones de Suavizado e Interpolación**: [https://easings.net/](https://easings.net/)

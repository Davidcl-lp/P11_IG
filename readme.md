# Práctica semana 11: Simulación de Bolos en Three.js con Ammo.js y Tween.js

## Descripción General


La tarea de esta semana consistía en desarrollar un proyecto utilizando Tween.js y/o Ammo.js. En mi caso, opté por crear una simulación interactiva de una pista de bolos. Para ello, empleé el motor de físicas Ammo.js, que permite recrear de manera realista el comportamiento de la bola, los bolos y las colisiones entre ellos.

---

## Objetivos Propuestos

- Crear una escena tridimensional completa con iluminación, cámara controlable y elementos físicos.
- Integrar **Ammo.js** para dotar de físicas realistas a la bola, los bolos, el suelo y las paredes.
- Añadir una interfaz mínima que muestre puntuación, potencia y un botón de reinicio.
- Importar modelos externos en formato **GLB** para la bola y los bolos.
- Diseñar un entorno cerrado (sala blanca) que encapsula la pista.
- Garantizar que todos los elementos físicos interactúen correctamente entre sí.
- Asegurar jugabilidad fluida en navegador.

---

## Proceso de Desarrollo

### 1. Creación de la escena y cámara

Se configuró la escena principal en Three.js, añadiendo iluminación ambiental y direccional para garantizar sombras y volumen.  
La cámara se complementó con **OrbitControls**, permitiendo explorar el entorno.

---

### 2. Integración de Ammo.js

Para implementar físicas realistas se integró **Ammo.js**.  
Fue necesario **modificar la librería suministrada** y colocar el archivo `ammo.js` dentro del proyecto, ya que la versión proporcionada por npm no era compatible con la carga esperada en módulo ES6. Además de producir un error debido a la condición this.Ammo=b que fue eliminada.

Se configuró:

- Mundo de físicas
- Gravedad realista
- Formas de colisión (Sphere, Box y Cylinder)
- Sincronización entre mallas de Three.js y cuerpos rígidos

El comportamiento de la bola, los bolos y las paredes depende completamente de este motor.

---

### 3. Construcción de la pista y el entorno

La práctica incorpora:

- **Suelo general de madera** (gran plano con físicas)
- **Pista de madera** (cuerpo rígido independiente con su propia textura)
- **Paredes laterales** con físicas para contener la bola
- **Sala blanca** modelada como caja invertida para simular un espacio cerrado

Se ajustaron tamaños, posiciones y colisionadores para evitar vibraciones o penetraciones entre cuerpos.

---

### 4. Importación de modelos GLB

Se empleó `GLTFLoader` para importar modelos externos:

- **Bola de bolos**
- **Bolos individuales**

Estos modelos fueron optimizados y ajustados en escala.  
Se aplicaron sombras y configuraciones adecuadas para integrarse con la iluminación física.

---

### 5. Física de la bola y los bolos

La bola usa un colisionador esférico y aplica fuerzas lineales y angulares para simular el lanzamiento.  
Los bolos utilizan colisionadores cilíndricos verticales con masa ligera, lo que permite que reaccionen al impacto de forma realista.

También se almacena su posición inicial para permitir un reinicio de partida sin recargar la escena.

---


### 6. Interfaz de usuario (UI)

La interfaz incluye:

- Indicador de puntuación
- Barra de potencia que varía según la entrada del usuario
- Botón para reiniciar la partida

La UI opera de forma independiente a Three.js y se actualiza durante la simulación.

---

### 7. Banner de controles

Añadí un pequeño banner en la parte inferior derecha del HTML para mostrar los controles básicos del juego. Sirve para que el usuario sepa cómo mover la bola, cambiar la potencia, lanzar y reiniciar la partida sin tener que adivinarlo. Es un panel simple, con fondo semitransparente, que no molesta a la escena.

## 8. Sonido de colisión de los bolos

Para mejorar la sensación de realismo añadí un efecto de sonido que se reproduce cuando la bola golpea los bolos. Para ello cargué un archivo de audio (bowling_sound.mp3) y desarrollé un pequeño sistema de detección de impactos basado en la velocidad de cada bolo.

El método consiste en comprobar si un bolo sufre un cambio brusco de velocidad justo después del lanzamiento de la bola. Cuando ese aumento supera un umbral, se considera que ha habido un impacto real y se reproduce el sonido.

## Resultado Final

![Gif del resultado](./public/video/bowling_gif.gif)

El vídeo completo con sonido se encuentra en /public/video/bowling.mp4

### Referencias utilizadas

- **Ammo.js Basics | How to use Ammo.js in Three.js**  
  https://www.youtube.com/watch?v=N8n9RChyLXU&t=91s

- **Three.js Physic [TUTORIAL]**  
  https://www.youtube.com/watch?v=p6IgQH6BMBs

- **Intro to JavaScript 3D Physics using Ammo.js and Three.js**  
  https://medium.com/@bluemagnificent/intro-to-javascript-3d-physics-using-ammo-js-and-three-js-dd48df81f591

- **Moving Objects in JavaScript 3D Physics using Ammo.js and Three.js**  
  https://medium.com/@bluemagnificent/moving-objects-in-javascript-3d-physics-using-ammo-js-and-three-js-6e39eff6d9e5

- **Collision Detection in JavaScript 3D Physics using Ammo.js and Three.js**  
  https://medium.com/@bluemagnificent/collision-detection-in-javascript-3d-physics-using-ammo-js-and-three-js-31a5569291ef

- **Documentación oficial de Three.js**  
  https://threejs.org/docs/index.html#manual/en/introduction/Creating-a-scene

- **Discover three.js**  
  https://discoverthreejs.com


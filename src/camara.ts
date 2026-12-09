import { mat4 } from 'gl-matrix'

// configuracion de camaras 
export type modoCamara = 'tercera' | 'cenital' | 'primera' | 'ui'

export interface MatricesCamara {
  vista: mat4
  proyeccion: mat4
}

export function configurarCamara(
  modo: modoCamara, 
  relacionAspecto: number, 
  posTanque: [number, number, number] = [0, 0, 0],
  rotacionCuerpoRad: number = 0,
  puntaCanon?: { posicion: [number, number, number], adelante: [number, number, number] },
  escalaTanque: number = 1.18
): MatricesCamara {
  
  let vista = mat4.create()
  let proyeccion = mat4.create()

  // camara ortografica para la interfaz
  if (modo === 'ui') {
    const ancho = 1920 
    const alto = 1080
    proyeccion = mat4.ortho(mat4.create(), 0, ancho, alto, 0, -1, 1)
    vista = mat4.create() 

  // primera persona tipo conductor (ajustada a la escala del tanque y libre de la pua superior)
  } else if (modo === 'primera') {
    proyeccion = mat4.perspective(mat4.create(), Math.PI / 4, relacionAspecto, 0.1, 200.0)
    if (puntaCanon) {
      // un ligero desplazamiento hacia adelante y arriba evita que el proyectil en reposo o el borde del canon tapen la vista
      const offsetAdelante = 0.6
      const offsetArriba = 0.25

      const ojo: [number, number, number] = [
        puntaCanon.posicion[0] + puntaCanon.adelante[0] * offsetAdelante,
        puntaCanon.posicion[1] + puntaCanon.adelante[1] * offsetAdelante + offsetArriba,
        puntaCanon.posicion[2] + puntaCanon.adelante[2] * offsetAdelante
      ]

      const distanciaMira = 30
      const mira: [number, number, number] = [
        ojo[0] + puntaCanon.adelante[0] * distanciaMira,
        ojo[1] + puntaCanon.adelante[1] * distanciaMira,
        ojo[2] + puntaCanon.adelante[2] * distanciaMira
      ]

      vista = mat4.lookAt(mat4.create(), ojo, mira, [0, 1, 0])
   } else {
      // respaldo por si no se pasa puntaCanon
      const alturaOjo = posTanque[1] + 2.25 * escalaTanque
      const retrocesoOjo = 0.2 * escalaTanque
      const ojo: [number, number, number] = [
        posTanque[0] + Math.sin(rotacionCuerpoRad) * retrocesoOjo,
        alturaOjo,
        posTanque[2] + Math.cos(rotacionCuerpoRad) * retrocesoOjo
      ]
      const distanciaMira = 30
      const mira: [number, number, number] = [
        ojo[0] - Math.sin(rotacionCuerpoRad) * distanciaMira,
        ojo[1] - 0.5,
        ojo[2] - Math.cos(rotacionCuerpoRad) * distanciaMira
      ]
      vista = mat4.lookAt(mat4.create(), ojo, mira, [0, 1, 0])
    }
   
  // camaras en perspectiva estandar
  } else {
    proyeccion = mat4.perspective(mat4.create(), Math.PI / 4, relacionAspecto, 0.1, 200.0)

    // tercera persona atras y arriba
    if (modo === 'tercera') {
      const distancia = 18
      const altura = 14
      const ojo: [number, number, number] = [
        posTanque[0] + Math.sin(rotacionCuerpoRad) * distancia,
        posTanque[1] + altura,
        posTanque[2] + Math.cos(rotacionCuerpoRad) * distancia
      ]
      const mira: [number, number, number] = [posTanque[0], posTanque[1] + 3, posTanque[2]]
      vista = mat4.lookAt(mat4.create(), ojo, mira, [0, 1, 0])
      
    // vista cenital desde muy arriba
    } else {
      vista = mat4.lookAt(mat4.create(), [posTanque[0], 35, posTanque[2] + 0.01], posTanque, [0, 0, -1])
    }
  }

  return { vista, proyeccion }
}

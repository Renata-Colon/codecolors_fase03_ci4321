// camara

import { mat4, vec3 } from 'gl-matrix'
import { PuntaCanon } from './tipos'
import { easeOutCubic, interpolarVec3 } from './interpolacion'

export type modoCamara = 'tercera' | 'cenital' | 'primera'

export interface MatricesCamara {
  vista: mat4
  proyeccion: mat4
}

// variables para la transicion entre camaras
let modoAnterior: modoCamara | null = null
let tiempoTransicion = 1.0
const DURACION_TRANSICION = 0.22
const eyeActual = vec3.fromValues(0, 8.5, 18.5)
const targetActual = vec3.fromValues(0, 1.0, -2.0)
const eyeOrigen = vec3.create()
const targetOrigen = vec3.create()

// variables para el temblor de camara
let intensidadShake = 0
let tiempoShake = 0
let duracionShake = 0.25

// activa el temblor de camara
export function activarShakeCamara(intensidad: number, duracion: number = 0.25): void {
  intensidadShake = Math.max(intensidadShake, intensidad)
  tiempoShake = Math.max(tiempoShake, duracion)
  duracionShake = Math.max(duracionShake, duracion)
}

export function configurarCamara(
  modo: modoCamara,
  aspecto: number,
  posTanque: [number, number, number],
  rotCuerpoRad: number,
  puntaCanon?: PuntaCanon,
  dt: number = 0.016
): MatricesCamara {
  const vista = mat4.create()
  const proyeccion = mat4.create()
  mat4.perspective(proyeccion, (50 * Math.PI) / 180, aspecto, 0.1, 300.0)

  // reinicia la transicion si se cambia de camara
  if (modoAnterior !== modo) {
    if (modoAnterior !== null) {
      vec3.copy(eyeOrigen, eyeActual)
      vec3.copy(targetOrigen, targetActual)
      tiempoTransicion = 0.0
    }
    modoAnterior = modo
  }

  const eyeDestino = vec3.create()
  const targetDestino = vec3.create()

  if (modo === 'cenital') {
    vec3.set(eyeDestino, posTanque[0], 34, posTanque[2] + 0.01)
    vec3.set(targetDestino, posTanque[0], posTanque[1], posTanque[2])
  } else if (modo === 'primera' && puntaCanon) {
    const offsetAdelante = 0.7
    vec3.set(
      eyeDestino,
      puntaCanon.posicion[0] + puntaCanon.adelante[0] * offsetAdelante,
      puntaCanon.posicion[1] + puntaCanon.adelante[1] * offsetAdelante,
      puntaCanon.posicion[2] + puntaCanon.adelante[2] * offsetAdelante
    )
    vec3.set(
      targetDestino,
      eyeDestino[0] + puntaCanon.adelante[0] * 10,
      eyeDestino[1] + puntaCanon.adelante[1] * 10,
      eyeDestino[2] + puntaCanon.adelante[2] * 10
    )
  } else {
    // camara en tercera persona detras del tanque
    const dist = 18.5
    const alto = 8.5
    vec3.set(
      eyeDestino,
      posTanque[0] + Math.sin(rotCuerpoRad) * dist,
      posTanque[1] + alto,
      posTanque[2] + Math.cos(rotCuerpoRad) * dist
    )
    vec3.set(
      targetDestino,
      posTanque[0] - Math.sin(rotCuerpoRad) * 2.5,
      posTanque[1] + 1.2,
      posTanque[2] - Math.cos(rotCuerpoRad) * 2.5
    )
  }

  if (tiempoTransicion < 1.0) {
    tiempoTransicion = Math.min(1.0, tiempoTransicion + dt / DURACION_TRANSICION)
    interpolarVec3(eyeActual, eyeOrigen, eyeDestino, tiempoTransicion, easeOutCubic)
    interpolarVec3(targetActual, targetOrigen, targetDestino, tiempoTransicion, easeOutCubic)
  } else {
    vec3.copy(eyeActual, eyeDestino)
    vec3.copy(targetActual, targetDestino)
  }

  // suma un desplazamiento aleatorio cuando hay shake
  const eyeFinal = vec3.clone(eyeActual)
  const targetFinal = vec3.clone(targetActual)
  if (tiempoShake > 0) {
    tiempoShake = Math.max(0, tiempoShake - dt)
    const factor = tiempoShake > 0 ? intensidadShake * (tiempoShake / duracionShake) : 0
    const offsetX = (Math.random() - 0.5) * 2 * factor
    const offsetY = (Math.random() - 0.5) * 2 * factor
    const offsetZ = (Math.random() - 0.5) * 2 * factor

    eyeFinal[0] += offsetX
    eyeFinal[1] += offsetY
    eyeFinal[2] += offsetZ
    targetFinal[0] += offsetX
    targetFinal[1] += offsetY
    targetFinal[2] += offsetZ
  } else {
    intensidadShake = 0
  }

  mat4.lookAt(vista, eyeFinal, targetFinal, [0, 1, 0])
  return { vista, proyeccion }
}

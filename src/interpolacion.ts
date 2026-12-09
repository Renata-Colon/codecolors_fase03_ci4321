import { vec3, vec4 } from 'gl-matrix'

// acota un valor t al intervalo [0, 1] usando solo Math
export function saturar(t: number): number {
  return Math.max(0, Math.min(1, t))
}

// easeInOutSine: aceleracion y desaceleracion suave (ideal para camaras)
export function easeInOutSine(t: number): number {
  const x = saturar(t)
  return -(Math.cos(Math.PI * x) - 1) / 2
}

// easeOutCubic: arranque rapido y frenado suave
export function easeOutCubic(t: number): number {
  const x = saturar(t)
  return 1 - Math.pow(1 - x, 3)
}

// easeInOutQuad: curva cuadratica simetrica 
export function easeInOutQuad(t: number): number {
  const x = saturar(t)
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2
}

// easeOutBack: ligero rebote al llegar al destino 
export function easeOutBack(t: number): number {
  const x = saturar(t)
  const c1 = 1.70158
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2)
}

// interpolacion escalar con funcion de easing arbitraria
export function interpolarEscalar(
  inicio: number,
  fin: number,
  t: number,
  easing: (u: number) => number = easeInOutSine
): number {
  const factor = easing(t)
  return inicio + (fin - inicio) * factor
}

// interpolacion no lineal de vectores 3D usando gl-matrix
export function interpolarVec3(
  salida: vec3,
  inicio: vec3,
  fin: vec3,
  t: number,
  easing: (u: number) => number = easeInOutSine
): vec3 {
  const factor = easing(t)
  return vec3.lerp(salida, inicio, fin, factor)
}

// interpolacion no lineal de colores RGBA usando gl-matrix
export function interpolarColorRGBA(
  salida: vec4,
  colorInicio: vec4,
  colorFin: vec4,
  t: number,
  easing: (u: number) => number = easeInOutQuad
): vec4 {
  const factor = easing(t)
  return vec4.lerp(salida, colorInicio, colorFin, factor)
}
import { mat3, mat4, vec4 } from 'gl-matrix'
import { Particula } from './tipos'
import { texturasJuego } from './texturas'
import {
  easeInOutQuad,
  easeOutBack,
  easeOutCubic,
  interpolarColorRGBA,
  interpolarEscalar,
} from './interpolacion'

export interface PresetVisualParticula {
  texturaKey: 'particulaBrasa' | 'particulaHumo' | 'particulaEscombro' | 'particulaCeniza' | 'particulaEstrella'
  blending: 'aditivo' | 'normal'
  colorInicio: vec4
  colorFin: vec4
  easingTamano: (t: number) => number
  easingAlfa: (t: number) => number
}

// presets visuales por cada familia de particulas
export const PRESETS_VISUALES: Record<string, PresetVisualParticula> = {
  // familia 1: rafagas balisticas / brasas de fuego al disparar
  brasas: {
    texturaKey: 'particulaBrasa',
    blending: 'aditivo',
    colorInicio: vec4.fromValues(1.0, 0.92, 0.45, 1.0),
    colorFin: vec4.fromValues(1.0, 0.25, 0.02, 0.0),
    easingTamano: easeOutBack,
    easingAlfa: easeInOutQuad,
  },
  // familia 2: fluidos y gases / humo ascendente del canon o lava
  humo: {
    texturaKey: 'particulaHumo',
    blending: 'normal',
    colorInicio: vec4.fromValues(0.75, 0.72, 0.70, 0.55), // Mas suave para parecer nube
    colorFin: vec4.fromValues(0.35, 0.32, 0.32, 0.0),    // Se disipa a 0.0
    easingTamano: easeOutCubic,
    easingAlfa: easeInOutQuad,
  },
  // familia 3: escombros y fragmentos al destruir objetivos
  escombros: {
    texturaKey: 'particulaEscombro',
    blending: 'normal',
    colorInicio: vec4.fromValues(0.95, 0.55, 0.95, 1.0),
    colorFin: vec4.fromValues(0.45, 0.20, 0.50, 0.0),
    easingTamano: easeOutCubic,
    easingAlfa: easeInOutQuad,
  },
  // escombros objetivo morado [0.5, 0.1, 0.6] + proyectil azul [0.3, 0.7, 1.0]
  escombrosMorado: {
    texturaKey: 'particulaEscombro',
    blending: 'normal',
    colorInicio: vec4.fromValues(0.45, 0.42, 0.85, 1.0), // Mezcla violeta-azul brillante
    colorFin: vec4.fromValues(0.22, 0.12, 0.45, 0.0),    // Se oscurece al desvanecerse
    easingTamano: easeOutCubic,
    easingAlfa: easeInOutQuad,
  },
  // escombros objetivo verde [0.1, 0.8, 0.2] + proyectil azul [0.3, 0.7, 1.0]
  escombrosVerde: {
    texturaKey: 'particulaEscombro',
    blending: 'normal',
    colorInicio: vec4.fromValues(0.20, 0.78, 0.62, 1.0), // Mezcla turquesa/aguamarina
    colorFin: vec4.fromValues(0.08, 0.35, 0.30, 0.0),
    easingTamano: easeOutCubic,
    easingAlfa: easeInOutQuad,
  },
  // familia 4: clima ambiental continuo / ceniza volcanica con wander
  ceniza: {
    texturaKey: 'particulaCeniza',
    blending: 'aditivo',
    colorInicio: vec4.fromValues(1.0, 0.65, 0.22, 0.95),
    colorFin: vec4.fromValues(0.85, 0.30, 0.05, 0.0),
    easingTamano: easeInOutQuad,
    easingAlfa: easeInOutQuad,
  },
  // extra para steering seek/orbit (energia magica alrededor de objetivos)
  magia: {
    texturaKey: 'particulaEstrella',
    blending: 'aditivo',
    colorInicio: vec4.fromValues(1.0, 0.95, 0.35, 1.0),// Amarillo oro brillante
    colorFin: vec4.fromValues(0.3, 0.85, 1.0, 0.0),// Cian / destello cósmico al final
    easingTamano: easeOutBack,
    easingAlfa: easeInOutQuad,
  },
  
  estelaRoja: {
    texturaKey: 'particulaBrasa',
    blending: 'aditivo',
    colorInicio: vec4.fromValues(1.0, 0.20, 0.03, 0.85), // Rojo vivo desde que nace
    colorFin: vec4.fromValues(0.80, 0.01, 0.0, 0.0),     // Rojo carmesí al desvanecerse
    easingTamano: easeOutBack,
    easingAlfa: easeInOutQuad,
  },
  
  fuegoRojo: {
    texturaKey: 'particulaEstrella',
    blending: 'aditivo',
    colorInicio: vec4.fromValues(1.0, 0.25, 0.25, 1.0),
    colorFin: vec4.fromValues(1.0, 0.05, 0.0, 0.0),
    easingTamano: easeOutBack,
    easingAlfa: easeInOutQuad,
  },
  fuegoCyan: {
    texturaKey: 'particulaEstrella',
    blending: 'aditivo',
    colorInicio: vec4.fromValues(0.2, 0.95, 1.0, 1.0),
    colorFin: vec4.fromValues(0.0, 0.35, 1.0, 0.0),
    easingTamano: easeOutBack,
    easingAlfa: easeInOutQuad,
  },
  fuegoOro: {
    texturaKey: 'particulaEstrella',
    blending: 'aditivo',
    colorInicio: vec4.fromValues(1.0, 0.92, 0.3, 1.0),
    colorFin: vec4.fromValues(1.0, 0.45, 0.05, 0.0),
    easingTamano: easeOutBack,
    easingAlfa: easeInOutQuad,
  },
  fuegoMagenta: {
    texturaKey: 'particulaEstrella',
    blending: 'aditivo',
    colorInicio: vec4.fromValues(1.0, 0.3, 0.95, 1.0),
    colorFin: vec4.fromValues(0.55, 0.0, 0.85, 0.0),
    easingTamano: easeOutBack,
    easingAlfa: easeInOutQuad,
  },
}

const PRESET_DEFECTO = PRESETS_VISUALES.brasas

export class RenderizadorParticulas {
  private gl: WebGL2RenderingContext
  private ff: any
  private modelMatrix = mat4.create()
  private normalMatrix = mat3.create()
  private colorActual = vec4.create()
  private activasOrdenadas: { particula: Particula; profundidad: number }[] = []

  constructor(gl: WebGL2RenderingContext, ff: any) {
    this.gl = gl
    this.ff = ff
  }

  public renderizar(
    particulas: Particula[],
    matrizVista: Float32Array,
    vaoQuad: WebGLVertexArrayObject | null,
    numIndices: number,
    texturas: texturasJuego | null
  ): void {
    if (!vaoQuad || particulas.length === 0) return

    // 1. filtrar activas y calcular profundidad en espacio de camara (painter's algorithm)
    this.activasOrdenadas.length = 0
    for (let i = 0; i < particulas.length; i++) {
      const p = particulas[i]
      if (!p.activa) continue
      const zCam =
        matrizVista[2] * p.posicion[0] +
        matrizVista[6] * p.posicion[1] +
        matrizVista[10] * p.posicion[2] +
        matrizVista[14]
      this.activasOrdenadas.push({ particula: p, profundidad: zCam })
    }

    if (this.activasOrdenadas.length === 0) return

    // ordenar de mas lejana (z mas negativo) a mas cercana
    this.activasOrdenadas.sort((a, b) => a.profundidad - b.profundidad)

    // 2. extraer ejes right, up y forward de la matriz de vista para billboard esferico
    const rightX = matrizVista[0]
    const rightY = matrizVista[4]
    const rightZ = matrizVista[8]

    const upX = matrizVista[1]
    const upY = matrizVista[5]
    const upZ = matrizVista[9]

    const fwdX = matrizVista[2]
    const fwdY = matrizVista[6]
    const fwdZ = matrizVista[10]

    // 3. preparar estado WebGL
    this.ff.disable('lighting')
    this.gl.disable(this.gl.CULL_FACE)
    this.gl.enable(this.gl.BLEND)
    this.gl.depthMask(false)
    this.gl.bindVertexArray(vaoQuad)

    let texturaActual: WebGLTexture | null | undefined = undefined
    let modoBlendingActual: 'aditivo' | 'normal' | null = null

    for (let i = 0; i < this.activasOrdenadas.length; i++) {
      const p = this.activasOrdenadas[i].particula
      const preset = PRESETS_VISUALES[p.presetId] || PRESET_DEFECTO
      const t = Math.max(0, Math.min(1, p.vidaActual / Math.max(0.0001, p.vidaMaxima)))

      // cambiar modo de blending solo cuando cambia el tipo de particula
      if (preset.blending !== modoBlendingActual) {
        modoBlendingActual = preset.blending
        if (modoBlendingActual === 'aditivo') {
          this.gl.blendFunc(this.gl.SRC_ALPHA, this.gl.ONE)
        } else {
          this.gl.blendFunc(this.gl.SRC_ALPHA, this.gl.ONE_MINUS_SRC_ALPHA)
        }
      }

      // enlazar textura solo cuando cambia
      const texDeseada = texturas ? texturas[preset.texturaKey] : null
      if (texDeseada !== texturaActual) {
        texturaActual = texDeseada
        if (texDeseada) {
          this.ff.enable('texture2D')
          this.gl.activeTexture(this.gl.TEXTURE0)
          this.gl.bindTexture(this.gl.TEXTURE_2D, texDeseada)
        } else {
          this.ff.disable('texture2D')
        }
      }

      // interpolacion no lineal de tamano y color/alfa (escalado 2.2x para buena visibilidad)
      const tamano = interpolarEscalar(p.tamanoInicial, p.tamanoFinal, t, preset.easingTamano) * 2.2
      interpolarColorRGBA(this.colorActual, preset.colorInicio, preset.colorFin, t, preset.easingAlfa)

      // fade suave al nacer (primer 12% de vida) para evitar aparicion brusca
      const fadeEntrada = t < 0.12 ? easeInOutQuad(t / 0.12) : 1.0
      const alfaFinal = this.colorActual[3] * fadeEntrada

      // construir matriz de billboard esferico completo (mira a la camara en los 3 ejes)
      mat4.identity(this.modelMatrix)
      this.modelMatrix[0] = rightX * tamano
      this.modelMatrix[1] = rightY * tamano
      this.modelMatrix[2] = rightZ * tamano

      this.modelMatrix[4] = upX * tamano
      this.modelMatrix[5] = upY * tamano
      this.modelMatrix[6] = upZ * tamano

      this.modelMatrix[8] = fwdX * tamano
      this.modelMatrix[9] = fwdY * tamano
      this.modelMatrix[10] = fwdZ * tamano

      this.modelMatrix[12] = p.posicion[0]
      this.modelMatrix[13] = p.posicion[1]
      this.modelMatrix[14] = p.posicion[2]

      this.ff.setModelMatrix(this.modelMatrix)
      mat3.normalFromMat4(this.normalMatrix, this.modelMatrix)
      this.ff.setNormalMatrix(this.normalMatrix)

      // en blending aditivo multiplicamos RGB por alfaFinal para garantizar desvanecimiento total
      if (modoBlendingActual === 'aditivo') {
        this.ff.setColor([
          this.colorActual[0] * alfaFinal,
          this.colorActual[1] * alfaFinal,
          this.colorActual[2] * alfaFinal,
          alfaFinal,
        ])
      } else {
        this.ff.setColor([
          this.colorActual[0],
          this.colorActual[1],
          this.colorActual[2],
          alfaFinal,
        ])
      }

      this.ff.drawElements(this.gl.TRIANGLES, numIndices, this.gl.UNSIGNED_SHORT, 0)
    }

    // 4. restaurar estado limpio para la interfaz 2D
    this.ff.disable('texture2D')
    this.gl.activeTexture(this.gl.TEXTURE0)
    this.gl.bindTexture(this.gl.TEXTURE_2D, null)
    this.gl.depthMask(true)
    this.gl.disable(this.gl.BLEND)
    this.gl.enable(this.gl.CULL_FACE)
    this.ff.enable('lighting')
  }
}

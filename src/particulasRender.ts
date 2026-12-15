// particulas render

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

// estilos visuales para cada tipo de particula
export const PRESETS_VISUALES: Record<string, PresetVisualParticula> = {
  // chispas al disparar
  brasas: {
    texturaKey: 'particulaBrasa',
    blending: 'aditivo',
    colorInicio: vec4.fromValues(1.0, 0.92, 0.45, 1.0),
    colorFin: vec4.fromValues(1.0, 0.25, 0.02, 0.0),
    easingTamano: easeOutBack,
    easingAlfa: easeInOutQuad,
  },
  // humo del canon y de la lava
  humo: {
    texturaKey: 'particulaHumo',
    blending: 'normal',
    colorInicio: vec4.fromValues(0.75, 0.72, 0.70, 0.55),
    colorFin: vec4.fromValues(0.35, 0.32, 0.32, 0.0),
    easingTamano: easeOutCubic,
    easingAlfa: easeInOutQuad,
  },
  // pedazos al destruir un objetivo
  escombros: {
    texturaKey: 'particulaEscombro',
    blending: 'normal',
    colorInicio: vec4.fromValues(0.95, 0.55, 0.95, 1.0),
    colorFin: vec4.fromValues(0.45, 0.20, 0.50, 0.0),
    easingTamano: easeOutCubic,
    easingAlfa: easeInOutQuad,
  },
  // escombros para los objetivos morados
  escombrosMorado: {
    texturaKey: 'particulaEscombro',
    blending: 'normal',
    colorInicio: vec4.fromValues(0.45, 0.42, 0.85, 1.0),
    colorFin: vec4.fromValues(0.22, 0.12, 0.45, 0.0),
    easingTamano: easeOutCubic,
    easingAlfa: easeInOutQuad,
  },
  // escombros para los objetivos verdes
  escombrosVerde: {
    texturaKey: 'particulaEscombro',
    blending: 'normal',
    colorInicio: vec4.fromValues(0.20, 0.78, 0.62, 1.0),
    colorFin: vec4.fromValues(0.08, 0.35, 0.30, 0.0),
    easingTamano: easeOutCubic,
    easingAlfa: easeInOutQuad,
  },
  // ceniza flotando sobre la lava
  ceniza: {
    texturaKey: 'particulaCeniza',
    blending: 'aditivo',
    colorInicio: vec4.fromValues(1.0, 0.65, 0.22, 0.95),
    colorFin: vec4.fromValues(0.85, 0.30, 0.05, 0.0),
    easingTamano: easeInOutQuad,
    easingAlfa: easeInOutQuad,
  },
  // estrellas girando alrededor de los objetivos
  magia: {
    texturaKey: 'particulaEstrella',
    blending: 'aditivo',
    colorInicio: vec4.fromValues(1.0, 0.95, 0.35, 1.0),
    colorFin: vec4.fromValues(0.3, 0.85, 1.0, 0.0),
    easingTamano: easeOutBack,
    easingAlfa: easeInOutQuad,
  },
  
  estelaRoja: {
    texturaKey: 'particulaBrasa',
    blending: 'aditivo',
    colorInicio: vec4.fromValues(1.0, 0.20, 0.03, 0.85),
    colorFin: vec4.fromValues(0.80, 0.01, 0.0, 0.0),
    easingTamano: easeOutBack,
    easingAlfa: easeInOutQuad,
  },

  // rastro celeste de la bala en el aire
  estelaProyectil: {
    texturaKey: 'particulaBrasa',
    blending: 'aditivo',
    colorInicio: vec4.fromValues(0.45, 0.85, 1.0, 0.9),
    colorFin: vec4.fromValues(0.1, 0.4, 1.0, 0.0),
    easingTamano: easeOutCubic,
    easingAlfa: easeInOutQuad,
  },

  // burbujas cuando el tanque cae a la lava
  burbujasLava: {
    texturaKey: 'particulaBrasa',
    blending: 'aditivo',
    colorInicio: vec4.fromValues(1.0, 0.85, 0.25, 1.0),
    colorFin: vec4.fromValues(1.0, 0.2, 0.0, 0.0),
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

    // filtra las particulas activas y calcula su profundidad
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

    // ordena de atras hacia adelante
    this.activasOrdenadas.sort((a, b) => a.profundidad - b.profundidad)

    // ejes de la camara para orientar los billboards
    const rightX = matrizVista[0]
    const rightY = matrizVista[4]
    const rightZ = matrizVista[8]

    const upX = matrizVista[1]
    const upY = matrizVista[5]
    const upZ = matrizVista[9]

    const fwdX = matrizVista[2]
    const fwdY = matrizVista[6]
    const fwdZ = matrizVista[10]

    // configura webgl para dibujar transparencias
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

      // cambia el tipo de mezcla solo si es distinto al anterior
      if (preset.blending !== modoBlendingActual) {
        modoBlendingActual = preset.blending
        if (modoBlendingActual === 'aditivo') {
          this.gl.blendFunc(this.gl.SRC_ALPHA, this.gl.ONE)
        } else {
          this.gl.blendFunc(this.gl.SRC_ALPHA, this.gl.ONE_MINUS_SRC_ALPHA)
        }
      }

      // cambia la textura solo si es distinta a la anterior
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

      // interpola el tamano y el color segun el tiempo de vida
      const tamano = interpolarEscalar(p.tamanoInicial, p.tamanoFinal, t, preset.easingTamano) * 2.2
      interpolarColorRGBA(this.colorActual, preset.colorInicio, preset.colorFin, t, preset.easingAlfa)

      // aparicion suave al inicio
      const fadeEntrada = t < 0.12 ? easeInOutQuad(t / 0.12) : 1.0
      const alfaFinal = this.colorActual[3] * fadeEntrada

      // arma la matriz mirando siempre a la camara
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

      // multiplica rgb por el alfa en modo aditivo para que se apague bien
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

    // restaura el estado de webgl
    this.ff.disable('texture2D')
    this.gl.activeTexture(this.gl.TEXTURE0)
    this.gl.bindTexture(this.gl.TEXTURE_2D, null)
    this.gl.depthMask(true)
    this.gl.disable(this.gl.BLEND)
    this.gl.enable(this.gl.CULL_FACE)
    this.ff.enable('lighting')
  }
}
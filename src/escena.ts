import { EscenaJuego } from './main'
import { modoCamara } from './camara'
import { PuntaCanon, Particula } from './tipos'
import * as geo from './geometria'
import { CajaAABB } from './fisica'
import { cargarTexturas, texturasJuego } from './texturas'
import { RenderizadorParticulas } from './particulasRender'
import { mat3, mat4, vec4 } from 'gl-matrix'

export class EscenaGrafica implements EscenaJuego {
  private gl: WebGL2RenderingContext
  private ff: any
  private texturas: texturasJuego | null = null
  private renderParticulas: RenderizadorParticulas

  private vaoSuelo: WebGLVertexArrayObject | null = null
  private particulas: Particula[] = []
  private vaoMarLava: WebGLVertexArrayObject | null = null
  private vaoBordesSuelo: WebGLVertexArrayObject | null = null
  private vaoCielo: WebGLVertexArrayObject | null = null
  private vaoMontanas: WebGLVertexArrayObject | null = null
  private vaoCaparazon: WebGLVertexArrayObject | null = null
  private vaoBorde: WebGLVertexArrayObject | null = null
  private vaoPua: WebGLVertexArrayObject | null = null
  private vaoRueda: WebGLVertexArrayObject | null = null
  private vaoRayitaRueda: WebGLVertexArrayObject | null = null
  private vaoBoca: WebGLVertexArrayObject | null = null
  private vaoCanon: WebGLVertexArrayObject | null = null
  private vaoProyectil: WebGLVertexArrayObject | null = null
  private vaoObjetivos: WebGLVertexArrayObject[] = []
  private vaoCuadro: WebGLVertexArrayObject | null = null 
  private vaoEsferaLibre: WebGLVertexArrayObject | null = null
  private vaoAntorcha: WebGLVertexArrayObject | null = null

  // vao y buffer dinamico de uvs para el atlas de caracteres
  private vaoCaracter: WebGLVertexArrayObject | null = null
  private uvBufferCaracter: WebGLBuffer | null = null
  
  private numIndicesSuelo = 0
  private numIndicesMarLava = 0
  private numIndicesBordesSuelo = 0
  private numIndicesCielo = 0
  private numIndicesMontanas = 0
  private numIndicesCaparazon = 0
  private numIndicesBorde = 0
  private numIndicesPua = 0
  private numIndicesRueda = 0
  private numIndicesRayitaRueda = 0
  private numIndicesBoca = 0
  private numIndicesCanon = 0
  private numIndicesProyectil = 0
  private numIndicesObjetivos: number[] = []
  private numIndicesCuadro = 0
  private numIndicesEsferaLibre = 0
  private numIndicesAntorcha = 0
  
  private modelCuerpo = mat4.create()
  private modelRueda = mat4.create()
  private modelCaparazon = mat4.create()
  private modelBorde = mat4.create()
  private modelPua = mat4.create()
  private modelBoca = mat4.create()
  private modelElevacion = mat4.create()
  private modelUI = mat4.create()
  private modelEsferaLibre = mat4.create()
  private modelAntorcha = mat4.create()
  private normalMatrix = mat3.create()

  private desplazamientoX = 0
  private desplazamientoY = 0
  private desplazamientoZ = 0
  private rotacionCuerpoRad = 0
  private rotacionTorretaRad = 0
  private inclinacionCanonRad = 45 * (Math.PI / 180)
  private nivelFuerzaActual: 1 | 2 | 3 = 1
  private puntajeActual = 0
  private camaraActual: modoCamara = 'tercera'
  private mostrarMensajeCielo = false

  // desplazamiento hacia atras del canon al disparar
  private retrocesoCanon = 0

  // 0 es verde original, 1 es textura camuflaje procedural, 2 es bowser volcanico
  private modoAspectoCaparazon: 0 | 1 | 2 = 0

  private posicionProyectil: [number, number, number] = [0, 0, 0]
  private proyectilActivo = false
  private mostrarTrayectoria = true
  private objetivosVivos = [true, true, true]
  private posicionesObjetivosActuales: [number, number, number][] = [
    [-8, 1.0, -10],
    [8, 4.5, -12],
    [0, 7.5, -14]
  ]
  private esferasLibres: { pos: [number, number, number], dirZ: number }[] = [
    { pos: [-9, 0.5, -14.5], dirZ: 1 },
    { pos: [0, 0.5, 14.5], dirZ: -1 },
    { pos: [9, 0.5, -5], dirZ: 1 }
  ]
  
  private posicionesAntorchas: { pos: [number, number, number], escala: number }[] = [
    { pos: [-13.8, 0, -13.8], escala: 1.25 },
    { pos: [ 13.8, 0, -13.8], escala: 1.25 },
    { pos: [-13.8, 0,  13.8], escala: 1.25 },
    { pos: [ 13.8, 0,  13.8], escala: 1.25 },
    { pos: [ -5.0, 0, -13.8], escala: 1.05 },
    { pos: [  5.0, 0, -13.8], escala: 1.05 },
    { pos: [-10.5, 0,  -9.5], escala: 0.95 },
    { pos: [ 10.5, 0,  -9.5], escala: 0.95 },
    { pos: [-13.8, 0,  -4.5], escala: 1.05 },
    { pos: [ 13.8, 0,  -4.5], escala: 1.05 },
    { pos: [-13.8, 0,   4.5], escala: 1.05 },
    { pos: [ 13.8, 0,   4.5], escala: 1.05 },
    { pos: [ -5.5, 0,  13.8], escala: 1.00 },
    { pos: [  5.5, 0,  13.8], escala: 1.00 },
    { pos: [ -4.5, 0,   3.5], escala: 0.85 },
    { pos: [  4.5, 0,   3.5], escala: 0.85 },
  ]
  
  public fijarParticulas(particulas: Particula[]): void {
     this.particulas = particulas
  }
  
  public obtenerEsferasLibres(): { pos: [number, number, number], dirZ: number }[] {
    return this.esferasLibres
  }
  
  public obtenerPosicionesRuedas(): [number, number, number][] {
    const s = this.ESCALA_TANQUE
    const cos = Math.cos(this.rotacionCuerpoRad)
    const sin = Math.sin(this.rotacionCuerpoRad)
    const ruedasLocales: [number, number][] = [
      [-0.9, -0.7], // delantera izquierda
      [ 0.9, -0.7], // delantera derecha
      [-0.9,  0.7], // trasera izquierda
      [ 0.9,  0.7], // trasera derecha
    ]

    return ruedasLocales.map(([rx, rz]) => {
      const lx = rx * s
      const lz = rz * s
      // Rotación en Y en el espacio del mundo + traslación del tanque
      const mundoX = this.desplazamientoX + (lx * cos + lz * sin)
      const mundoZ = this.desplazamientoZ + (-lx * sin + lz * cos)
      return [mundoX, 0.22, mundoZ]
    })
  }
  
  public obtenerCajasEsferasLibres(): CajaAABB[] {
    const radio = 0.5
    return this.esferasLibres.map((esfera) => ({
      min: [esfera.pos[0] - radio, esfera.pos[1] - radio, esfera.pos[2] - radio],
      max: [esfera.pos[0] + radio, esfera.pos[1] + radio, esfera.pos[2] + radio]
    }))
  }
  
  public alternarMensajeCielo(): void {
    this.mostrarMensajeCielo = !this.mostrarMensajeCielo
  }

  // activar el retroceso visual del canon cuando dispara
  public activarRetrocesoCanon(): void {
    this.retrocesoCanon = 0.45
  }
  
  private dibujarMensajeCielo3D(): void {
    if (
      !this.mostrarMensajeCielo ||
      !this.texturas?.fuente ||
      !this.texturas?.glifosFuente ||
      !this.vaoCaracter ||
      !this.uvBufferCaracter
    ) return

    // Dividimos el mensaje en líneas para formar un bloque centrado
    const lineas = [
      'NOS VEMOS EN',
      'GRAFICAS 2'
    ]
    const altoLetra = 2.6
    const espaciadoLineas = altoLetra * 1.35 // Separación vertical entre renglones

    this.ff.disable('lighting')
    this.gl.disable(this.gl.CULL_FACE)
    this.gl.enable(this.gl.BLEND)
    this.gl.blendFunc(this.gl.SRC_ALPHA, this.gl.ONE_MINUS_SRC_ALPHA)
    this.gl.depthMask(false)

    this.ff.enable('texture2D')
    this.gl.activeTexture(this.gl.TEXTURE0)
    this.gl.bindTexture(this.gl.TEXTURE_2D, this.texturas.fuente)
    this.ff.setColor([1.0, 0.9, 0.3])
    this.gl.bindVertexArray(this.vaoCaracter)

    // Posición estática en el centro del cielo sobre la plataforma
    const baseMensaje = mat4.create()
    mat4.translate(baseMensaje, baseMensaje, [0, 30.0, -4.0])
    mat4.rotateX(baseMensaje, baseMensaje, Math.PI / 2)

    // Calculamos la altura total del bloque para que quede centrado verticalmente
    const altoTotalBloque = (lineas.length - 1) * espaciadoLineas
    const espacio = altoLetra * 0.45
    const tracking = altoLetra * 0.12

    for (let idxLinea = 0; idxLinea < lineas.length; idxLinea++) {
      const textoLinea = lineas[idxLinea]
      const anchoLinea = this.medirTexto(textoLinea, altoLetra)

      // Cada línea se centra horizontalmente en X y baja en Y local según su índice
      let cursorX = -anchoLinea * 0.5
      const cursorY = (altoTotalBloque * 0.5) - idxLinea * espaciadoLineas

      for (let i = 0; i < textoLinea.length; i++) {
        const ch = textoLinea[i]
        if (ch === ' ') {
          cursorX += espacio
          continue
        }

        const glifo = this.texturas.glifosFuente[ch]
        if (!glifo) {
          cursorX += espacio
          continue
        }

        const anchoLetra = altoLetra * glifo.aspecto
        const uvs = new Float32Array([
          glifo.u0, glifo.vBot,   glifo.u1, glifo.vBot,   glifo.u1, glifo.vTop,
          glifo.u0, glifo.vBot,   glifo.u1, glifo.vTop,   glifo.u0, glifo.vTop,
        ])

        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.uvBufferCaracter)
        this.gl.bufferSubData(this.gl.ARRAY_BUFFER, 0, uvs)

        mat4.copy(this.modelUI, baseMensaje)
        mat4.translate(this.modelUI, this.modelUI, [cursorX + anchoLetra * 0.5, cursorY, 0])
        mat4.scale(this.modelUI, this.modelUI, [anchoLetra, altoLetra, 1])
        this.fijarModelo(this.modelUI)
        this.ff.drawElements(this.gl.TRIANGLES, 6, this.gl.UNSIGNED_SHORT, 0)

        cursorX += anchoLetra + tracking
      }
    }

    this.sinTextura()
    this.gl.depthMask(true)
    this.gl.disable(this.gl.BLEND)
    this.gl.enable(this.gl.CULL_FACE)
    this.ff.enable('lighting')
  }

  
  private rotacionRuedaRad = 0
  private ultimaX = 0
  private ultimaZ = 0
  private readonly RADIO_RUEDA = 0.35
  private readonly ESCALA_TANQUE = 1.18
  private readonly NIVEL_MAR_LAVA = -1.2

  private readonly colorCaparazon: [number, number, number] = [0.15, 0.55, 0.15]
  private readonly colorBorde: [number, number, number] = [0.95, 0.9, 0.78]
  private readonly colorPua: [number, number, number] = [0.9, 0.8, 0.5]
  private readonly colorRueda: [number, number, number] = [0.12, 0.12, 0.12]
  private readonly colorBoca: [number, number, number] = [0.03, 0.03, 0.03]
  private readonly colorCanon: [number, number, number] = [0.25, 0.25, 0.28]

  constructor(gl: WebGL2RenderingContext, ff: any) {
    this.gl = gl
    this.ff = ff
    this.renderParticulas = new RenderizadorParticulas(gl, ff)
    this.inicializarGeometria()
  }

  public async cargarTexturas(): Promise<void> {
    this.texturas = await cargarTexturas(this.gl)
    console.log('texturas cargadas correctamente')
  }

  private sinTextura(): void {
    this.ff.disable('texture2D')
    this.gl.activeTexture(this.gl.TEXTURE0)
    this.gl.bindTexture(this.gl.TEXTURE_2D, null)
  }

  // actualiza matriz de modelo y su matriz normal correspondiente
  private fijarModelo(modelo: mat4): void {
    this.ff.setModelMatrix(modelo)
    mat3.normalFromMat4(this.normalMatrix, modelo)
    this.ff.setNormalMatrix(this.normalMatrix)
  }
  
  public actualizarEsferaLibre(dt: number): void {
    const velocidad = 10.0
    const radioEsfera = 0.5
    const limiteSuelo = 15.0 - radioEsfera

    for (const esfera of this.esferasLibres) {
      esfera.pos[2] += esfera.dirZ * velocidad * dt
      if (esfera.pos[2] >= limiteSuelo) {
        esfera.pos[2] = limiteSuelo
        esfera.dirZ = -1
      } else if (esfera.pos[2] <= -limiteSuelo) {
        esfera.pos[2] = -limiteSuelo
        esfera.dirZ = 1
      }
    }

    // recuperar suavemente el retroceso del canon hacia su posicion normal
    if (this.retrocesoCanon > 0) {
      this.retrocesoCanon = Math.max(0, this.retrocesoCanon - dt * 2.2)
    }
  }

  private crearVAO(
    posiciones: Float32Array,
    normales: Float32Array,
    uvs: Float32Array,
    indices: Uint16Array
  ): WebGLVertexArrayObject {
    const vao = this.gl.createVertexArray()!
    this.gl.bindVertexArray(vao)

    const posBuffer = this.gl.createBuffer()!
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, posBuffer)
    this.gl.bufferData(this.gl.ARRAY_BUFFER, posiciones, this.gl.STATIC_DRAW)
    this.gl.enableVertexAttribArray(0)
    this.gl.vertexAttribPointer(0, 3, this.gl.FLOAT, false, 0, 0)

    const normBuffer = this.gl.createBuffer()!
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, normBuffer)
    this.gl.bufferData(this.gl.ARRAY_BUFFER, normales, this.gl.STATIC_DRAW)
    this.gl.enableVertexAttribArray(1)
    this.gl.vertexAttribPointer(1, 3, this.gl.FLOAT, false, 0, 0)

    const uvBuffer = this.gl.createBuffer()!
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, uvBuffer)
    this.gl.bufferData(this.gl.ARRAY_BUFFER, uvs, this.gl.STATIC_DRAW)
    this.gl.enableVertexAttribArray(3)
    this.gl.vertexAttribPointer(3, 2, this.gl.FLOAT, false, 0, 0)

    const idxBuffer = this.gl.createBuffer()!
    this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER, idxBuffer)
    this.gl.bufferData(this.gl.ELEMENT_ARRAY_BUFFER, indices, this.gl.STATIC_DRAW)

    this.gl.bindVertexArray(null)
    return vao
  }

  private inicializarGeometria() {
    // cielo de galaxia gris
    const cielo = geo.crearEsfera(150, 32, 32)
    for (let i = 0; i < cielo.uvs.length; i += 2) {
      cielo.uvs[i] *= 5
      cielo.uvs[i + 1] *= 3
    }
    this.vaoCielo = this.crearVAO(cielo.posiciones, cielo.normales, cielo.uvs, cielo.indices)
    this.numIndicesCielo = cielo.numIndices

    // mar de lava inferior bajo la plataforma volcanica
    const tamMar = 95
    const yMar = this.NIVEL_MAR_LAVA
    const posMarLava = new Float32Array([
      -tamMar, yMar, -tamMar,
       tamMar, yMar, -tamMar,
       tamMar, yMar,  tamMar,
      -tamMar, yMar,  tamMar,
    ])
    const normMarLava = new Float32Array([
      0, 1, 0,
      0, 1, 0,
      0, 1, 0,
      0, 1, 0,
    ])
    const uvsMarLava = new Float32Array([
      0, 14,
      14, 14,
      14, 0,
      0, 0,
    ])
    const idxMarLava = new Uint16Array([0, 2, 1, 0, 3, 2])
    this.vaoMarLava = this.crearVAO(posMarLava, normMarLava, uvsMarLava, idxMarLava)
    this.numIndicesMarLava = 6

    // plataforma de juego de piedra volcanica
    const suelo = geo.crearSuelo()
    this.vaoSuelo = this.crearVAO(suelo.posiciones, suelo.normales, suelo.uvs, suelo.indices)
    this.numIndicesSuelo = suelo.numIndices

    const bordesSuelo = geo.crearBordesSuelo()
    this.vaoBordesSuelo = this.crearVAO(bordesSuelo.posiciones, bordesSuelo.normales, bordesSuelo.uvs, bordesSuelo.indices)
    this.numIndicesBordesSuelo = bordesSuelo.numIndices

    const montana = geo.crearMontana()
    this.vaoMontanas = this.crearVAO(montana.posiciones, montana.normales, montana.uvs, montana.indices)
    this.numIndicesMontanas = montana.numIndices

    const caparazon = geo.crearCaparazon(1.2, 20)
    this.vaoCaparazon = this.crearVAO(caparazon.posiciones, caparazon.normales, caparazon.uvs, caparazon.indices)
    this.numIndicesCaparazon = caparazon.numIndices

    const borde = geo.crearBordeCaparazon()
    this.vaoBorde = this.crearVAO(borde.posiciones, borde.normales, borde.uvs, borde.indices)
    this.numIndicesBorde = borde.numIndices

    const pua = geo.crearPua(0.18, 0.5, 10)
    this.vaoPua = this.crearVAO(pua.posiciones, pua.normales, pua.uvs, pua.indices)
    this.numIndicesPua = pua.numIndices

    const rueda = geo.crearRueda(0.35, 0.25, 16)
    this.vaoRueda = this.crearVAO(rueda.posiciones, rueda.normales, rueda.uvs, rueda.indices)
    this.numIndicesRueda = rueda.numIndices

    const rayita = geo.crearRayitaRueda()
    this.vaoRayitaRueda = this.crearVAO(rayita.posiciones, rayita.normales, rayita.uvs, rayita.indices)
    this.numIndicesRayitaRueda = rayita.numIndices

    const boca = geo.crearBoca(0.55)
    this.vaoBoca = this.crearVAO(boca.posiciones, boca.normales, boca.uvs, boca.indices)
    this.numIndicesBoca = boca.numIndices

    const canon = geo.crearCanon()
    this.vaoCanon = this.crearVAO(canon.posiciones, canon.normales, canon.uvs, canon.indices)
    this.numIndicesCanon = canon.numIndices

    const proyectil = geo.crearEsfera(0.25, 20, 20)
    this.vaoProyectil = this.crearVAO(proyectil.posiciones, proyectil.normales, proyectil.uvs, proyectil.indices)
    this.numIndicesProyectil = proyectil.numIndices

    for (let i = 0; i < 3; i++) {
      const obj = geo.crearEsfera(0.8, 24, 24)
      this.vaoObjetivos.push(this.crearVAO(obj.posiciones, obj.normales, obj.uvs, obj.indices))
      this.numIndicesObjetivos.push(obj.numIndices)
    }

    const cuadro = geo.crearCuadro(1, 1)
    this.vaoCuadro = this.crearVAO(cuadro.posiciones, cuadro.normales, cuadro.uvs, cuadro.indices)
    this.numIndicesCuadro = cuadro.numIndices

    const esferaLibre = geo.crearEsfera(0.5, 20, 20)
    this.vaoEsferaLibre = this.crearVAO(esferaLibre.posiciones, esferaLibre.normales, esferaLibre.uvs, esferaLibre.indices)
    this.numIndicesEsferaLibre = esferaLibre.numIndices

    const antorcha = geo.crearCuadro(0.9, 1.8)
    this.vaoAntorcha = this.crearVAO(antorcha.posiciones, antorcha.normales, antorcha.uvs, antorcha.indices)
    this.numIndicesAntorcha = antorcha.numIndices

    // vao dedicado al atlas de texto con uvs dinamicas
    const charQuad = geo.crearCuadro(1, 1)
    this.vaoCaracter = this.gl.createVertexArray()!
    this.gl.bindVertexArray(this.vaoCaracter)

    const charPosBuf = this.gl.createBuffer()!
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, charPosBuf)
    this.gl.bufferData(this.gl.ARRAY_BUFFER, charQuad.posiciones, this.gl.STATIC_DRAW)
    this.gl.enableVertexAttribArray(0)
    this.gl.vertexAttribPointer(0, 3, this.gl.FLOAT, false, 0, 0)

    const charNormBuf = this.gl.createBuffer()!
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, charNormBuf)
    this.gl.bufferData(this.gl.ARRAY_BUFFER, charQuad.normales, this.gl.STATIC_DRAW)
    this.gl.enableVertexAttribArray(1)
    this.gl.vertexAttribPointer(1, 3, this.gl.FLOAT, false, 0, 0)

    this.uvBufferCaracter = this.gl.createBuffer()!
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.uvBufferCaracter)
    this.gl.bufferData(this.gl.ARRAY_BUFFER, charQuad.uvs, this.gl.DYNAMIC_DRAW)
    this.gl.enableVertexAttribArray(3)
    this.gl.vertexAttribPointer(3, 2, this.gl.FLOAT, false, 0, 0)

    const charIdxBuf = this.gl.createBuffer()!
    this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER, charIdxBuf)
    this.gl.bufferData(this.gl.ELEMENT_ARRAY_BUFFER, charQuad.indices, this.gl.STATIC_DRAW)
    this.gl.bindVertexArray(null)
  }

  private actualizarMatricesTanque(): void {
    const s = this.ESCALA_TANQUE
    mat4.identity(this.modelCuerpo)
    mat4.translate(this.modelCuerpo, this.modelCuerpo, [this.desplazamientoX, this.RADIO_RUEDA * s + this.desplazamientoY, this.desplazamientoZ])
    mat4.rotateY(this.modelCuerpo, this.modelCuerpo, this.rotacionCuerpoRad)
    mat4.scale(this.modelCuerpo, this.modelCuerpo, [s, s, s])
    
    mat4.copy(this.modelCaparazon, this.modelCuerpo)
    mat4.translate(this.modelCaparazon, this.modelCaparazon, [0, 0.35, 0])
    mat4.rotateY(this.modelCaparazon, this.modelCaparazon, this.rotacionTorretaRad)
    
    mat4.copy(this.modelBorde, this.modelCaparazon)
    
    mat4.copy(this.modelBoca, this.modelCaparazon)
    mat4.translate(this.modelBoca, this.modelBoca, [0, 0.32, -1.05])
    
    mat4.copy(this.modelElevacion, this.modelBoca)
    mat4.rotateX(this.modelElevacion, this.modelElevacion, this.inclinacionCanonRad)
    // retroceso del canon sobre su eje local z cuando dispara
    mat4.translate(this.modelElevacion, this.modelElevacion, [0, 0, this.retrocesoCanon])
  }

  private dibujarPua(latDeg: number, lonDeg: number, escala: number = 1): void {
    mat4.copy(this.modelPua, this.modelCaparazon)
    mat4.rotateY(this.modelPua, this.modelPua, lonDeg * (Math.PI / 180))
    mat4.rotateX(this.modelPua, this.modelPua, latDeg * (Math.PI / 180))
    mat4.translate(this.modelPua, this.modelPua, [0, 0.75, 0])
    mat4.scale(this.modelPua, this.modelPua, [escala, escala, escala])
    this.fijarModelo(this.modelPua)
    this.sinTextura()

    if (this.modoAspectoCaparazon === 2) {
      this.ff.setColor([1.0, 0.75, 0.15])
    } else if (this.modoAspectoCaparazon === 1) {
      this.ff.setColor([0.78, 0.72, 0.55])
    } else {
      this.ff.setColor(this.colorPua)
    }

    this.gl.bindVertexArray(this.vaoPua)
    this.ff.drawElements(this.gl.TRIANGLES, this.numIndicesPua, this.gl.UNSIGNED_SHORT, 0)
  }

  private dibujarAntorchas(vista: Float32Array): void {
    let rightX = vista[0]
    let rightZ = vista[8]
    const len = Math.hypot(rightX, rightZ)
    if (len > 0.0001) {
      rightX /= len
      rightZ /= len
    } else {
      rightX = 1
      rightZ = 0
    }
    const fwdX = -rightZ
    const fwdZ = rightX

    const ordenados = [...this.posicionesAntorchas].sort((a, b) => {
      const zA = vista[2] * a.pos[0] + vista[6] * a.pos[1] + vista[10] * a.pos[2]
      const zB = vista[2] * b.pos[0] + vista[6] * b.pos[1] + vista[10] * b.pos[2]
      return zA - zB
    })

    const t = performance.now() * 0.009

    this.ff.disable('lighting')
    this.gl.disable(this.gl.CULL_FACE)
    this.gl.enable(this.gl.BLEND)
    this.gl.blendFunc(this.gl.SRC_ALPHA, this.gl.ONE_MINUS_SRC_ALPHA)
    this.gl.depthMask(false)

    this.ff.enable('texture2D')
    this.gl.activeTexture(this.gl.TEXTURE0)
    this.gl.bindTexture(this.gl.TEXTURE_2D, this.texturas?.antorcha || null)
    this.ff.setColor([1.0, 1.0, 1.0])
    this.gl.bindVertexArray(this.vaoAntorcha)

    ordenados.forEach((item, idx) => {
      const { pos, escala } = item
      const parpadeo = 1.0 + Math.sin(t + idx * 1.9) * 0.03
      const escX = escala
      const escY = escala * parpadeo

      mat4.identity(this.modelAntorcha)
      this.modelAntorcha[0] = rightX * escX
      this.modelAntorcha[1] = 0
      this.modelAntorcha[2] = rightZ * escX

      this.modelAntorcha[4] = 0
      this.modelAntorcha[5] = escY
      this.modelAntorcha[6] = 0

      this.modelAntorcha[8] = fwdX * escX
      this.modelAntorcha[9] = 0
      this.modelAntorcha[10] = fwdZ * escX

      this.modelAntorcha[12] = pos[0]
      this.modelAntorcha[13] = pos[1] + 0.9 * escY
      this.modelAntorcha[14] = pos[2]

      this.fijarModelo(this.modelAntorcha)
      this.ff.drawElements(this.gl.TRIANGLES, this.numIndicesAntorcha, this.gl.UNSIGNED_SHORT, 0)
    })

    this.sinTextura()
    this.gl.depthMask(true)
    this.gl.disable(this.gl.BLEND)
    this.gl.enable(this.gl.CULL_FACE)
    this.ff.enable('lighting')
  }

  public obtenerPuntaCanon(): PuntaCanon {
    const LARGO_CANON = 2.0
    this.actualizarMatricesTanque()
    const puntaLocal = vec4.fromValues(0, 0, -LARGO_CANON, 1)
    const puntaMundo = vec4.create()
    vec4.transformMat4(puntaMundo, puntaLocal, this.modelElevacion)
    const dirLocal = vec4.fromValues(0, 0, -1, 0)
    const dirMundo = vec4.create()
    vec4.transformMat4(dirMundo, dirLocal, this.modelElevacion)
    vec4.normalize(dirMundo, dirMundo)
    return {
      posicion: [puntaMundo[0], puntaMundo[1], puntaMundo[2]],
      adelante: [dirMundo[0], dirMundo[1], dirMundo[2]]
    }
  }

  public fijarTransformacionTanque(x: number, y: number, z: number, rotCuerpo: number, rotTorreta: number, inclinacion: number): void {
    const dx = x - this.ultimaX
    const dz = z - this.ultimaZ
    const dist = Math.sqrt(dx * dx + dz * dz)
    const rotRad = rotCuerpo * (Math.PI / 180)
    const adelanteX = -Math.sin(rotRad)
    const adelanteZ = -Math.cos(rotRad)
    const signo = (dx * adelanteX + dz * adelanteZ) >= 0 ? 1 : -1
    this.rotacionRuedaRad += signo * (dist / (this.RADIO_RUEDA * this.ESCALA_TANQUE))
    this.desplazamientoX = x
    this.desplazamientoY = y
    this.desplazamientoZ = z
    this.ultimaX = x
    this.ultimaZ = z
    this.rotacionCuerpoRad = rotCuerpo * (Math.PI / 180)
    this.rotacionTorretaRad = rotTorreta * (Math.PI / 180)
    this.inclinacionCanonRad = inclinacion * (Math.PI / 180)
  }

  public fijarIndicadorFuerza(nivel: 1 | 2 | 3): void { this.nivelFuerzaActual = nivel }
  public fijarDatosHUD(puntaje: number, camara: modoCamara): void {
    this.puntajeActual = puntaje
    this.camaraActual = camara
  }

  public alternarAspectoCaparazon(): void {
    this.modoAspectoCaparazon = ((this.modoAspectoCaparazon + 1) % 3) as 0 | 1 | 2
  }
  
  public fijarTrayectoria(activa: boolean): void {
     this.mostrarTrayectoria = activa
  }
  
  public alternarTrayectoria(): void {
     this.mostrarTrayectoria = !this.mostrarTrayectoria
  }

  public fijarTransformacionProyectil(posicion: [number, number, number], activo: boolean): void {
    this.posicionProyectil = posicion
    this.proyectilActivo = activo
  }
  public obtenerPosicionesObjetivos(): { id: number, posicion: [number, number, number], radio: number }[] {
    return [
      { id: 1, posicion: [-8, 1.0, -10], radio: 0.8 },
      { id: 2, posicion: [8, 4.5, -12], radio: 0.8 },
      { id: 3, posicion: [0, 7.5, -14], radio: 0.8 }
    ]
  }
  public actualizarObjetivos(objetivos: any[]): void {
    for (let i = 0; i < 3; i++) {
      this.objetivosVivos[i] = objetivos[i].vivo
      this.posicionesObjetivosActuales[i] = [...objetivos[i].posicion]
    }
  }

  public renderizar(matrizVista: Float32Array, matrizProyeccion: Float32Array): void {
    this.gl.clearColor(0.0, 0.0, 0.0, 1.0)
    this.gl.clear(this.gl.COLOR_BUFFER_BIT | this.gl.DEPTH_BUFFER_BIT)
    this.gl.enable(this.gl.DEPTH_TEST)
    this.gl.enable(this.gl.CULL_FACE)
    this.ff.setProjectionMatrix(matrizProyeccion)
    this.ff.setViewMatrix(matrizVista)

    // cielo de galaxia gris sin luz para mantener brillo estelar
    this.ff.disable('lighting')
    this.gl.disable(this.gl.CULL_FACE)
    this.gl.depthMask(false)
    this.fijarModelo(mat4.create())
    this.ff.enable('texture2D')
    this.gl.activeTexture(this.gl.TEXTURE0)
    this.gl.bindTexture(this.gl.TEXTURE_2D, this.texturas?.cielo || null)
    this.ff.setColor([1, 1, 1])
    this.gl.bindVertexArray(this.vaoCielo)
    this.ff.drawElements(this.gl.TRIANGLES, this.numIndicesCielo, this.gl.UNSIGNED_SHORT, 0)
    this.sinTextura()
    this.gl.depthMask(true)
    this.gl.enable(this.gl.CULL_FACE)

    // mar de lava inferior emisivo con pulso de brillo sincronizado
    this.fijarModelo(mat4.create())
    this.ff.enable('texture2D')
    this.gl.activeTexture(this.gl.TEXTURE0)
    this.gl.bindTexture(this.gl.TEXTURE_2D, this.texturas?.marLava || null)
    const brilloLava = 0.88 + 0.12 * Math.sin(performance.now() * 0.0025)
    this.ff.setColor([1.0, brilloLava, brilloLava * 0.85])
    this.gl.bindVertexArray(this.vaoMarLava)
    this.ff.drawElements(this.gl.TRIANGLES, this.numIndicesMarLava, this.gl.UNSIGNED_SHORT, 0)
    this.sinTextura()

    // activamos iluminacion para montanas, plataforma, tanque y objetivos
    this.ff.enable('lighting')
    this.ff.enable('colorMaterial')

    // montanas apoyadas sobre el mar de lava
    this.gl.disable(this.gl.CULL_FACE)
    this.ff.enable('texture2D')
    this.gl.activeTexture(this.gl.TEXTURE0)
    this.gl.bindTexture(this.gl.TEXTURE_2D, this.texturas?.montana || null)
    this.ff.setColor([1, 1, 1])
    this.gl.bindVertexArray(this.vaoMontanas)
    
    const yBaseMontana = this.NIVEL_MAR_LAVA
    const posMontanas: [number, number, number, number][] = [
      [-10, yBaseMontana, -21, 1.25],
      [  0, yBaseMontana, -23, 1.55],
      [ 10, yBaseMontana, -21, 1.25],
      [-21, yBaseMontana,  -8, 1.35],
      [ 21, yBaseMontana,  -8, 1.35],
    ]
    for (const [mx, my, mz, esc] of posMontanas) {
      const m = mat4.create()
      mat4.translate(m, m, [mx, my, mz])
      mat4.scale(m, m, [esc, esc, esc])
      this.fijarModelo(m)
      this.ff.drawElements(this.gl.TRIANGLES, this.numIndicesMontanas, this.gl.UNSIGNED_SHORT, 0)
    }
    this.sinTextura()
    this.gl.enable(this.gl.CULL_FACE)

    // rectangulo de piedra volcanica sobre la lava
    this.fijarModelo(mat4.create())
    this.ff.enable('texture2D')
    this.gl.activeTexture(this.gl.TEXTURE0)
    this.gl.bindTexture(this.gl.TEXTURE_2D, this.texturas?.suelo || null)
    this.ff.setColor([1, 1, 1]) 
    this.gl.bindVertexArray(this.vaoSuelo)
    this.ff.drawElements(this.gl.TRIANGLES, this.numIndicesSuelo, this.gl.UNSIGNED_SHORT, 0)
    
    this.gl.bindTexture(this.gl.TEXTURE_2D, this.texturas?.piedra || null)
    this.ff.setColor([0.5, 0.42, 0.38])
    this.gl.bindVertexArray(this.vaoBordesSuelo)
    this.ff.drawElements(this.gl.TRIANGLES, this.numIndicesBordesSuelo, this.gl.UNSIGNED_SHORT, 0)
    this.sinTextura()
    
    // esferas libres bolas de fuego emisivas
    this.ff.disable('lighting')
    this.ff.enable('texture2D')
    this.gl.activeTexture(this.gl.TEXTURE0)
    this.gl.bindTexture(this.gl.TEXTURE_2D, this.texturas?.llama || null)
    this.ff.setColor([1.0, 1.0, 1.0])
    this.gl.bindVertexArray(this.vaoEsferaLibre)
    for (const esfera of this.esferasLibres) {
      mat4.identity(this.modelEsferaLibre)
      mat4.translate(this.modelEsferaLibre, this.modelEsferaLibre, esfera.pos)
     // mat4.rotateX(this.modelEsferaLibre, this.modelEsferaLibre, esfera.pos[2] * 2.0)
      this.fijarModelo(this.modelEsferaLibre)
      this.ff.drawElements(this.gl.TRIANGLES, this.numIndicesEsferaLibre, this.gl.UNSIGNED_SHORT, 0)
    }
    this.sinTextura()
    this.ff.enable('lighting')

    this.actualizarMatricesTanque()

    // ruedas y rayitas blancas
    this.sinTextura()
    this.ff.setColor(this.colorRueda)
    const ruedas: [number, number][] = [[-0.9, -0.7], [0.9, -0.7], [-0.9, 0.7], [0.9, 0.7]]
    for (const [rx, rz] of ruedas) {
      mat4.copy(this.modelRueda, this.modelCuerpo)
      mat4.translate(this.modelRueda, this.modelRueda, [rx, 0, rz])
      mat4.rotateX(this.modelRueda, this.modelRueda, this.rotacionRuedaRad)
      this.fijarModelo(this.modelRueda)
      this.gl.bindVertexArray(this.vaoRueda)
      this.ff.drawElements(this.gl.TRIANGLES, this.numIndicesRueda, this.gl.UNSIGNED_SHORT, 0)
    }

    this.ff.setColor([1, 1, 1])
    this.gl.bindVertexArray(this.vaoRayitaRueda)
    for (const [rx, rz] of ruedas) {
      mat4.copy(this.modelRueda, this.modelCuerpo)
      mat4.translate(this.modelRueda, this.modelRueda, [rx, 0, rz])
      mat4.rotateX(this.modelRueda, this.modelRueda, this.rotacionRuedaRad)
      mat4.translate(this.modelRueda, this.modelRueda, [0, 0.30, 0])
      this.fijarModelo(this.modelRueda)
      this.ff.drawElements(this.gl.TRIANGLES, this.numIndicesRayitaRueda, this.gl.UNSIGNED_SHORT, 0)
    }

    // caparazon con 3 modos intercambiables via tecla v
    this.fijarModelo(this.modelCaparazon)
    if (this.modoAspectoCaparazon === 1 && this.texturas?.caparazonCamo) {
      this.ff.enable('texture2D')
      this.gl.activeTexture(this.gl.TEXTURE0)
      this.gl.bindTexture(this.gl.TEXTURE_2D, this.texturas.caparazonCamo)
      this.ff.setColor([1.0, 1.0, 1.0])
    } else if (this.modoAspectoCaparazon === 2 && this.texturas?.piedra) {
      this.ff.enable('texture2D')
      this.gl.activeTexture(this.gl.TEXTURE0)
      this.gl.bindTexture(this.gl.TEXTURE_2D, this.texturas.piedra)
      this.ff.setColor([0.95, 0.35, 0.18])
    } else {
      this.sinTextura()
      this.ff.setColor(this.colorCaparazon)
    }
    this.gl.bindVertexArray(this.vaoCaparazon)
    this.ff.drawElements(this.gl.TRIANGLES, this.numIndicesCaparazon, this.gl.UNSIGNED_SHORT, 0)
    this.sinTextura()

    this.fijarModelo(this.modelBorde)
    if (this.modoAspectoCaparazon === 2) {
      this.ff.setColor([0.22, 0.18, 0.18])
    } else {
      this.ff.setColor(this.colorBorde)
    }
    this.gl.bindVertexArray(this.vaoBorde)
    this.ff.drawElements(this.gl.TRIANGLES, this.numIndicesBorde, this.gl.UNSIGNED_SHORT, 0)

    this.fijarModelo(this.modelBoca)
    this.ff.setColor(this.colorBoca)
    this.gl.bindVertexArray(this.vaoBoca)
    this.ff.drawElements(this.gl.TRIANGLES, this.numIndicesBoca, this.gl.UNSIGNED_SHORT, 0)

    this.dibujarPua(0, 0, 1.2)
    this.dibujarPua(55, 0)
    this.dibujarPua(55, 90)
    this.dibujarPua(55, 180)
    this.dibujarPua(55, 270)
    this.dibujarPua(80, 45, 0.8)
    this.dibujarPua(80, 135, 0.8)
    this.dibujarPua(80, 225, 0.8)
    this.dibujarPua(80, 315, 0.8)

    this.sinTextura()
    this.fijarModelo(this.modelElevacion)
    this.ff.setColor(this.colorCanon)
    this.gl.bindVertexArray(this.vaoCanon)
    this.ff.drawElements(this.gl.TRIANGLES, this.numIndicesCanon, this.gl.UNSIGNED_SHORT, 0)

    this.sinTextura()
    const modelProyectil = mat4.create()
    if (this.proyectilActivo) {
      mat4.identity(modelProyectil)
      mat4.translate(modelProyectil, modelProyectil, this.posicionProyectil)
      this.fijarModelo(modelProyectil)
      this.ff.setColor([0.3, 0.7, 1.0])
      this.gl.bindVertexArray(this.vaoProyectil)
      this.ff.drawElements(this.gl.TRIANGLES, this.numIndicesProyectil, this.gl.UNSIGNED_SHORT, 0)
    } else {
      mat4.copy(modelProyectil, this.modelElevacion)
      mat4.translate(modelProyectil, modelProyectil, [0, 0, -2.25])
      this.fijarModelo(modelProyectil)
      this.ff.setColor([0.3, 0.7, 1.0])
      this.gl.bindVertexArray(this.vaoProyectil)
      this.ff.drawElements(this.gl.TRIANGLES, this.numIndicesProyectil, this.gl.UNSIGNED_SHORT, 0)
      
      if (this.mostrarTrayectoria) {
        const punta = this.obtenerPuntaCanon()
        const magnitudesFuerza: Record<1 | 2 | 3, number> = { 1: 15.0, 2: 25.0, 3: 35.0 }
        const velocidadMag = magnitudesFuerza[this.nivelFuerzaActual]
        let p: [number, number, number] = [...punta.posicion]
        let vel: [number, number, number] = [
          punta.adelante[0] * velocidadMag,
          punta.adelante[1] * velocidadMag,
          punta.adelante[2] * velocidadMag
        ]
        const dtSim = 0.05
        const GRAVEDAD = -9.81
        this.ff.setColor([0.3, 0.7, 1.0])
        this.gl.bindVertexArray(this.vaoProyectil)
        while (p[1] > 0) {
          p[0] += vel[0] * dtSim
          p[1] += vel[1] * dtSim
          p[2] += vel[2] * dtSim
          vel[1] += GRAVEDAD * dtSim
          mat4.identity(modelProyectil)
          mat4.translate(modelProyectil, modelProyectil, p)
          mat4.scale(modelProyectil, modelProyectil, [0.3, 0.3, 0.3])
          this.fijarModelo(modelProyectil)
          this.ff.drawElements(this.gl.TRIANGLES, this.numIndicesProyectil, this.gl.UNSIGNED_SHORT, 0)
        }
      }
    }

    // objetivos
    this.sinTextura()
    for (let i = 0; i < 3; i++) {
      if (this.objetivosVivos[i]) {
        const pos = this.posicionesObjetivosActuales[i]
        const modelObj = mat4.create()
        mat4.translate(modelObj, modelObj, pos)
        this.fijarModelo(modelObj)
        if (i < 2) this.ff.setColor([0.5, 0.1, 0.6])
        else this.ff.setColor([0.1, 0.8, 0.2])
        this.gl.bindVertexArray(this.vaoObjetivos[i])
        this.ff.drawElements(this.gl.TRIANGLES, this.numIndicesObjetivos[i], this.gl.UNSIGNED_SHORT, 0)
      }
    }

    // antorchas billboard
    this.dibujarAntorchas(matrizVista)

    // sistema de particulas con billboards esfericos, blending e interpolaciones
    this.renderParticulas.renderizar(
      this.particulas,
      matrizVista,
      this.vaoCuadro,
      this.numIndicesCuadro,
      this.texturas
    )
    
    this.dibujarMensajeCielo3D()
    
    this.dibujarInterfaz2D()
  }

  // calcula el ancho exacto en pixeles de una cadena segun los glifos cargados
  private medirTexto(texto: string, altoLetra: number): number {
    if (!this.texturas?.glifosFuente) return texto.length * altoLetra * 0.6
    let anchoTotal = 0
    const espacio = altoLetra * 0.45
    const tracking = altoLetra * 0.12

    for (let i = 0; i < texto.length; i++) {
      const ch = texto[i]
      if (ch === ' ') {
        anchoTotal += espacio
        continue
      }
      const glifo = this.texturas.glifosFuente[ch]
      const anchoLetra = glifo ? altoLetra * glifo.aspecto : espacio
      anchoTotal += anchoLetra + (i < texto.length - 1 ? tracking : 0)
    }
    return anchoTotal
  }

  // dibuja texto usando las cajas detectadas en boldpixels white
  private dibujarTexto(
    texto: string,
    xInicio: number,
    yInicio: number,
    altoLetra: number = 34,
    color: [number, number, number] = [1, 1, 1]
  ): void {
    if (!this.texturas?.fuente || !this.texturas?.glifosFuente || !this.vaoCaracter || !this.uvBufferCaracter) return

    this.gl.enable(this.gl.BLEND)
    this.gl.blendFunc(this.gl.SRC_ALPHA, this.gl.ONE_MINUS_SRC_ALPHA)
    this.ff.enable('texture2D')
    this.gl.activeTexture(this.gl.TEXTURE0)
    this.gl.bindTexture(this.gl.TEXTURE_2D, this.texturas.fuente)
    this.ff.setColor(color)
    this.gl.bindVertexArray(this.vaoCaracter)

    let cursorX = xInicio
    const espacio = altoLetra * 0.45
    const tracking = altoLetra * 0.12

    for (let i = 0; i < texto.length; i++) {
      const ch = texto[i]
      if (ch === ' ') {
        cursorX += espacio
        continue
      }

      const glifo = this.texturas.glifosFuente[ch]
      if (!glifo) {
        cursorX += espacio
        continue
      }

      const anchoLetra = altoLetra * glifo.aspecto

      const uvs = new Float32Array([
        glifo.u0, glifo.vBot,   glifo.u1, glifo.vBot,   glifo.u1, glifo.vTop,
        glifo.u0, glifo.vBot,   glifo.u1, glifo.vTop,   glifo.u0, glifo.vTop,
      ])

      this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.uvBufferCaracter)
      this.gl.bufferSubData(this.gl.ARRAY_BUFFER, 0, uvs)

      mat4.identity(this.modelUI)
      mat4.translate(this.modelUI, this.modelUI, [cursorX + anchoLetra * 0.5, yInicio + altoLetra * 0.5, 0])
      mat4.scale(this.modelUI, this.modelUI, [anchoLetra, altoLetra, 1])
      this.fijarModelo(this.modelUI)
      this.ff.drawElements(this.gl.TRIANGLES, 6, this.gl.UNSIGNED_SHORT, 0)

      cursorX += anchoLetra + tracking
    }

    this.sinTextura()
  }

  // interfaz 2d hud superior e inferior
  private dibujarInterfaz2D(): void {
    const w = this.gl.canvas.width
    const h = this.gl.canvas.height

    this.ff.disable('lighting')
    this.gl.disable(this.gl.DEPTH_TEST)
    this.gl.disable(this.gl.CULL_FACE)

    const proj2D = mat4.create()
    mat4.ortho(proj2D, 0, w, 0, h, -1, 1)
    this.ff.setProjectionMatrix(proj2D)
    this.ff.setViewMatrix(mat4.create())

    // barra superior de fuerza
    const margenX = 28
    const margenSup = 24
    const altoEtiqueta = 22
    const yTextoFuerza = h - margenSup - altoEtiqueta

    this.dibujarTexto('FUERZA', margenX, yTextoFuerza, altoEtiqueta, [1.0, 0.9, 0.55])

    const anchoCaja = 44
    const altoCaja = 20
    const sepCajas = 8
    const inicioCajasX = margenX + 128
    const centroCajasY = yTextoFuerza + altoEtiqueta * 0.5

    this.sinTextura()
    this.gl.bindVertexArray(this.vaoCuadro)

    for (let i = 1; i <= 3; i++) {
      const activo = i <= this.nivelFuerzaActual
      const posX = inicioCajasX + (i - 1) * (anchoCaja + sepCajas) + anchoCaja * 0.5

      mat4.identity(this.modelUI)
      mat4.translate(this.modelUI, this.modelUI, [posX, centroCajasY, 0])
      mat4.scale(this.modelUI, this.modelUI, [anchoCaja + 4, altoCaja + 4, 1])
      this.fijarModelo(this.modelUI)
      this.ff.setColor([0.08, 0.08, 0.08])
      this.ff.drawElements(this.gl.TRIANGLES, this.numIndicesCuadro, this.gl.UNSIGNED_SHORT, 0)

      mat4.identity(this.modelUI)
      mat4.translate(this.modelUI, this.modelUI, [posX, centroCajasY, 0])
      mat4.scale(this.modelUI, this.modelUI, [anchoCaja, altoCaja, 1])
      this.fijarModelo(this.modelUI)

      if (activo) {
        if (this.nivelFuerzaActual === 1) this.ff.setColor([0.2, 0.9, 0.3])
        else if (this.nivelFuerzaActual === 2) this.ff.setColor([1.0, 0.85, 0.1])
        else this.ff.setColor([1.0, 0.25, 0.2])
      } else {
        this.ff.setColor([0.22, 0.22, 0.22])
      }

      this.ff.drawElements(this.gl.TRIANGLES, this.numIndicesCuadro, this.gl.UNSIGNED_SHORT, 0)
    }

    // puntaje superior derecho alineado con ancho exacto
    const textoPuntaje = `PUNTOS: ${this.puntajeActual}`
    const altoPuntaje = 24
    const anchoPuntaje = this.medirTexto(textoPuntaje, altoPuntaje)
    this.dibujarTexto(textoPuntaje, w - margenX - anchoPuntaje, h - margenSup - altoPuntaje, altoPuntaje, [1, 1, 1])

    // indicador de camara abajo a la izquierda
    const nombreCamara =
      this.camaraActual === 'tercera' ? '3RA PERSONA' :
      this.camaraActual === 'cenital' ? 'CENITAL' : '1RA PERSONA'
    this.dibujarTexto(`CAMARA: ${nombreCamara}`, margenX, 24, 18, [0.75, 0.9, 1.0])

    // leyenda de controles abajo a la derecha alineada con ancho exacto
    const textoControles = 'WASD MOVER  FLECHAS CANON  123/F FUERZA  C CAM  V SKIN  T TRAY  R REINICIO  SPACE DISPARO'
    const altoControles = 13
    const anchoControles = this.medirTexto(textoControles, altoControles)
    this.dibujarTexto(textoControles, w - margenX - anchoControles, 24, altoControles, [0.85, 0.85, 0.85])

    // mira central en primera persona
    if (this.camaraActual === 'primera' && this.texturas?.mira) {
      this.gl.enable(this.gl.BLEND)
      this.gl.blendFunc(this.gl.SRC_ALPHA, this.gl.ONE_MINUS_SRC_ALPHA)
      this.ff.enable('texture2D')
      this.gl.activeTexture(this.gl.TEXTURE0)
      this.gl.bindTexture(this.gl.TEXTURE_2D, this.texturas.mira)
      this.ff.setColor([1, 1, 1])

      mat4.identity(this.modelUI)
      mat4.translate(this.modelUI, this.modelUI, [w * 0.5, h * 0.5, 0])
      mat4.scale(this.modelUI, this.modelUI, [30, 30, 1])
      this.fijarModelo(this.modelUI)

      this.gl.bindVertexArray(this.vaoCuadro)
      this.ff.drawElements(this.gl.TRIANGLES, this.numIndicesCuadro, this.gl.UNSIGNED_SHORT, 0)
      this.sinTextura()
    }

    this.gl.disable(this.gl.BLEND)
    this.gl.enable(this.gl.DEPTH_TEST)
    this.gl.enable(this.gl.CULL_FACE)
  }
}
  
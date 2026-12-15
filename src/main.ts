import { EstadoJuego, PuntaCanon, Particula } from './tipos'
import { configurarCamara, MatricesCamara, modoCamara } from './camara'
import { ManejadorEntrada } from './entrada'
import { MotorFisico, CajaAABB } from './fisica'
import { createFixedFunction } from './vendor/ff/ff'
import { EscenaGrafica } from './escena'
import { 
  SistemaParticulas, 
  PRESET_CENIZA_LAVA, 
  PRESET_BRASAS_DISPARO,
  PRESET_HUMO_DISPARO, 
  PRESET_ESCOMBROS,
  PRESET_HUMO_IMPACTO,
  PRESET_MAGIA,
  PRESET_MAGIA_EXPLOSION,
  PRESET_ESTELA_ESFERA,
  PRESET_FUEGO_ARTIFICIAL_BASE,
  PRESET_HUMO_RUEDAS,
  } from './particulas'

// contrato de la escena
export interface EscenaJuego {
  obtenerPuntaCanon: () => PuntaCanon
  fijarTransformacionTanque: (x: number, y: number, z: number, rotacionCuerpo: number, rotacionTorreta: number, inclinacion: number) => void
  fijarIndicadorFuerza: (nivel: 1 | 2 | 3) => void
  fijarDatosHUD: (puntaje: number, camara: modoCamara) => void
  alternarAspectoCaparazon: () => void
  fijarTransformacionProyectil: (posicion: [number, number, number], activo: boolean) => void
  obtenerPosicionesObjetivos: () => { id: number, posicion: [number, number, number], radio: number }[]
  actualizarObjetivos: (objetivos: any[]) => void
  actualizarEsferaLibre: (dt: number) => void
  obtenerCajasEsferasLibres: () => CajaAABB[]
  renderizar: (matrizVista: Float32Array, matrizProyeccion: Float32Array) => void
  cargarTexturas: () => Promise<void>
  alternarTrayectoria: () => void
  fijarTrayectoria: (activa: boolean) => void
  fijarParticulas: (particulas: Particula[]) => void
  obtenerEsferasLibres: () => { pos: [number, number, number], dirZ: number }[]
  alternarMensajeCielo: () => void
  obtenerPosicionesRuedas: () => [number, number, number][]
}

// orquestador principal del juego
export class OrquestadorJuego {
  public estado: EstadoJuego
  private matrices: MatricesCamara
  private entrada: ManejadorEntrada
  private fisica: MotorFisico
  private escena: EscenaJuego
  private ultimoTiempo: number | null = null
  private readonly DT_MAXIMO = 0.1
  private reiniciandoPendiente = false
  private modoCamaraActual: modoCamara = 'tercera'
  private canvas: HTMLCanvasElement
  private sistemaParticulas = new SistemaParticulas(3000)
  private tiempoAcumulado = 0
  private mensajeCieloActivo = false
  private temporizadorFuegos = 0
  private ff: any
  private luzFuego = {
    activa: false,
    posicion: [0, 22, -4] as [number, number, number],
    color: [1, 1, 1] as [number, number, number],
    intensidad: 0,
  }
  private posTanqueAnterior = { x: 0, z: 0, rot: 0 }
  private temporizadorHumoRuedas = 0

  constructor(canvas: HTMLCanvasElement, escena: EscenaJuego, ff: any) {
    this.canvas = canvas
    this.escena = escena
    this.ff = ff
    this.entrada = new ManejadorEntrada()
    this.fisica = new MotorFisico()

    // estado inicial con nuevas variables de movimiento
    this.estado = {
      desplazamientoX: 0, desplazamientoY: 0, desplazamientoZ: 0, velocidadCaidaY: 0, rotacionCuerpo: 0, rotacionTorreta: 0,
      inclinacionCanon: 30, nivelFuerza: 1, puntaje: 0,
      proyectil: { activo: false, posicion: [0, 0, 0], velocidad: [0, 0, 0], radio: 0.25 },
      objetivos: this.escena.obtenerPosicionesObjetivos().map((t) => ({ ...t, vivo: true })),
    }
    this.entrada.vincularEstado(this.estado)

    this.matrices = configurarCamara(
      this.modoCamaraActual,
      this.canvas.width / this.canvas.height,
      [0, 0.35, 0],
      0,
      undefined,
      0.016
    )
  }

  // recalcular matrices de camara en cada frame con transicion suave
  private actualizarCamara(dt: number): void {
    const rotCuerpoRad = this.estado.rotacionCuerpo * (Math.PI / 180)
    const posTanque: [number, number, number] = [this.estado.desplazamientoX, 0.35 + this.estado.desplazamientoY, this.estado.desplazamientoZ]
    if (this.modoCamaraActual === 'primera') {
      const punta = this.escena.obtenerPuntaCanon()
      this.matrices = configurarCamara('primera', this.canvas.width / this.canvas.height, posTanque, rotCuerpoRad, punta, dt)
    } else {
      this.matrices = configurarCamara(this.modoCamaraActual, this.canvas.width / this.canvas.height, posTanque, rotCuerpoRad, undefined, dt)
    }
  }

  public iniciar(): void { requestAnimationFrame(this.bucle.bind(this)) }

  public reiniciar(): void {
    this.reiniciandoPendiente = false
    this.estado.desplazamientoX = 0
    this.estado.desplazamientoY = 0
    this.estado.desplazamientoZ = 0
    this.estado.velocidadCaidaY = 0
    this.estado.rotacionCuerpo = 0
    this.estado.rotacionTorreta = 0
    this.estado.inclinacionCanon = 30; this.estado.nivelFuerza = 1; this.estado.puntaje = 0
    this.estado.proyectil = { activo: false, posicion: [0, 0, 0], velocidad: [0, 0, 0], radio: 0.25 }
    this.estado.objetivos = this.escena.obtenerPosicionesObjetivos().map((t) => ({ ...t, vivo: true }))
    this.escena.actualizarObjetivos(this.estado.objetivos)
    this.escena.fijarTransformacionTanque(this.estado.desplazamientoX, this.estado.desplazamientoY, this.estado.desplazamientoZ, this.estado.rotacionCuerpo, this.estado.rotacionTorreta, this.estado.inclinacionCanon)
    this.escena.fijarIndicadorFuerza(this.estado.nivelFuerza)
    this.escena.fijarDatosHUD(this.estado.puntaje, this.modoCamaraActual)
    this.escena.fijarTransformacionProyectil(this.estado.proyectil.posicion, this.estado.proyectil.activo)
    this.escena.fijarTrayectoria(true)
    
    if (this.mensajeCieloActivo) {
      this.escena.alternarMensajeCielo()
      this.mensajeCieloActivo = false
    }
    this.luzFuego.activa = false
    this.ff.disableLight(2)
  }

  // bucle principal del juego
  private bucle(ahora: number): void {
    if (this.ultimoTiempo === null) this.ultimoTiempo = ahora
    const dt = Math.min((ahora - this.ultimoTiempo) / 1000.0, this.DT_MAXIMO)
    this.ultimoTiempo = ahora

    // fase uno procesar entradas
    this.entrada.procesarEntrada(dt)

    // cambiar camara con tecla c
    if (this.entrada.cambioCamaraSolicitado) {
      if (this.modoCamaraActual === 'tercera') this.modoCamaraActual = 'cenital'
      else if (this.modoCamaraActual === 'cenital') this.modoCamaraActual = 'primera'
      else this.modoCamaraActual = 'tercera'
      this.entrada.cambioCamaraSolicitado = false
    }

    if (this.entrada.alternarTrayectoriaSolicitado) {
      this.escena.alternarTrayectoria()
      this.entrada.alternarTrayectoriaSolicitado = false
    }

    // cambiar textura/color del caparazon con tecla v
    if (this.entrada.cambioColorSolicitado) {
      this.escena.alternarAspectoCaparazon()
      this.entrada.cambioColorSolicitado = false
    }

    if (this.entrada.reinicioSolicitado) { this.reiniciar(); this.entrada.reinicioSolicitado = false }
    if (this.entrada.disparoSolicitado) {
      const punta = this.escena.obtenerPuntaCanon()
      this.fisica.lanzar(this.estado, punta.posicion, punta.adelante)
      // emitir brasas y humo desde la punta del canon
      this.sistemaParticulas.emitir(PRESET_BRASAS_DISPARO, punta.posicion, punta.adelante)
      this.sistemaParticulas.emitir(PRESET_HUMO_DISPARO, punta.posicion, punta.adelante)
      this.entrada.disparoSolicitado = false
    }
    
   // Cuando se presiona +:
if (this.entrada.alternarMensajeCieloSolicitado) {
  this.escena.alternarMensajeCielo()
  this.mensajeCieloActivo = !this.mensajeCieloActivo
  this.temporizadorFuegos = 0 // Dispara el primero al instante
  this.entrada.alternarMensajeCieloSolicitado = false
}

// Mientras el mensaje esté activo, detonar fuegos artificiales periódicamente:
if (this.mensajeCieloActivo) {
  this.temporizadorFuegos -= dt
  if (this.temporizadorFuegos <= 0) {
    this.temporizadorFuegos = 1.1 // Un fuego artificial cada 1.1 segundos

    const estilos = [
      { id: 'fuegoRojo',    rgb: [1.0, 0.25, 0.25] as [number, number, number] },
      { id: 'fuegoCyan',    rgb: [0.2, 0.90, 1.0]  as [number, number, number] },
      { id: 'fuegoOro',     rgb: [1.0, 0.85, 0.25] as [number, number, number] },
      { id: 'fuegoMagenta', rgb: [1.0, 0.30, 0.90] as [number, number, number] },
    ]
    const elegido = estilos[Math.floor(Math.random() * estilos.length)]

    // Posición aleatoria en el cielo alrededor del mensaje
    const posExplosion: [number, number, number] = [
      (Math.random() - 0.5) * 22,
      20 + Math.random() * 7,
      -4 + (Math.random() - 0.5) * 16,
    ]

    this.sistemaParticulas.emitir(
      { ...PRESET_FUEGO_ARTIFICIAL_BASE, id: elegido.id },
      posExplosion,
      [0, 1, 0]
    )

    // Encender la luz puntual 2 en el lugar del estallido
    this.luzFuego.activa = true
    this.luzFuego.posicion = posExplosion
    this.luzFuego.color = elegido.rgb
    this.luzFuego.intensidad = 1.6
  }
}

// Actualizar la luz puntual 2 (destello que ilumina el suelo y el tanque y se desvanece)
if (this.luzFuego.activa) {
  this.luzFuego.intensidad = Math.max(0, this.luzFuego.intensidad - dt * 1.4)
  if (this.luzFuego.intensidad > 0.01) {
    const [r, g, b] = this.luzFuego.color
    const k = this.luzFuego.intensidad
    this.ff.enableLight(2)
    this.ff.setLight(2, {
      // w = 1.0 indica luz puntual posicionada en el espacio 3D
      position: [this.luzFuego.posicion[0], this.luzFuego.posicion[1], this.luzFuego.posicion[2], 1.0],
      ambient: [0, 0, 0, 1],
      diffuse: [r * k, g * k, b * k, 1.0],
      specular: [r * k, g * k, b * k, 1.0],
    })
  } else {
    this.luzFuego.activa = false
    this.ff.disableLight(2)
  }
}

    // fase dos actualizar fisica
    this.escena.actualizarEsferaLibre(dt)
    

    // Emitir estela de fuego redonda detrás de cada esfera libre
    for (const esfera of this.escena.obtenerEsferasLibres()) {
      // Emitimos directamente desde el centro de la esfera para que la envuelva
      const direccionCola: [number, number, number] = [0, 0.15, -esfera.dirZ]
      this.sistemaParticulas.emitir(PRESET_ESTELA_ESFERA, esfera.pos, direccionCola)
    }
    
    const cajasEsferas = this.escena.obtenerCajasEsferasLibres()
    
    // 1. Guardamos qué objetivos estaban vivos antes de mover el proyectil
    const vivosAntes = this.estado.objetivos.map((obj) => obj.vivo)
    
    this.tiempoAcumulado += dt
    const posicionesBase = this.escena.obtenerPosicionesObjetivos()

    for (let i = 0; i < this.estado.objetivos.length; i++) {
      const obj = this.estado.objetivos[i]
      if (!obj.vivo) continue

        const yBase = posicionesBase[i].posicion[1]
        const amplitud = 0.35   // Distancia que sube y baja desde su centro
        const frecuencia = 2.5  // Velocidad del movimiento vertical
        const desfase = i * 1.5 // Desfase para que no suban y bajen al mismo tiempo

        obj.posicion[1] = yBase + Math.sin(this.tiempoAcumulado * frecuencia + desfase) * amplitud
     }
    
     this.fisica.actualizar(this.estado, dt, cajasEsferas)
     
     // Comprobar si el tanque avanzó, retrocedió o giró sobre el suelo
    const dxTanque = this.estado.desplazamientoX - this.posTanqueAnterior.x
    const dzTanque = this.estado.desplazamientoZ - this.posTanqueAnterior.z
    const dRotTanque = Math.abs(this.estado.rotacionCuerpo - this.posTanqueAnterior.rot)
    const seMovio = (dxTanque * dxTanque + dzTanque * dzTanque) > 0.00001 || dRotTanque > 0.01

    this.posTanqueAnterior.x = this.estado.desplazamientoX
    this.posTanqueAnterior.z = this.estado.desplazamientoZ
    this.posTanqueAnterior.rot = this.estado.rotacionCuerpo

    // Emitir humo detrás de cada rueda mientras esté rodando en el suelo (desplazamientoY >= -0.05)
    if (seMovio && this.estado.desplazamientoY >= -0.05) {
      this.temporizadorHumoRuedas -= dt
      if (this.temporizadorHumoRuedas <= 0) {
        this.temporizadorHumoRuedas = 0.025 // Intervalo para una estela continua sin saturar el pool

        const rotRad = this.estado.rotacionCuerpo * (Math.PI / 180)
        // Vector opuesto al frente del tanque para que el humo salga ligeramente hacia atrás
        const atrasX = Math.sin(rotRad)
        const atrasZ = Math.cos(rotRad)

        for (const posRueda of this.escena.obtenerPosicionesRuedas()) {
          this.sistemaParticulas.emitir(PRESET_HUMO_RUEDAS, posRueda, [atrasX, 0.35, atrasZ])
        }
      }
    }
    
    // 2. Si alguno pasó de vivo -> destruido en este frame, emitimos escombros y humo en su posición
    for (let i = 0; i < this.estado.objetivos.length; i++) {
      const obj = this.estado.objetivos[i]
      if (vivosAntes[i] && !obj.vivo) {
        const estiloEscombro = i < 2 ? 'escombrosMorado' : 'escombrosVerde'
        this.sistemaParticulas.emitir({ ...PRESET_ESCOMBROS, id: estiloEscombro }, obj.posicion, [0, 1, 0])
        this.sistemaParticulas.emitir(PRESET_HUMO_IMPACTO, obj.posicion, [0, 1, 0])
        this.sistemaParticulas.emitir(PRESET_MAGIA_EXPLOSION, obj.posicion, [0, 1, 0])
      }
    }
   

    // emitir cenizas continuamente desde el nivel del mar de lava
    this.sistemaParticulas.emitir(PRESET_CENIZA_LAVA, [0, -1.1, 0], [0, 1, 0])
    
    // emitir efecto de magia alrededor de cada objetivo vivo
    for (const obj of this.estado.objetivos) {
      if (obj.vivo) {
        this.sistemaParticulas.emitir(PRESET_MAGIA, obj.posicion, [0, 1, 0])
      }
    }
    
    this.sistemaParticulas.actualizar(dt)

    if (this.estado.desplazamientoY <= -5) {
      this.reiniciar()
    }

    const todosDestruidos = this.estado.objetivos.every((obj) => !obj.vivo)
    if (todosDestruidos && !this.reiniciandoPendiente) {
      this.reiniciandoPendiente = true
      setTimeout(() => { this.reiniciar() }, 3000)
    }

    // sincronizar estado con la escena
    this.escena.actualizarObjetivos(this.estado.objetivos)
    this.escena.fijarTransformacionTanque(this.estado.desplazamientoX, this.estado.desplazamientoY, this.estado.desplazamientoZ, this.estado.rotacionCuerpo, this.estado.rotacionTorreta, this.estado.inclinacionCanon)
    this.escena.fijarIndicadorFuerza(this.estado.nivelFuerza)
    this.escena.fijarDatosHUD(this.estado.puntaje, this.modoCamaraActual)
    this.escena.fijarTransformacionProyectil(this.estado.proyectil.posicion, this.estado.proyectil.activo)
    this.actualizarCamara(dt)

    this.escena.fijarParticulas(this.sistemaParticulas.pool)
    // fase tres renderizar
    this.escena.renderizar(this.matrices.vista as Float32Array, this.matrices.proyeccion as Float32Array)
    requestAnimationFrame(this.bucle.bind(this))
  }
}

// inicializacion al cargar el dom
window.addEventListener('DOMContentLoaded', async () => {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight
  const gl = canvas.getContext('webgl2')
  if (!gl) { alert('tu navegador no soporta webgl2'); return }
  const ff = createFixedFunction(gl)

  // configuracion inicial de iluminacion y material
  ff.enable('lighting')
  ff.enable('colorMaterial')
  ff.setGlobalAmbient([0.32, 0.26, 0.24, 1.0])

  // luz principal direccional desde arriba y al frente
  ff.enableLight(0)
  ff.setLight(0, {
    position: [0.45, 0.85, 0.55, 0.0],
    ambient: [0.25, 0.22, 0.22, 1.0],
    diffuse: [1.0, 0.94, 0.88, 1.0],
    specular: [0.9, 0.85, 0.8, 1.0]
  })

  // luz secundaria calida desde abajo simulando el resplandor de la lava
  ff.enableLight(1)
  ff.setLight(1, {
    position: [0.0, -1.0, 0.0, 0.0],
    ambient: [0.05, 0.01, 0.0, 1.0],
    diffuse: [0.45, 0.16, 0.04, 1.0],
    specular: [0.2, 0.08, 0.02, 1.0]
  })

  ff.setMaterial({
    ambient: [0.25, 0.25, 0.25, 1.0],
    diffuse: [0.85, 0.85, 0.85, 1.0],
    specular: [0.35, 0.35, 0.35, 1.0],
    shininess: 24
  })

  const escena = new EscenaGrafica(gl, ff)
  await escena.cargarTexturas()
  const juego = new OrquestadorJuego(canvas, escena, ff)
  ;(window as any).juego = juego
  juego.iniciar()
})

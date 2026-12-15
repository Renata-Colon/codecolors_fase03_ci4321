// main

import { EstadoJuego, PuntaCanon, Particula } from './tipos'
import { configurarCamara, MatricesCamara, modoCamara, activarShakeCamara } from './camara'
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
  PRESET_ESTELA_PROYECTIL,
  PRESET_BURBUJAS_LAVA,
  PRESET_VAPOR_LAVA,
  } from './particulas'

// interfaz de la escena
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
  activarRetrocesoCanon?: () => void
}

// clase principal del juego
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
  // controla cada cuanto sale humo detras de la bala
  private temporizadorEstelaProyectil = 0
  // controla cada cuanto salen burbujas cuando el tanque cae a la lava
  private temporizadorHervidoLava = 0

  constructor(canvas: HTMLCanvasElement, escena: EscenaJuego, ff: any) {
    this.canvas = canvas
    this.escena = escena
    this.ff = ff
    this.entrada = new ManejadorEntrada()
    this.fisica = new MotorFisico()

    // estado inicial del tanque y del nivel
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

  // actualiza la camara en cada frame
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
    this.ff.disableLight(3)
  }

  // bucle principal del juego
  private bucle(ahora: number): void {
    if (this.ultimoTiempo === null) this.ultimoTiempo = ahora
    const dt = Math.min((ahora - this.ultimoTiempo) / 1000.0, this.DT_MAXIMO)
    this.ultimoTiempo = ahora

    // leer teclas del jugador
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

    // cambiar aspecto del caparazon con tecla v
    if (this.entrada.cambioColorSolicitado) {
      this.escena.alternarAspectoCaparazon()
      this.entrada.cambioColorSolicitado = false
    }

    if (this.entrada.reinicioSolicitado) { this.reiniciar(); this.entrada.reinicioSolicitado = false }
    if (this.entrada.disparoSolicitado) {
      const punta = this.escena.obtenerPuntaCanon()
      this.fisica.lanzar(this.estado, punta.posicion, punta.adelante)
      // temblor de camara y retroceso del canon al disparar
      activarShakeCamara(0.18, 0.22)
      this.escena.activarRetrocesoCanon?.()
      // chispas y humo en la punta del canon
      this.sistemaParticulas.emitir(PRESET_BRASAS_DISPARO, punta.posicion, punta.adelante)
      this.sistemaParticulas.emitir(PRESET_HUMO_DISPARO, punta.posicion, punta.adelante)
      this.entrada.disparoSolicitado = false
    }
    
    // activa o desactiva el mensaje del cielo con +
    if (this.entrada.alternarMensajeCieloSolicitado) {
      this.escena.alternarMensajeCielo()
      this.mensajeCieloActivo = !this.mensajeCieloActivo
      this.temporizadorFuegos = 0
      this.entrada.alternarMensajeCieloSolicitado = false
    }

    // lanza fuegos artificiales mientras el mensaje este activo
    if (this.mensajeCieloActivo) {
      this.temporizadorFuegos -= dt
      if (this.temporizadorFuegos <= 0) {
        this.temporizadorFuegos = 1.1

        const estilos = [
          { id: 'fuegoRojo',    rgb: [1.0, 0.25, 0.25] as [number, number, number] },
          { id: 'fuegoCyan',    rgb: [0.2, 0.90, 1.0]  as [number, number, number] },
          { id: 'fuegoOro',     rgb: [1.0, 0.85, 0.25] as [number, number, number] },
          { id: 'fuegoMagenta', rgb: [1.0, 0.30, 0.90] as [number, number, number] },
        ]
        const elegido = estilos[Math.floor(Math.random() * estilos.length)]

        // posicion aleatoria en el cielo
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

        // enciende la luz en el lugar de la explosion
        this.luzFuego.activa = true
        this.luzFuego.posicion = posExplosion
        this.luzFuego.color = elegido.rgb
        this.luzFuego.intensidad = 1.6
      }
    }

    // apaga poco a poco la luz de los fuegos artificiales
    if (this.luzFuego.activa) {
      this.luzFuego.intensidad = Math.max(0, this.luzFuego.intensidad - dt * 1.4)
      if (this.luzFuego.intensidad > 0.01) {
        const [r, g, b] = this.luzFuego.color
        const k = this.luzFuego.intensidad
        this.ff.enableLight(2)
        this.ff.setLight(2, {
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

    // mover esferas libres y actualizar fisica
    this.escena.actualizarEsferaLibre(dt)

    // estela de fuego detras de cada esfera libre
    for (const esfera of this.escena.obtenerEsferasLibres()) {
      const direccionCola: [number, number, number] = [0, 0.15, -esfera.dirZ]
      this.sistemaParticulas.emitir(PRESET_ESTELA_ESFERA, esfera.pos, direccionCola)
    }
    
    const cajasEsferas = this.escena.obtenerCajasEsferasLibres()
    
    // guarda cuales objetivos estaban vivos antes de mover la bala
    const vivosAntes = this.estado.objetivos.map((obj) => obj.vivo)
    
    this.tiempoAcumulado += dt

    // hace que la luz de la lava suba y baje de intensidad
    const pulsoLava = 0.8 + 0.35 * Math.sin(this.tiempoAcumulado * 2.2)
    this.ff.setLight(1, {
      position: [0.0, -1.0, 0.0, 0.0],
      ambient: [0.05 * pulsoLava, 0.01 * pulsoLava, 0.0, 1.0],
      diffuse: [0.48 * pulsoLava, 0.17 * pulsoLava, 0.04 * pulsoLava, 1.0],
      specular: [0.22 * pulsoLava, 0.08 * pulsoLava, 0.02 * pulsoLava, 1.0],
    })

    const posicionesBase = this.escena.obtenerPosicionesObjetivos()

    for (let i = 0; i < this.estado.objetivos.length; i++) {
      const obj = this.estado.objetivos[i]
      if (!obj.vivo) continue

      const yBase = posicionesBase[i].posicion[1]
      const amplitud = 0.35
      const frecuencia = 2.5
      const desfase = i * 1.5

      obj.posicion[1] = yBase + Math.sin(this.tiempoAcumulado * frecuencia + desfase) * amplitud
    }
    
    this.fisica.actualizar(this.estado, dt, cajasEsferas)

    // luz azul y estela detras de la bala mientras vuela
    if (this.estado.proyectil.activo) {
      const posBala = this.estado.proyectil.posicion
      this.ff.enableLight(3)
      this.ff.setLight(3, {
        position: [posBala[0], posBala[1], posBala[2], 1.0],
        ambient: [0.0, 0.05, 0.12, 1.0],
        diffuse: [0.35, 0.8, 1.4, 1.0],
        specular: [0.5, 0.9, 1.5, 1.0],
      })

      this.temporizadorEstelaProyectil -= dt
      if (this.temporizadorEstelaProyectil <= 0) {
        this.temporizadorEstelaProyectil = 0.018
        const vel = this.estado.proyectil.velocidad
        this.sistemaParticulas.emitir(
          PRESET_ESTELA_PROYECTIL,
          this.estado.proyectil.posicion,
          [-vel[0] * 0.1, -vel[1] * 0.1, -vel[2] * 0.1]
        )
      }
    } else {
      this.ff.disableLight(3)
    }
     
    // revisa si el tanque se movio o giro en el suelo
    const dxTanque = this.estado.desplazamientoX - this.posTanqueAnterior.x
    const dzTanque = this.estado.desplazamientoZ - this.posTanqueAnterior.z
    const dRotTanque = Math.abs(this.estado.rotacionCuerpo - this.posTanqueAnterior.rot)
    const seMovio = (dxTanque * dxTanque + dzTanque * dzTanque) > 0.00001 || dRotTanque > 0.01

    this.posTanqueAnterior.x = this.estado.desplazamientoX
    this.posTanqueAnterior.z = this.estado.desplazamientoZ
    this.posTanqueAnterior.rot = this.estado.rotacionCuerpo

    // saca humo en las ruedas cuando el tanque avanza sobre la plataforma
    if (seMovio && this.estado.desplazamientoY >= -0.05) {
      this.temporizadorHumoRuedas -= dt
      if (this.temporizadorHumoRuedas <= 0) {
        this.temporizadorHumoRuedas = 0.025

        const rotRad = this.estado.rotacionCuerpo * (Math.PI / 180)
        // direccion contraria al frente del tanque
        const atrasX = Math.sin(rotRad)
        const atrasZ = Math.cos(rotRad)

        for (const posRueda of this.escena.obtenerPosicionesRuedas()) {
          this.sistemaParticulas.emitir(PRESET_HUMO_RUEDAS, posRueda, [atrasX, 0.35, atrasZ])
        }
      }
    }
    
    // si un objetivo se destruye en este frame suelta escombros y humo
    for (let i = 0; i < this.estado.objetivos.length; i++) {
      const obj = this.estado.objetivos[i]
      if (vivosAntes[i] && !obj.vivo) {
        // temblor fuerte al destruir una esfera
        activarShakeCamara(0.35, 0.32)
        const estiloEscombro = i < 2 ? 'escombrosMorado' : 'escombrosVerde'
        this.sistemaParticulas.emitir({ ...PRESET_ESCOMBROS, id: estiloEscombro }, obj.posicion, [0, 1, 0])
        this.sistemaParticulas.emitir(PRESET_HUMO_IMPACTO, obj.posicion, [0, 1, 0])
        this.sistemaParticulas.emitir(PRESET_MAGIA_EXPLOSION, obj.posicion, [0, 1, 0])
      }
    }

    // cenizas que suben desde la lava
    this.sistemaParticulas.emitir(PRESET_CENIZA_LAVA, [0, -1.1, 0], [0, 1, 0])
    
    // particulas de magia alrededor de los objetivos vivos
    for (const obj of this.estado.objetivos) {
      if (obj.vivo) {
        this.sistemaParticulas.emitir(PRESET_MAGIA, obj.posicion, [0, 1, 0])
      }
    }
    
    this.sistemaParticulas.actualizar(dt)

    // burbujas y vapor cuando el tanque cae en la lava
    if (this.estado.desplazamientoY <= -1.0 && this.estado.desplazamientoY > -5) {
      this.temporizadorHervidoLava -= dt
      if (this.temporizadorHervidoLava <= 0) {
        this.temporizadorHervidoLava = 0.04
        const posHervido: [number, number, number] = [
          this.estado.desplazamientoX,
          -1.15,
          this.estado.desplazamientoZ,
        ]
        this.sistemaParticulas.emitir(PRESET_BURBUJAS_LAVA, posHervido, [0, 1, 0])
        this.sistemaParticulas.emitir(PRESET_VAPOR_LAVA, posHervido, [0, 1, 0])
      }
    }

    if (this.estado.desplazamientoY <= -5) {
      this.reiniciar()
    }

    const todosDestruidos = this.estado.objetivos.every((obj) => !obj.vivo)
    if (todosDestruidos && !this.reiniciandoPendiente) {
      this.reiniciandoPendiente = true
      setTimeout(() => { this.reiniciar() }, 3000)
    }

    // actualiza los objetos de la escena y dibuja todo
    this.escena.actualizarObjetivos(this.estado.objetivos)
    this.escena.fijarTransformacionTanque(this.estado.desplazamientoX, this.estado.desplazamientoY, this.estado.desplazamientoZ, this.estado.rotacionCuerpo, this.estado.rotacionTorreta, this.estado.inclinacionCanon)
    this.escena.fijarIndicadorFuerza(this.estado.nivelFuerza)
    this.escena.fijarDatosHUD(this.estado.puntaje, this.modoCamaraActual)
    this.escena.fijarTransformacionProyectil(this.estado.proyectil.posicion, this.estado.proyectil.activo)
    this.actualizarCamara(dt)

    this.escena.fijarParticulas(this.sistemaParticulas.pool)
    this.escena.renderizar(this.matrices.vista as Float32Array, this.matrices.proyeccion as Float32Array)
    requestAnimationFrame(this.bucle.bind(this))
  }
}

// inicia el juego cuando carga la pagina
window.addEventListener('DOMContentLoaded', async () => {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight
  const gl = canvas.getContext('webgl2')
  if (!gl) { alert('tu navegador no soporta webgl2'); return }
  const ff = createFixedFunction(gl)

  // activa iluminacion
  ff.enable('lighting')
  ff.enable('colorMaterial')
  ff.setGlobalAmbient([0.32, 0.26, 0.24, 1.0])

  // luz principal desde arriba
  ff.enableLight(0)
  ff.setLight(0, {
    position: [0.45, 0.85, 0.55, 0.0],
    ambient: [0.25, 0.22, 0.22, 1.0],
    diffuse: [1.0, 0.94, 0.88, 1.0],
    specular: [0.9, 0.85, 0.8, 1.0]
  })

  // luz naranja desde abajo por la lava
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
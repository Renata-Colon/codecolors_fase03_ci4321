import { vec3 } from 'gl-matrix';
import { ConfiguracionEmisor, Particula } from './tipos';

export class SistemaParticulas {
  public pool: Particula[] = [];
  private capacidadMaxima: number;
  public puntoObjetivoSteering: vec3 = vec3.fromValues(0, 2, 0); // Punto hacia donde hacen seek/orbit

  constructor(capacidadMaxima: number = 2000) {
    this.capacidadMaxima = capacidadMaxima;
    this.inicializarPool(); // <--- FALTABA ESTO
  }

  private inicializarPool(): void {
    // Creamos un preset vacío por defecto para inicializar las partículas del pool
    const configDummy: ConfiguracionEmisor = {
      id: 'default',
      cantidad: 1,
      vidaMin: 1,
      vidaMax: 1,
      velocidadMin: 0,
      velocidadMax: 0,
      dispersion: 0,
      tamanoInicial: 1,
      tamanoFinal: 1,
      gravedad: 0,
      arrastre: 0,
      reboteSuelo: false,
      elasticidad: 0,
      fuerzaWander: 0,
      modoSteering: 'ninguno',
    };

    for (let i = 0; i < this.capacidadMaxima; i++) {
      this.pool.push({
        activa: false,
        presetId: 'default',
        posicion: vec3.create(),
        velocidad: vec3.create(),
        vidaActual: 0,
        vidaMaxima: 1,
        tamanoInicial: 1,
        tamanoFinal: 1,
        rotacion: 0,
        velocidadRotacion: 0,
        anguloWander: Math.random() * Math.PI * 2,
        config: configDummy,
      });
    }
  }

  // Un solo método para emitir CUALQUIER efecto
  public emitir(
    config: ConfiguracionEmisor,
    origen: vec3 | [number, number, number],
    direccion: vec3 | [number, number, number] = [0, 1, 0]
  ): void {
    for (let c = 0; c < config.cantidad; c++) {
      // 1. Calculamos primero la posición y verificamos exclusión ANTES de tocar el pool
      let x = origen[0];
      let y = origen[1];
      let z = origen[2];

      if (config.areaDispersion) {
        x += (Math.random() - 0.5) * config.areaDispersion[0];
        y += (Math.random() - 0.5) * config.areaDispersion[1];
        z += (Math.random() - 0.5) * config.areaDispersion[2];

        if (config.zonaExclusion) {
          const [minX, maxX, minZ, maxZ] = config.zonaExclusion;
          if (x >= minX && x <= maxX && z >= minZ && z <= maxZ) {
            continue; // Descartamos sin gastar una partícula del pool
          }
        }
      }

      // 2. Ahora sí buscamos una partícula libre y la activamos
      const p = this.pool.find((particula) => !particula.activa);
      if (!p) break;

      p.activa = true;
      p.presetId = config.id;
      p.config = config;
      p.vidaActual = 0;
      p.vidaMaxima = config.vidaMin + Math.random() * (config.vidaMax - config.vidaMin);
      p.tamanoInicial = config.tamanoInicial;
      p.tamanoFinal = config.tamanoFinal;
      p.anguloWander = Math.random() * Math.PI * 2;
      vec3.set(p.posicion, x, y, z);
      (p as any).centroOrbit = vec3.fromValues(origen[0], origen[1], origen[2]);

      // 3. Dirección + dispersión aleatoria segura (evitando NaN)
      const rapidez = config.velocidadMin + Math.random() * (config.velocidadMax - config.velocidadMin);
      vec3.set(
        p.velocidad,
        direccion[0] + (Math.random() - 0.5) * config.dispersion,
        direccion[1] + (Math.random() - 0.5) * config.dispersion,
        direccion[2] + (Math.random() - 0.5) * config.dispersion
      );

      if (vec3.length(p.velocidad) > 0.0001) {
        vec3.normalize(p.velocidad, p.velocidad);
        vec3.scale(p.velocidad, p.velocidad, rapidez);
      } else {
        vec3.set(p.velocidad, 0, rapidez, 0);
      }
    }
  }

  public actualizar(dt: number): void {
    for (let i = 0; i < this.capacidadMaxima; i++) {
      const p = this.pool[i];
      if (!p.activa) continue;

      p.vidaActual += dt;
      if (p.vidaActual >= p.vidaMaxima) {
        p.activa = false;
        continue;
      }

      const cfg = p.config;

      // 1. Gravedad o Flotación (negativo = cae, positivo = sube)
      p.velocidad[1] += cfg.gravedad * dt;

      // 2. Arrastre / Fricción del aire
      if (cfg.arrastre > 0) {
        vec3.scale(p.velocidad, p.velocidad, 1 - cfg.arrastre * dt);
      }

      // 3. Steering Behavior: Wander (deriva suave)
      if (cfg.fuerzaWander > 0) {
        p.anguloWander += (Math.random() - 0.5) * 4 * dt;
        p.velocidad[0] += Math.cos(p.anguloWander) * cfg.fuerzaWander * dt;
        p.velocidad[2] += Math.sin(p.anguloWander) * cfg.fuerzaWander * dt;
      }

      // 4. Steering Behavior: Seek u Orbit
      if (cfg.modoSteering !== 'ninguno') {
        this.aplicarSteering(p, dt);
      }

      // 5. Mover partícula
      vec3.scaleAndAdd(p.posicion, p.posicion, p.velocidad, dt);

      // 6. Rebote en el suelo
      if (cfg.reboteSuelo && p.posicion[1] <= 0) {
        p.posicion[1] = 0;
        p.velocidad[1] = -p.velocidad[1] * cfg.elasticidad;
        p.velocidad[0] *= 0.8;
        p.velocidad[2] *= 0.8;
      }
    }
  }

  private aplicarSteering(p: Particula, dt: number): void {
    const centro = (p as any).centroOrbit || this.puntoObjetivoSteering;
    const deseado = vec3.create();
    vec3.subtract(deseado, centro, p.posicion);

    if (p.config.modoSteering === 'orbit') {
      const tangente = vec3.fromValues(-deseado[2], 0, deseado[0]);
      if (vec3.length(tangente) > 0.0001) {
        vec3.normalize(tangente, tangente);
        vec3.scaleAndAdd(p.velocidad, p.velocidad, tangente, 15 * dt);
      }
    } else if (p.config.modoSteering === 'seek') {
      if (vec3.length(deseado) > 0.0001) {
        vec3.normalize(deseado, deseado);
        vec3.scaleAndAdd(p.velocidad, p.velocidad, deseado, 15 * dt);
      }
    }
  }
}

export const PRESET_CENIZA_LAVA: ConfiguracionEmisor = {
  id: 'ceniza',
  cantidad: 2,
  areaDispersion: [55, 0.2, 55],
  zonaExclusion: [-15.5, 15.5, -15.5, 15.5], // No nace debajo de la plataforma de piedra
  vidaMin: 5.0,
  vidaMax: 9.0,
  velocidadMin: 0.3,
  velocidadMax: 0.7,
  dispersion: 0.2,
  tamanoInicial: 0.12,
  tamanoFinal: 0.04,
  gravedad: 0.05,
  arrastre: 0.3,
  reboteSuelo: false,
  elasticidad: 0,
  fuerzaWander: 1.2,
  modoSteering: 'ninguno',
};

export const PRESET_BRASAS_DISPARO: ConfiguracionEmisor = {
  id: 'brasas',
  cantidad: 20,
  vidaMin: 0.25,
  vidaMax: 0.6,
  velocidadMin: 8.0,
  velocidadMax: 15.0,
  dispersion: 0.45,
  tamanoInicial: 0.16,
  tamanoFinal: 0.02,
  gravedad: -4.5,
  arrastre: 2.2,
  reboteSuelo: false,
  elasticidad: 0,
  fuerzaWander: 0,
  modoSteering: 'ninguno',
};

export const PRESET_HUMO_DISPARO: ConfiguracionEmisor = {
  id: 'humo',
  cantidad: 3,
  areaDispersion: [0.3, 0.3, 0.3], // evita que las 3 nazcan exactamente en el mismo pixel
  vidaMin: 1.2,
  vidaMax: 1.8,
  velocidadMin: 1.2,
  velocidadMax: 2.6,
  dispersion: 0.45,
  tamanoInicial: 0.35,
  tamanoFinal: 1.15,
  gravedad: 0.85,
  arrastre: 2.4,
  reboteSuelo: false,
  elasticidad: 0,
  fuerzaWander: 0.6,
  modoSteering: 'ninguno',
};

export const PRESET_ESCOMBROS: ConfiguracionEmisor = {
  id: 'escombros', // Coincide con PRESETS_VISUALES.escombros
  cantidad: 28,
  areaDispersion: [0.6, 0.6, 0.6], // Nacen distribuidos dentro del volumen de la esfera
  vidaMin: 1.4,
  vidaMax: 2.3,
  velocidadMin: 4.5,
  velocidadMax: 10.5,
  dispersion: 2.0, // Explotan en todas direcciones (360 grados)
  tamanoInicial: 0.22,
  tamanoFinal: 0.08,
  gravedad: -16.0, // Caen con fuerza hacia la plataforma
  arrastre: 0.35,
  reboteSuelo: true, // Rebotan al tocar y = 0 (Tarea 5)
  elasticidad: 0.45,
  fuerzaWander: 0,
  modoSteering: 'ninguno',
};

export const PRESET_HUMO_IMPACTO: ConfiguracionEmisor = {
  id: 'humo',
  cantidad: 5,
  areaDispersion: [0.5, 0.5, 0.5],
  vidaMin: 1.1,
  vidaMax: 1.8,
  velocidadMin: 1.0,
  velocidadMax: 2.8,
  dispersion: 1.5,
  tamanoInicial: 0.45,
  tamanoFinal: 1.4,
  gravedad: 0.9, // Flota hacia arriba
  arrastre: 2.0,
  reboteSuelo: false,
  elasticidad: 0,
  fuerzaWander: 0.6,
  modoSteering: 'ninguno',
};

export const PRESET_MAGIA: ConfiguracionEmisor = {
  id: 'magia', // Conecta con PRESETS_VISUALES.magia en particulasRender.ts
  cantidad: 2,
  areaDispersion: [1.6, 1.6, 1.6], // Radio inicial alrededor del objetivo
  vidaMin: 0.8,
  vidaMax: 1.4,
  velocidadMin: 1.5,
  velocidadMax: 2.5,
  dispersion: 1.0,
  tamanoInicial: 0.14,
  tamanoFinal: 0.02,
  gravedad: 0.2, // Ligera flotación
  arrastre: 1.2, // Evita que salgan disparadas fuera de órbita
  reboteSuelo: false,
  elasticidad: 0,
  fuerzaWander: 0.5,
  modoSteering: 'orbit', // Usa 'orbit' para rodear el objetivo o 'seek' para atraerlas
};

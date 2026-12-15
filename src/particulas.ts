// particulas

import { vec3 } from 'gl-matrix';
import { ConfiguracionEmisor, Particula } from './tipos';

export class SistemaParticulas {
  public pool: Particula[] = [];
  private capacidadMaxima: number;
  public puntoObjetivoSteering: vec3 = vec3.fromValues(0, 2, 0); // punto hacia donde van las particulas

  constructor(capacidadMaxima: number = 2000) {
    this.capacidadMaxima = capacidadMaxima;
    this.inicializarPool(); 
  }

  private inicializarPool(): void {
    // configuracion por defecto para llenar el pool al inicio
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

  // lanza particulas segun la configuracion que se le pase
  public emitir(
    config: ConfiguracionEmisor,
    origen: vec3 | [number, number, number],
    direccion: vec3 | [number, number, number] = [0, 1, 0]
  ): void {
    for (let c = 0; c < config.cantidad; c++) {
      // calcula la posicion inicial y revisa si cae en zona excluida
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
            continue; // no crea la particula si cae dentro de la plataforma
          }
        }
      }

      // busca una particula libre en el pool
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

      // calcula la velocidad y dispersion inicial
      const rapidez = config.velocidadMin + Math.random() * (config.velocidadMax - config.velocidadMin);
      vec3.set(
        p.velocidad,
        direccion[0] + (Math.random() - 0.5) * config.dispersion,
        direccion[1] + (Math.random() - 0.5) * config.dispersion,
        direccion[2] + (Math.random() - 0.5) * config.dispersion
      );
      
      if (config.forma === 'anillo') {
        // reparte las particulas en circulo
        const angulo = (c / config.cantidad) * Math.PI * 2;
        vec3.set(
          p.velocidad,
          Math.cos(angulo) * rapidez,
          0,
          Math.sin(angulo) * rapidez
        );
      } else {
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

      // gravedad o flotacion
      p.velocidad[1] += cfg.gravedad * dt;

      // resistencia del aire
      if (cfg.arrastre > 0) {
        vec3.scale(p.velocidad, p.velocidad, 1 - cfg.arrastre * dt);
      }

      // movimiento aleatorio suave
      if (cfg.fuerzaWander > 0) {
        p.anguloWander += (Math.random() - 0.5) * 4 * dt;
        p.velocidad[0] += Math.cos(p.anguloWander) * cfg.fuerzaWander * dt;
        p.velocidad[2] += Math.sin(p.anguloWander) * cfg.fuerzaWander * dt;
      }

      // movimiento hacia un punto o en orbita
      if (cfg.modoSteering !== 'ninguno') {
        this.aplicarSteering(p, dt);
      }

      // actualiza posicion
      vec3.scaleAndAdd(p.posicion, p.posicion, p.velocidad, dt);

      // rebote contra el suelo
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
  zonaExclusion: [-15.5, 15.5, -15.5, 15.5], // evita que salgan cenizas debajo de la plataforma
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
  tamanoInicial: 0.38,
  tamanoFinal: 0.06,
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
  areaDispersion: [0.3, 0.3, 0.3], // separa un poco el origen de las 3 nubes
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
  id: 'escombros',
  cantidad: 28,
  areaDispersion: [0.6, 0.6, 0.6],
  vidaMin: 2.0,
  vidaMax: 3.0,
  velocidadMin: 4.5,
  velocidadMax: 10.5,
  dispersion: 2.0, // salen en todas direcciones
  tamanoInicial: 0.22,
  tamanoFinal: 0.08,
  gravedad: -16.0,
  arrastre: 0.35,
  reboteSuelo: true,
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
  gravedad: 0.9, // sube flotando
  arrastre: 2.0,
  reboteSuelo: false,
  elasticidad: 0,
  fuerzaWander: 0.6,
  modoSteering: 'ninguno',
};

export const PRESET_MAGIA: ConfiguracionEmisor = {
  id: 'magia',
  cantidad: 2,
  areaDispersion: [1.8, 1.8, 1.8], 
  vidaMin: 0.9,
  vidaMax: 1.6,
  velocidadMin: 2.0,
  velocidadMax: 4.0,
  dispersion: 1.2,
  tamanoInicial: 0.38,
  tamanoFinal: 0.06,
  gravedad: 0.35,
  arrastre: 1.0,
  reboteSuelo: false,
  elasticidad: 0,
  fuerzaWander: 1.5,
  modoSteering: 'orbit', // gira alrededor del objetivo
};

export const PRESET_MAGIA_EXPLOSION: ConfiguracionEmisor = {
  id: 'magia', 
  cantidad: 35,
  areaDispersion: [0.6, 0.6, 0.6],
  vidaMin: 2.0,
  vidaMax: 3.0,
  velocidadMin: 4.0,
  velocidadMax: 9.5,
  dispersion: 2.0,
  tamanoInicial: 0.42,
  tamanoFinal: 0.04,
  gravedad: -4.0,
  arrastre: 1.4,
  reboteSuelo: true,
  elasticidad: 0.5,
  fuerzaWander: 2.0,
  modoSteering: 'ninguno',
}

export const PRESET_ESTELA_ESFERA: ConfiguracionEmisor = {
  id: 'estelaRoja',
  cantidad: 6, // mas particulas para que la estela se vea continua
  areaDispersion: [0.95, 0.95, 0.95],
  vidaMin: 0.35,
  vidaMax: 0.65,
  velocidadMin: 1.2,
  velocidadMax: 2.8,
  dispersion: 0.9,
  tamanoInicial: 0.48,
  tamanoFinal: 0.04,
  gravedad: 0.8,
  arrastre: 2.5,
  reboteSuelo: false,
  elasticidad: 0,
  fuerzaWander: 1.4,
  modoSteering: 'ninguno',
};

export const PRESET_FUEGO_ARTIFICIAL_BASE: ConfiguracionEmisor = {
  id: 'fuegoRojo',
  forma: 'anillo', // explosion en circulo
  cantidad: 48,
  vidaMin: 5.0,
  vidaMax: 5.5,
  velocidadMin: 9.0,
  velocidadMax: 9.0,
  dispersion: 0,
  tamanoInicial: 0.45,
  tamanoFinal: 0.08,
  gravedad: -3.8, // cae lento despues de abrirse
  arrastre: 0.9,
  reboteSuelo: true,
  elasticidad: 0.35,
  fuerzaWander: 0,
  modoSteering: 'ninguno',
};

export const PRESET_HUMO_RUEDAS: ConfiguracionEmisor = {
  id: 'humo', 
  cantidad: 1, 
  areaDispersion: [0.45, 0.18, 0.45],
  vidaMin: 0.65,
  vidaMax: 1.15,
  velocidadMin: 0.4,
  velocidadMax: 1.1,
  dispersion: 0.8,
  tamanoInicial: 0.16,
  tamanoFinal: 0.55,
  gravedad: 0.55, // sube despacio desde el suelo
  arrastre: 2.8,
  reboteSuelo: false,
  elasticidad: 0,
  fuerzaWander: 0.5,
  modoSteering: 'ninguno',
};

// estela celeste detras de la bala
export const PRESET_ESTELA_PROYECTIL: ConfiguracionEmisor = {
  id: 'estelaProyectil',
  cantidad: 2,
  areaDispersion: [0.12, 0.12, 0.12],
  vidaMin: 0.35,
  vidaMax: 0.65,
  velocidadMin: 0.2,
  velocidadMax: 0.8,
  dispersion: 0.5,
  tamanoInicial: 0.22,
  tamanoFinal: 0.03,
  gravedad: 0.25,
  arrastre: 2.0,
  reboteSuelo: false,
  elasticidad: 0,
  fuerzaWander: 0.6,
  modoSteering: 'ninguno',
};

// burbujas cuando el tanque cae en la lava
export const PRESET_BURBUJAS_LAVA: ConfiguracionEmisor = {
  id: 'burbujasLava',
  cantidad: 4,
  areaDispersion: [2.2, 0.25, 2.2],
  vidaMin: 0.45,
  vidaMax: 0.9,
  velocidadMin: 0.8,
  velocidadMax: 2.2,
  dispersion: 0.7,
  tamanoInicial: 0.28,
  tamanoFinal: 0.05,
  gravedad: 1.8,
  arrastre: 1.5,
  reboteSuelo: false,
  elasticidad: 0,
  fuerzaWander: 1.2,
  modoSteering: 'ninguno',
};

// vapor cuando el tanque se hunde en la lava
export const PRESET_VAPOR_LAVA: ConfiguracionEmisor = {
  id: 'humo',
  cantidad: 3,
  areaDispersion: [2.4, 0.3, 2.4],
  vidaMin: 1.0,
  vidaMax: 1.8,
  velocidadMin: 1.4,
  velocidadMax: 3.0,
  dispersion: 0.8,
  tamanoInicial: 0.45,
  tamanoFinal: 1.5,
  gravedad: 1.3,
  arrastre: 1.8,
  reboteSuelo: false,
  elasticidad: 0,
  fuerzaWander: 0.9,
  modoSteering: 'ninguno',
};
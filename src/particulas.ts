import { vec3 } from 'gl-matrix';
import { ConfiguracionEmisor, Particula } from './tipos';

export class SistemaParticulas {
  public pool: Particula[] = [];
  private capacidadMaxima: number;
  public puntoObjetivoSteering: vec3 = vec3.fromValues(0, 2, 0); // Punto hacia donde hacen seek/orbit

  constructor(capacidadMaxima: number = 2000) {
    this.capacidadMaxima = capacidadMaxima;
    this.inicializarPool(); 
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
      
      if (config.forma === 'anillo') {
        // Distribución uniforme en 360° en el plano horizontal (X, Z)
        const angulo = (c / config.cantidad) * Math.PI * 2;
        vec3.set(
          p.velocidad,
          Math.cos(angulo) * rapidez,
          0, // Empieza plano en el cielo y luego cae por gravedad
          Math.sin(angulo) * rapidez
        );
      } else {
        // Comportamiento original para otros efectos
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
  vidaMin: 2.0,
  vidaMax: 3.0,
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
  cantidad: 3,
  areaDispersion: [1.8, 1.8, 1.8], 
  vidaMin: 0.9,
  vidaMax: 1.6,
  velocidadMin: 2.0,
  velocidadMax: 4.0,
  dispersion: 1.2,
  tamanoInicial: 0.38,
  tamanoFinal: 0.06,
  gravedad: 0.35, // Ligera flotación
  arrastre: 1.0, // Evita que salgan disparadas fuera de órbita
  reboteSuelo: false,
  elasticidad: 0,
  fuerzaWander: 1.5,
  modoSteering: 'orbit', // Usa 'orbit' para rodear el objetivo o 'seek' para atraerlas
};

export const PRESET_MAGIA_EXPLOSION: ConfiguracionEmisor = {
  id: 'magia', 
  cantidad: 35, // Ráfaga abundante de estrellas al explotar
  areaDispersion: [0.6, 0.6, 0.6],
  vidaMin: 2.0,
  vidaMax: 3.0,
  velocidadMin: 4.0,
  velocidadMax: 9.5, // Salen disparadas con fuerza igual que los fragmentos
  dispersion: 2.0, // Explosión esférica en 360 grados
  tamanoInicial: 0.42,
  tamanoFinal: 0.04,
  gravedad: -4.0, // Caen suavemente o flotan un poco más que los escombros
  arrastre: 1.4, // Frenan en el aire dando efecto de polvo estelar suspendido
  reboteSuelo: true,
  elasticidad: 0.5,
  fuerzaWander: 2.0, // Pequeño zig-zag mágico mientras se dispersan
  modoSteering: 'ninguno', // 'ninguno' para que no orbiten, sino que escapen
}

export const PRESET_ESTELA_ESFERA: ConfiguracionEmisor = {
  id: 'estelaRoja',
  cantidad: 6, // <-- Más partículas por frame para que la cola no se corte al ir rápido
  areaDispersion: [0.95, 0.95, 0.95], // <-- Cubre casi todo el diámetro (1.0) rodeando la esfera por todos sus lados
  vidaMin: 0.35,
  vidaMax: 0.65,
  velocidadMin: 1.2,
  velocidadMax: 2.8,
  dispersion: 0.9, // <-- Mayor apertura radial para dar sensación de aura envolvente
  tamanoInicial: 0.48, // <-- Partículas grandes que abrazan el contorno
  tamanoFinal: 0.04,   // <-- Se estrecha formando la punta de la cola
  gravedad: 0.8,
  arrastre: 2.5,
  reboteSuelo: false,
  elasticidad: 0,
  fuerzaWander: 1.4, // <-- Movimiento ondulante alrededor del contorno
  modoSteering: 'ninguno',
};

export const PRESET_FUEGO_ARTIFICIAL_BASE: ConfiguracionEmisor = {
  id: 'fuegoRojo',
  forma: 'anillo',      // <-- Activa el estallido circular
  cantidad: 48,         // 48 puntos equidistantes forman un círculo muy limpio
  // Sin areaDispersion: todas nacen exactamente en el mismo punto [x, y, z]
  vidaMin: 5.0,
  vidaMax: 5.5,
  velocidadMin: 9.0,    // Misma velocidad inicial para todas = radio uniforme
  velocidadMax: 9.0,
  dispersion: 0,
  tamanoInicial: 0.45,
  tamanoFinal: 0.08,
  gravedad: -3.8,       // El anillo se abre y desciende suavemente hacia el suelo
  arrastre: 0.9,        // Frena la expansión para que alcance un radio máximo definido
  reboteSuelo: true,    // Rebotan al tocar y = 0
  elasticidad: 0.35,
  fuerzaWander: 0,      // En 0 para no deformar la geometría del círculo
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
  gravedad: 0.55, // Sube suavemente desde el suelo
  arrastre: 2.8,  // Frena rápido para quedarse formando una estela detrás
  reboteSuelo: false,
  elasticidad: 0,
  fuerzaWander: 0.5,
  modoSteering: 'ninguno',
};

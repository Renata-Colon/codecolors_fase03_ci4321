// fisica

import { EstadoJuego } from './tipos';

const LIMITE_SUELO = 15.0
//const FONDO_BORDE = -5 
const GRAVEDAD = -9.81;
const MAGNITUDES_FUERZA: Record<1 | 2 | 3, number> = {
  1: 15.0,
  2: 25.0,
  3: 35.0
};

// caja de colision con esquinas minima y maxima
export interface CajaAABB {
  min: [number, number, number];
  max: [number, number, number];
}

// revisa si dos cajas chocan y devuelve cuanto empujar
export function verificarColisionAABB(
  box1: CajaAABB,
  box2: CajaAABB
): [boolean, [number, number, number]] {
  const solapaX = box1.min[0] <= box2.max[0] && box1.max[0] >= box2.min[0];
  const solapaY = box1.min[1] <= box2.max[1] && box1.max[1] >= box2.min[1];
  const solapaZ = box1.min[2] <= box2.max[2] && box1.max[2] >= box2.min[2];

  // si no se cruzan en los 3 ejes no hay choque
  if (!solapaX || !solapaY || !solapaZ) {
    return [false, [0, 0, 0]];
  }

  // calcula cuanto entro box1 dentro de box2 en x
  const penIzq = box2.min[0] - box1.max[0]; // empuja hacia -x
  const penDer = box2.max[0] - box1.min[0]; // empuja hacia +x
  const correccionX = Math.abs(penIzq) < Math.abs(penDer) ? penIzq : penDer;
  
  //const margen = correccionX < 0 ? -0.05 : 0.05;
  //return [true, [correccionX + margen, 0, 0]];
  
  // limita el empuje por frame para que no brinque de golpe
  const maxPaso = 0.35;
  const empujeSuave = Math.sign(correccionX) * Math.min(Math.abs(correccionX) + 0.05, maxPaso);

  return [true, [empujeSuave, 0, 0]];


  //const penAtras = box2.min[2] - box1.max[2];
  //const penAdelante = box2.max[2] - box1.min[2];
  //const correccionZ = Math.abs(penAtras) < Math.abs(penAdelante) ? penAtras : penAdelante;

  // empujar hacia afuera por el eje donde entro menos
  //if (Math.abs(correccionX) < Math.abs(correccionZ)) {
    //return [true, [correccionX, 0, 0]];
  //} else {
   // return [true, [0, 0, correccionZ]];
  //}
}

export class MotorFisico {
  public lanzar(estado: EstadoJuego, posPunta: [number, number, number], adelante: [number, number, number]): void {
    if (estado.proyectil.activo) return; // solo un proyectil activo a la vez

    const velocidad = MAGNITUDES_FUERZA[estado.nivelFuerza];
    estado.proyectil.activo = true;
    estado.proyectil.posicion = [...posPunta];
    estado.proyectil.velocidad = [
      adelante[0] * velocidad,
      adelante[1] * velocidad,
      adelante[2] * velocidad
    ];
  }

  public actualizar(estado: EstadoJuego, dt: number, cajasObstaculos: CajaAABB[]): void {
  
    // revisa si el centro del tanque salio de la plataforma
    const fueraDelBorde =
      Math.abs(estado.desplazamientoX) > LIMITE_SUELO ||
      Math.abs(estado.desplazamientoZ) > LIMITE_SUELO

    if (fueraDelBorde || estado.desplazamientoY < 0) {
      // cae por gravedad
      estado.velocidadCaidaY += GRAVEDAD * dt
      estado.desplazamientoY += estado.velocidadCaidaY * dt
    }

    // colision del tanque contra las esferas libres
    const radioTanque = 1.25;
    const cajaTanque: CajaAABB = {
      min: [estado.desplazamientoX - radioTanque, 0, estado.desplazamientoZ - radioTanque],
      max: [estado.desplazamientoX + radioTanque, 1.5, estado.desplazamientoZ + radioTanque]
    };
    
    for (const cajaEsfera of cajasObstaculos) {
       const [choco, correccion] = verificarColisionAABB(cajaTanque, cajaEsfera);
       if (choco) {
          estado.desplazamientoX += correccion[0];
          estado.desplazamientoZ += correccion[2];

          cajaTanque.min[0] += correccion[0];
          cajaTanque.max[0] += correccion[0];
          cajaTanque.min[2] += correccion[2];
          cajaTanque.max[2] += correccion[2];
       }
    }
    
    if (!estado.proyectil.activo) return;
   

    const proj = estado.proyectil;

    // gravedad sobre la velocidad en y
    proj.velocidad[1] += GRAVEDAD * dt;

    // actualiza posicion del proyectil
    proj.posicion[0] += proj.velocidad[0] * dt;
    proj.posicion[1] += proj.velocidad[1] * dt;
    proj.posicion[2] += proj.velocidad[2] * dt;

    // colision con el suelo para que no se hunda
    if (proj.posicion[1] <= proj.radio) {
      proj.posicion[1] = proj.radio;
      proj.activo = false;
      return;
    }

    // colision con objetivos por distancia entre centros
    for (const objetivo of estado.objetivos) {
      if (!objetivo.vivo) continue; // aun existe la esfera??

      const dx = proj.posicion[0] - objetivo.posicion[0];
      const dy = proj.posicion[1] - objetivo.posicion[1];
      const dz = proj.posicion[2] - objetivo.posicion[2];

      // distancia al cuadrado entre proyectil y objetivo
      const distanciaCuadrada = dx * dx + dy * dy + dz * dz;

      // suma de radios al cuadrado
      const sumaRadios = objetivo.radio + proj.radio;
      const sumaRadiosCuadrada = sumaRadios * sumaRadios;

      // compara distancias para ver si pego
      if (distanciaCuadrada <= sumaRadiosCuadrada) {
        objetivo.vivo = false; // se alcanzo la esfera
        proj.activo = false;
        estado.puntaje += 100;
        break;
      }
    }
  }
}
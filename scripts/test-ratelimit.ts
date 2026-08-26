/**
 * Comprueba el limitador de peticiones sin esperar un minuto de reloj:
 * `comprobarLimite` acepta el instante actual como parámetro.
 *
 * Ejecutar: npm run test:ratelimit
 */

import {
  MAX_PETICIONES,
  VENTANA_MS,
  comprobarLimite,
  ipDesdePeticion,
  reiniciarContadores,
} from "../lib/ratelimit.ts";

let fallos = 0;

function check(descripcion: string, condicion: boolean, detalle = "") {
  console.log(
    `${condicion ? "  ok  " : " FALLO"}  ${descripcion}${detalle ? `  -> ${detalle}` : ""}`,
  );
  if (!condicion) fallos++;
}

const T0 = 1_000_000;

console.log(`\n=== Límite: ${MAX_PETICIONES} peticiones / ${VENTANA_MS / 1000}s ===`);

reiniciarContadores();

// Las primeras MAX_PETICIONES pasan.
let permitidas = 0;
for (let i = 0; i < MAX_PETICIONES; i++) {
  if (comprobarLimite("1.1.1.1", T0).permitido) permitidas++;
}
check(`las primeras ${MAX_PETICIONES} pasan`, permitidas === MAX_PETICIONES, `${permitidas}`);

// La siguiente se bloquea.
const bloqueada = comprobarLimite("1.1.1.1", T0);
check("la 21 se bloquea", !bloqueada.permitido);
check("restantes = 0 al bloquear", bloqueada.restantes === 0);
check(
  "reiniciaEn es un número de segundos usable",
  bloqueada.reiniciaEn > 0 && bloqueada.reiniciaEn <= 60,
  `${bloqueada.reiniciaEn}s`,
);

// El contador va bajando correctamente.
reiniciarContadores();
const primera = comprobarLimite("2.2.2.2", T0);
check(
  "la primera deja restantes = 19",
  primera.restantes === MAX_PETICIONES - 1,
  `${primera.restantes}`,
);

// Otra IP no se ve afectada.
reiniciarContadores();
for (let i = 0; i < MAX_PETICIONES + 5; i++) comprobarLimite("3.3.3.3", T0);
check(
  "una IP saturada no bloquea a otra",
  comprobarLimite("4.4.4.4", T0).permitido,
);

// Pasada la ventana, se vuelve a permitir.
reiniciarContadores();
for (let i = 0; i < MAX_PETICIONES + 5; i++) comprobarLimite("5.5.5.5", T0);
check(
  "sigue bloqueada justo antes de que expire",
  !comprobarLimite("5.5.5.5", T0 + VENTANA_MS - 1).permitido,
);
check(
  "se permite de nuevo al expirar la ventana",
  comprobarLimite("5.5.5.5", T0 + VENTANA_MS + 1).permitido,
);

console.log("\n=== Extracción de IP ===");

const conForwarded = new Request("https://x.test/", {
  headers: { "x-forwarded-for": "203.0.113.7, 70.41.3.18, 150.172.238.178" },
});
check(
  "x-forwarded-for: se queda con el primero (el cliente real)",
  ipDesdePeticion(conForwarded) === "203.0.113.7",
  ipDesdePeticion(conForwarded),
);

const conRealIp = new Request("https://x.test/", {
  headers: { "x-real-ip": "198.51.100.4" },
});
check(
  "usa x-real-ip si no hay x-forwarded-for",
  ipDesdePeticion(conRealIp) === "198.51.100.4",
);

const sinNada = new Request("https://x.test/");
check(
  "sin cabeceras devuelve un valor estable, no un fallo",
  ipDesdePeticion(sinNada) === "desconocida",
);

console.log("\n" + "=".repeat(56));
if (fallos === 0) {
  console.log("LIMITADOR OK");
} else {
  console.log(`LIMITADOR CON ${fallos} FALLO(S)`);
  process.exitCode = 1;
}

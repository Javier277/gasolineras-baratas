/**
 * Tabla estática de provincias: bounding box y centroide.
 *
 * GENERADO AUTOMÁTICAMENTE por scripts/gen-provincias.ts — no editar a mano.
 * Los límites salen de las coordenadas reales de las estaciones de servicio,
 * así que aproximan la provincia por donde hay gasolineras (que es justo lo
 * que nos interesa). Permite resolver coordenadas -> provincia sin geocoding
 * de pago.
 *
 * Generado: 2026-08-24
 */

export type ProvinciaGeo = {
  id: string;
  nombre: string;
  ccaa: string;
  /** Centroide de las estaciones de la provincia. */
  lat: number;
  lon: number;
  latMin: number;
  latMax: number;
  lonMin: number;
  lonMax: number;
};

export const PROVINCIAS: ProvinciaGeo[] = [
  { id: "01", nombre: "Araba/Álava", ccaa: "País Vasco", lat: 42.8524, lon: -2.6992, latMin: 42.4906, latMax: 43.1486, lonMin: -3.1225, lonMax: -2.3121 },
  { id: "02", nombre: "Albacete", ccaa: "Castilla la Mancha", lat: 38.9466, lon: -1.8688, latMin: 38.1512, latMax: 39.3673, lonMin: -2.7515, lonMax: -0.943 },
  { id: "03", nombre: "Alicante", ccaa: "Comunidad Valenciana", lat: 38.3822, lon: -0.5299, latMin: 37.8598, latMax: 38.8584, lonMin: -1.0468, lonMax: 0.1864 },
  { id: "04", nombre: "Almería", ccaa: "Andalucia", lat: 36.9987, lon: -2.4026, latMin: 36.7097, latMax: 37.8596, lonMin: -3.0039, lonMax: -1.6643 },
  { id: "05", nombre: "Ávila", ccaa: "Castilla y León", lat: 40.6386, lon: -4.7957, latMin: 40.1396, latMax: 41.1324, lonMin: -5.5165, lonMax: -4.333 },
  { id: "06", nombre: "Badajoz", ccaa: "Extremadura", lat: 38.7399, lon: -6.3317, latMin: 38.0286, latMax: 39.3636, lonMin: -7.168, lonMax: -5.047 },
  { id: "07", nombre: "Balears (Illes)", ccaa: "Baleares", lat: 39.5566, lon: 2.8308, latMin: 38.7084, latMax: 40.0078, lonMin: 1.2978, lonMax: 4.2716 },
  { id: "08", nombre: "Barcelona", ccaa: "Cataluña", lat: 41.5324, lon: 2.0919, latMin: 41.2014, latMax: 42.2451, lonMin: 1.3994, lonMax: 2.7555 },
  { id: "09", nombre: "Burgos", ccaa: "Castilla y León", lat: 42.3145, lon: -3.5988, latMin: 41.5736, latMax: 43.167, lonMin: -4.2452, lonMax: -2.6961 },
  { id: "10", nombre: "Cáceres", ccaa: "Extremadura", lat: 39.7479, lon: -6.0932, latMin: 39.1328, latMax: 40.3849, lonMin: -7.2983, lonMax: -5.1985 },
  { id: "11", nombre: "Cádiz", ccaa: "Andalucia", lat: 36.4941, lon: -5.954, latMin: 36.0187, latMax: 36.9342, lonMin: -6.4328, lonMax: -5.1638 },
  { id: "12", nombre: "Castellón / Castelló", ccaa: "Comunidad Valenciana", lat: 40.0549, lon: -0.0552, latMin: 39.7404, latMax: 40.6636, lonMin: -0.7035, lonMax: 0.4752 },
  { id: "13", nombre: "Ciudad Real", ccaa: "Castilla la Mancha", lat: 38.9791, lon: -3.5583, latMin: 38.4312, latMax: 39.4603, lonMin: -4.9728, lonMax: -2.6916 },
  { id: "14", nombre: "Córdoba", ccaa: "Andalucia", lat: 37.7695, lon: -4.7261, latMin: 37.2269, latMax: 38.5729, lonMin: -5.4433, lonMax: -4.1004 },
  { id: "15", nombre: "Coruña (A)", ccaa: "Galicia", lat: 43.1569, lon: -8.4735, latMin: 42.5543, latMax: 43.7318, lonMin: -9.2652, lonMax: -7.8451 },
  { id: "16", nombre: "Cuenca", ccaa: "Castilla la Mancha", lat: 39.7356, lon: -2.351, latMin: 39.3255, latMax: 40.4508, lonMin: -3.0831, lonMax: -1.2729 },
  { id: "17", nombre: "Girona", ccaa: "Cataluña", lat: 42.0653, lon: 2.8412, latMin: 41.6758, latMax: 42.4629, lonMin: 1.922, lonMax: 3.2762 },
  { id: "18", nombre: "Granada", ccaa: "Andalucia", lat: 37.19, lon: -3.5014, latMin: 36.699, latMax: 37.9833, lonMin: -4.2848, lonMax: -2.3333 },
  { id: "19", nombre: "Guadalajara", ccaa: "Castilla la Mancha", lat: 40.7011, lon: -3.0014, latMin: 40.298, latMax: 41.2144, lonMin: -3.4548, lonMax: -1.6833 },
  { id: "20", nombre: "Gipuzkoa", ccaa: "País Vasco", lat: 43.2267, lon: -2.0913, latMin: 42.9493, latMax: 43.3564, lonMin: -2.5353, lonMax: -1.7527 },
  { id: "21", nombre: "Huelva", ccaa: "Andalucia", lat: 37.3881, lon: -6.8926, latMin: 37.0201, latMax: 38.1382, lonMin: -7.4098, lonMax: -6.2209 },
  { id: "22", nombre: "Huesca", ccaa: "Aragón", lat: 42.0475, lon: -0.0265, latMin: 41.4134, latMax: 42.774, lonMin: -0.7866, lonMax: 0.7319 },
  { id: "23", nombre: "Jaén", ccaa: "Andalucia", lat: 37.9659, lon: -3.6023, latMin: 37.4116, latMax: 38.4146, lonMin: -4.2613, lonMax: -2.557 },
  { id: "24", nombre: "León", ccaa: "Castilla y León", lat: 42.5497, lon: -5.8779, latMin: 42.0764, latMax: 43.0145, lonMin: -6.9216, lonMax: -4.9623 },
  { id: "25", nombre: "Lleida", ccaa: "Cataluña", lat: 41.8083, lon: 0.9048, latMin: 41.3651, latMax: 42.8321, lonMin: 0.393, lonMax: 1.8455 },
  { id: "26", nombre: "Rioja (la)", ccaa: "Rioja (La)", lat: 42.3724, lon: -2.3536, latMin: 41.9828, latMax: 42.5752, lonMin: -3.0132, lonMax: -1.726 },
  { id: "27", nombre: "Lugo", ccaa: "Galicia", lat: 43.0864, lon: -7.501, latMin: 42.4742, latMax: 43.6874, lonMin: -7.9299, lonMax: -7.0176 },
  { id: "28", nombre: "Madrid", ccaa: "Madrid", lat: 40.4172, lon: -3.6974, latMin: 40.0207, latMax: 41.1349, lonMin: -4.4762, lonMax: -3.1123 },
  { id: "29", nombre: "Málaga", ccaa: "Andalucia", lat: 36.7052, lon: -4.6156, latMin: 36.3326, latMax: 37.268, lonMin: -5.3363, lonMax: -3.8762 },
  { id: "30", nombre: "Murcia", ccaa: "Murcia", lat: 37.892, lon: -1.2325, latMin: 37.3889, latMax: 38.6202, lonMin: -1.9732, lonMax: -0.7079 },
  { id: "31", nombre: "Navarra", ccaa: "Navarra", lat: 42.6332, lon: -1.7094, latMin: 41.9266, latMax: 43.3094, lonMin: -2.374, lonMax: -0.9393 },
  { id: "32", nombre: "Ourense", ccaa: "Galicia", lat: 42.2412, lon: -7.7352, latMin: 41.8252, latMax: 42.513, lonMin: -8.246, lonMax: -6.9788 },
  { id: "33", nombre: "Asturias", ccaa: "Asturias", lat: 43.4305, lon: -5.8762, latMin: 43.0381, latMax: 43.6082, lonMin: -7.1486, lonMax: -4.5574 },
  { id: "34", nombre: "Palencia", ccaa: "Castilla y León", lat: 42.2436, lon: -4.4928, latMin: 41.8354, latMax: 42.8946, lonMin: -4.9663, lonMax: -4.0797 },
  { id: "35", nombre: "Palmas (Las)", ccaa: "Canarias", lat: 28.2198, lon: -14.9906, latMin: 27.7533, latMax: 29.1489, lonMin: -15.7957, lonMax: -13.4649 },
  { id: "36", nombre: "Pontevedra", ccaa: "Galicia", lat: 42.36, lon: -8.6143, latMin: 41.9108, latMax: 42.7934, lonMin: -8.8836, lonMax: -7.9416 },
  { id: "37", nombre: "Salamanca", ccaa: "Castilla y León", lat: 40.8609, lon: -5.864, latMin: 40.3408, latMax: 41.2363, lonMin: -6.8247, lonMax: -5.2008 },
  { id: "38", nombre: "Santa Cruz de Tenerife", ccaa: "Canarias", lat: 28.3384, lon: -16.6404, latMin: 27.7053, latMax: 28.8316, lonMin: -18.0119, lonMax: -16.2086 },
  { id: "39", nombre: "Cantabria", ccaa: "Cantabria", lat: 43.366, lon: -3.8697, latMin: 42.8051, latMax: 43.4853, lonMin: -4.6062, lonMax: -3.1547 },
  { id: "40", nombre: "Segovia", ccaa: "Castilla y León", lat: 41.0851, lon: -4.1197, latMin: 40.7135, latMax: 41.4398, lonMin: -4.6993, lonMax: -3.3839 },
  { id: "41", nombre: "Sevilla", ccaa: "Andalucia", lat: 37.3589, lon: -5.7934, latMin: 36.8532, latMax: 38.0903, lonMin: -6.3238, lonMax: -4.6776 },
  { id: "42", nombre: "Soria", ccaa: "Castilla y León", lat: 41.6218, lon: -2.5431, latMin: 41.169, latMax: 42.0278, lonMin: -3.1926, lonMax: -1.9265 },
  { id: "43", nombre: "Tarragona", ccaa: "Cataluña", lat: 41.0598, lon: 1.0215, latMin: 40.5333, latMax: 41.5386, lonMin: 0.2844, lonMax: 1.6244 },
  { id: "44", nombre: "Teruel", ccaa: "Aragón", lat: 40.6811, lon: -0.7743, latMin: 40.0635, latMax: 41.2198, lonMin: -1.6519, lonMax: 0.193 },
  { id: "45", nombre: "Toledo", ccaa: "Castilla la Mancha", lat: 39.9004, lon: -4.0485, latMin: 39.3778, latMax: 40.2447, lonMin: -5.3328, lonMax: -2.9898 },
  { id: "46", nombre: "Valencia / València", ccaa: "Comunidad Valenciana", lat: 39.3595, lon: -0.4724, latMin: 38.7361, latMax: 40.127, lonMin: -1.4372, lonMax: -0.0727 },
  { id: "47", nombre: "Valladolid", ccaa: "Castilla y León", lat: 41.5887, lon: -4.7875, latMin: 41.1804, latMax: 42.1611, lonMin: -5.3307, lonMax: -4.1139 },
  { id: "48", nombre: "Bizkaia", ccaa: "País Vasco", lat: 43.2663, lon: -2.8752, latMin: 42.9867, latMax: 43.4199, lonMin: -3.3557, lonMax: -2.4957 },
  { id: "49", nombre: "Zamora", ccaa: "Castilla y León", lat: 41.7129, lon: -5.7749, latMin: 41.1714, latMax: 42.0893, lonMin: -6.8385, lonMax: -5.3178 },
  { id: "50", nombre: "Zaragoza", ccaa: "Aragón", lat: 41.6322, lon: -1.0374, latMin: 41.1172, latMax: 42.4909, lonMin: -2.1228, lonMax: 0.2506 },
  { id: "51", nombre: "Ceuta", ccaa: "Ceuta", lat: 35.8907, lon: -5.3217, latMin: 35.8795, latMax: 35.8947, lonMin: -5.3368, lonMax: -5.3009 },
  { id: "52", nombre: "Melilla", ccaa: "Melilla", lat: 35.284, lon: -2.9421, latMin: 35.2696, latMax: 35.2969, lonMin: -2.9484, lonMax: -2.9346 },
];

export function getProvinciaGeo(id: string): ProvinciaGeo | undefined {
  const clave = id.padStart(2, "0");
  return PROVINCIAS.find((p) => p.id === clave);
}

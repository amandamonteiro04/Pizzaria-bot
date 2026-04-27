import { logger } from "./logger";

// Coordenadas corretas da Pizzaria La Piacenza — Rua Maria Zintl (Zintil), 207, Cocaia, Guarulhos
// Obtidas via OpenStreetMap (Rua Maria Zintil, Vila Cocaia)
const STORE_LAT = -23.4475706;
const STORE_LNG = -46.5244237;

// Tabela exata de taxas por km (em centavos)
const DELIVERY_RATES = [
  { maxKm: 1.0,  fee: 600 },
  { maxKm: 1.5,  fee: 600 },
  { maxKm: 2.0,  fee: 700 },
  { maxKm: 2.5,  fee: 800 },
  { maxKm: 3.0,  fee: 900 },
  { maxKm: 3.5,  fee: 1000 },
  { maxKm: 4.0,  fee: 1100 },
  { maxKm: 4.5,  fee: 1200 },
  { maxKm: 5.0,  fee: 1300 },
  { maxKm: 6.0,  fee: 1400 },
  { maxKm: 7.0,  fee: 1500 },
];

const MAX_DELIVERY_KM = 7.0;

// Tabela estática de bairros de Guarulhos com coordenadas verificadas pelo OSM.
// Distâncias e taxas calculadas a partir das coordenadas CORRETAS da loja (Rua Maria Zintil, 207, Cocaia).
const BAIRROS_GUARULHOS: Record<string, { lat: number; lng: number }> = {
  // Bairros próximos (R$6 — ≤1km)
  "cocaia":                { lat: -23.4417743, lng: -46.5200530 },  // 0.78km
  "bom clima":             { lat: -23.4505747, lng: -46.5182087 },  // 0.72km
  "jardim bom clima":      { lat: -23.4505747, lng: -46.5182087 },
  "vila flórida":          { lat: -23.4485958, lng: -46.5152756 },  // 0.94km
  "vila florida":          { lat: -23.4485958, lng: -46.5152756 },

  // ~1-1.5km (R$5–R$6)
  "vila cocaia":           { lat: -23.4420918, lng: -46.5159210 },  // 1.06km → R$6
  "vila rio de janeiro":   { lat: -23.4461203, lng: -46.5360054 },  // 1.19km → R$6

  // ~1.5-2km (R$6–R$7)
  "jardim america":        { lat: -23.4435118, lng: -46.5101963 },  // 1.52km → R$7
  "jardim américa":        { lat: -23.4435118, lng: -46.5101963 },
  "vila progresso":        { lat: -23.4582065, lng: -46.5359987 },  // 1.67km → R$7
  "macedo":                { lat: -23.4636154, lng: -46.5179268 },  // 1.90km → R$7
  "vila silveira":         { lat: -23.4565188, lng: -46.5413545 },  // 1.99km → R$7
  "vila guarulhos":        { lat: -23.4588843, lng: -46.5090214 },  // 2.01km → R$8
  // ~2-2.5km (R$7–R$8)
  "vila barros":           { lat: -23.4464902, lng: -46.5038739 },  // 2.10km → R$8
  "vila fátima":           { lat: -23.4618827, lng: -46.5097655 },  // 2.18km → R$8
  "vila fatima":           { lat: -23.4618827, lng: -46.5097655 },
  "centro":                { lat: -23.4685543, lng: -46.5302985 },  // 2.41km → R$8
  "jardim são joão":       { lat: -23.4264085, lng: -46.5146755 },  // 2.55km → R$9
  "jardim sao joao":       { lat: -23.4264085, lng: -46.5146755 },

  // ~2.5-3km (R$8–R$9)
  "gopouva":               { lat: -23.4661931, lng: -46.5460816 },  // 3.03km → R$10
  "jardim tranquilidade":  { lat: -23.4668751, lng: -46.5495976 },  // 3.35km → R$10
  "jardim tranqüilidade":  { lat: -23.4668751, lng: -46.5495976 },
  "vila rosália":          { lat: -23.4471739, lng: -46.5570435 },  // 3.33km → R$10
  "vila rosalia":          { lat: -23.4471739, lng: -46.5570435 },

  // ~3.5-4km (R$10–R$11)
  "vila augusta":          { lat: -23.4783031, lng: -46.5415320 },  // 3.84km → R$11
  "parque continental":    { lat: -23.4312902, lng: -46.5579110 },  // 3.87km → R$11
  "vila galvão":           { lat: -23.4523388, lng: -46.5620076 },  // 3.87km → R$11

  // ~6km (R$14)
  "ponte grande":          { lat: -23.4977563, lng: -46.5488997 },  // 6.11km → R$14

  // Bairros adicionais (estimativas)
  "jardim maia":           { lat: -23.4550000, lng: -46.5080000 },
  "jardim santa mena":     { lat: -23.4490000, lng: -46.4980000 },
  "jardim zaira":          { lat: -23.4720000, lng: -46.4200000 },
  "parque uirapuru":       { lat: -23.4400000, lng: -46.5250000 },
  "jardim palmira":        { lat: -23.4610000, lng: -46.5470000 },
  "vila melliani":         { lat: -23.4560000, lng: -46.5380000 },
  "vila antonieta":        { lat: -23.4700000, lng: -46.5400000 },
  "jardim tupã":           { lat: -23.4480000, lng: -46.5290000 },
  "jardim tupa":           { lat: -23.4480000, lng: -46.5290000 },
  "jardim helvetia":       { lat: -23.4350000, lng: -46.5320000 },
  "jardim paraventi":      { lat: -23.4530000, lng: -46.4960000 },
  "jardim angélica":       { lat: -23.4400000, lng: -46.5180000 },
  "jardim angelica":       { lat: -23.4400000, lng: -46.5180000 },
  "jardim guarulhos":      { lat: -23.4650000, lng: -46.5150000 },
  "vila conceição":        { lat: -23.4620000, lng: -46.5280000 },
  "vila conceicao":        { lat: -23.4620000, lng: -46.5280000 },
  "vila izabel":           { lat: -23.4660000, lng: -46.5350000 },
  "vila maria":            { lat: -23.4590000, lng: -46.5440000 },
};

const NOMINATIM_HEADERS = { "User-Agent": "PizzariaLaPiacenza/1.0" };

/** Consulta o OSRM para obter distância real de rota (em km) entre a loja e o destino.
 *  Retorna null se a API não responder dentro do timeout. */
async function getRoutingDistance(destLat: number, destLng: number): Promise<number | null> {
  try {
    const url = `http://router.project-osrm.org/route/v1/driving/`
      + `${STORE_LNG},${STORE_LAT};${destLng},${destLat}?overview=false`;
    const resp = await fetch(url, {
      headers: NOMINATIM_HEADERS,
      signal: AbortSignal.timeout(5000),
    });
    if (!resp.ok) return null;
    const data = await resp.json() as { routes?: Array<{ distance: number }> };
    const meters = data.routes?.[0]?.distance;
    if (!meters) return null;
    return meters / 1000;
  } catch {
    return null;
  }
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function lookupBairroTable(address: string): { lat: number; lng: number } | null {
  const addressNorm = normalize(address);

  // First: try exact match for each bairro name in the table
  for (const [bairro, coords] of Object.entries(BAIRROS_GUARULHOS)) {
    if (addressNorm.includes(normalize(bairro))) {
      return coords;
    }
  }
  return null;
}

function extractBairro(address: string): string | null {
  const parts = address.split(",").map(s => s.trim());

  // If 3+ parts separated by comma, 3rd part is likely the bairro
  if (parts.length >= 3) {
    const candidate = parts[2];
    if (candidate && !candidate.match(/\d{5}-?\d{3}/) && candidate.length > 3) {
      return candidate.replace(/guarulhos|são paulo|sp\b/gi, "").trim();
    }
  }

  // Try to extract after house number using regex
  const match = address.match(/,\s*([A-Za-zÀ-ú][A-Za-zÀ-ú\s]+),\s*(Guarulhos|SP)/i);
  if (match?.[1]) {
    const candidate = match[1].trim();
    if (candidate.length > 3) return candidate;
  }

  return null;
}

async function nominatimSearch(
  query: string,
  mustBeNearGuarulhos = false,
): Promise<{ lat: number; lng: number } | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1&countrycodes=br`;
    const resp = await fetch(url, { headers: NOMINATIM_HEADERS });
    if (!resp.ok) return null;
    const data = await resp.json() as Array<{ lat: string; lon: string; type?: string }>;
    if (!data?.[0]) return null;

    const lat = parseFloat(data[0].lat);
    const lng = parseFloat(data[0].lon);

    // Validate the result is actually near Guarulhos (within 20km of the store)
    if (mustBeNearGuarulhos) {
      const d = haversineDistance(STORE_LAT, STORE_LNG, lat, lng);
      if (d > 20) return null;
    }

    return { lat, lng };
  } catch {
    return null;
  }
}

// Returns true if the address string looks like it contains a street (rua, avenida, etc.)
function hasStreetName(address: string): boolean {
  return /\b(rua|r\.|av\.|avenida|al\.|alameda|estrada|travessa|trav\.)\b/i.test(address);
}

export type DeliveryInfo = {
  valid: boolean;
  distanceKm: number;
  fee: number;
  feeText: string;
  message: string;
};

export async function calculateDeliveryFee(address: string): Promise<DeliveryInfo> {
  try {
    let coords: { lat: number; lng: number } | null = null;

    if (hasStreetName(address)) {
      // Address has a street name → try exact geocoding first for precise result
      // Strategy 1a: full address via Nominatim (street-level accuracy)
      coords = await nominatimSearch(`${address}, Guarulhos, SP, Brasil`, true);

      // Strategy 1b: strip house number and try again
      if (!coords) {
        const noNumber = address.replace(/,?\s*\d+[A-Za-z]?\b/g, "").trim();
        coords = await nominatimSearch(`${noNumber}, Guarulhos, SP, Brasil`, true);
      }

      // Strategy 1c: fall back to bairro table
      if (!coords) {
        coords = lookupBairroTable(address);
      }
    } else {
      // No street name → bairro table is faster and more reliable
      // Strategy 2a: bairro table lookup
      coords = lookupBairroTable(address);

      // Strategy 2b: try Nominatim anyway
      if (!coords) {
        coords = await nominatimSearch(`${address}, Guarulhos, SP, Brasil`, true);
      }
    }

    // Strategy 3: extract bairro substring and search
    if (!coords) {
      const bairro = extractBairro(address);
      if (bairro && bairro.length > 2) {
        coords = lookupBairroTable(bairro) ??
          await nominatimSearch(`${bairro}, Guarulhos, SP, Brasil`, true);
      }
    }

    if (!coords) {
      return {
        valid: false,
        distanceKm: 0,
        fee: 0,
        feeText: "R$ 0,00",
        message: "Não consegui localizar o endereço. Pode informar o bairro ou complemento?",
      };
    }

    // Tenta obter distância real de rota via OSRM (mais preciso que haversine)
    const routeKm = await getRoutingDistance(coords.lat, coords.lng);
    return computeFee(coords.lat, coords.lng, routeKm);

  } catch (err) {
    logger.error({ err }, "Error geocoding address");
    return {
      valid: true,
      distanceKm: 2,
      fee: 700,
      feeText: "R$ 7,00",
      message: "Taxa de entrega: R$ 7,00 (estimada)",
    };
  }
}

function computeFee(lat: number, lng: number, routeKm: number | null): DeliveryInfo {
  // Prefere distância real de rota (OSRM); usa haversine como fallback
  const haversine = haversineDistance(STORE_LAT, STORE_LNG, lat, lng);
  const distanceKm = routeKm !== null ? routeKm : haversine;

  if (distanceKm > MAX_DELIVERY_KM) {
    return {
      valid: false,
      distanceKm,
      fee: 0,
      feeText: "R$ 0,00",
      message: `Infelizmente não entregamos nessa região. A distância (${distanceKm.toFixed(1)} km) está fora da nossa área de entrega (máximo 7 km).`,
    };
  }

  const rate = DELIVERY_RATES.find(r => distanceKm <= r.maxKm) ?? DELIVERY_RATES[DELIVERY_RATES.length - 1];
  const fee = rate?.fee ?? 1300;
  const feeText = `R$ ${(fee / 100).toFixed(2).replace(".", ",")}`;

  return {
    valid: true,
    distanceKm,
    fee,
    feeText,
    message: `Taxa de entrega: ${feeText}`,
  };
}

export const STORE_ADDRESS = "Rua Maria Zintl, 207 - Guarulhos - SP";

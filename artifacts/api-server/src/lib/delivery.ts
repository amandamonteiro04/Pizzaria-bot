import { logger } from "./logger";

const STORE_LAT = -23.4628;
const STORE_LNG = -46.5332;

// Tabela exata de taxas por km (em centavos)
const DELIVERY_RATES = [
  { maxKm: 1.0,  fee: 500 },
  { maxKm: 1.5,  fee: 600 },
  { maxKm: 2.0,  fee: 700 },
  { maxKm: 2.5,  fee: 800 },
  { maxKm: 3.0,  fee: 900 },
  { maxKm: 3.5,  fee: 1000 },
  { maxKm: 4.0,  fee: 1100 },
  { maxKm: 4.5,  fee: 1200 },
  { maxKm: 5.0,  fee: 1300 },
];

const MAX_DELIVERY_KM = 5.0;

const NOMINATIM_HEADERS = { "User-Agent": "PizzariaLaPiacenza/1.0" };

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

async function nominatimSearch(query: string): Promise<{ lat: number; lng: number } | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1&countrycodes=br`;
    const resp = await fetch(url, { headers: NOMINATIM_HEADERS });
    if (!resp.ok) return null;
    const data = await resp.json() as Array<{ lat: string; lon: string }>;
    if (data && data.length > 0 && data[0]) {
      return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
    }
    return null;
  } catch {
    return null;
  }
}

function extractBairro(address: string): string | null {
  // Common patterns: "Rua X, 123, Bairro Y, Guarulhos" or "Rua X 123 Bairro Y Guarulhos"
  // Try to find the part after the number that looks like a neighborhood
  const withCommas = address.split(",").map(s => s.trim());
  
  // If 3+ parts separated by comma, 3rd part is likely the bairro
  if (withCommas.length >= 3) {
    const candidate = withCommas[2];
    if (candidate && !candidate.match(/\d{5}-?\d{3}/) && candidate.length > 3) {
      return candidate.replace(/guarulhos|sp|são paulo/gi, "").trim();
    }
  }
  
  // Try to extract after house number
  const match = address.match(/,?\s*([A-Za-zÀ-ú\s]+),?\s*(Guarulhos|SP)/i);
  if (match && match[1]) {
    const candidate = match[1].trim();
    if (candidate.length > 3 && !candidate.match(/^\d/)) {
      return candidate;
    }
  }
  
  return null;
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
    // Strategy 1: full address + Guarulhos
    let coords = await nominatimSearch(`${address}, Guarulhos, SP, Brasil`);

    // Strategy 2: try without number (just street name + bairro + city)
    if (!coords) {
      const noNumber = address.replace(/,?\s*\d+[A-Za-z]?\b/g, "").trim();
      coords = await nominatimSearch(`${noNumber}, Guarulhos, SP, Brasil`);
    }

    // Strategy 3: extract bairro and search by bairro + city
    if (!coords) {
      const bairro = extractBairro(address);
      if (bairro && bairro.length > 2) {
        coords = await nominatimSearch(`${bairro}, Guarulhos, SP, Brasil`);
      }
    }

    // Strategy 4: just "Guarulhos SP" — use city center as approximation (~1km from store)
    if (!coords) {
      coords = await nominatimSearch("Guarulhos, SP, Brasil");
    }

    if (!coords) {
      // Ultimate fallback: use store coords (0km = R$5,00)
      return computeFee(STORE_LAT, STORE_LNG);
    }

    return computeFee(coords.lat, coords.lng);

  } catch (err) {
    logger.error({ err }, "Error geocoding address");
    // Fallback: R$7,00 (2km estimate)
    return {
      valid: true,
      distanceKm: 2,
      fee: 700,
      feeText: "R$ 7,00",
      message: "Taxa de entrega: R$ 7,00 (estimada)",
    };
  }
}

function computeFee(lat: number, lng: number): DeliveryInfo {
  const distanceKm = haversineDistance(STORE_LAT, STORE_LNG, lat, lng);

  if (distanceKm > MAX_DELIVERY_KM) {
    return {
      valid: false,
      distanceKm,
      fee: 0,
      feeText: "R$ 0,00",
      message: `Infelizmente não entregamos nessa região. A distância (${distanceKm.toFixed(1)} km) está fora da nossa área de entrega (máximo 5 km).`,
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

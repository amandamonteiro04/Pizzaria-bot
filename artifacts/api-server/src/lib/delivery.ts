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

export type DeliveryInfo = {
  valid: boolean;
  distanceKm: number;
  fee: number;
  feeText: string;
  message: string;
};

export async function calculateDeliveryFee(address: string): Promise<DeliveryInfo> {
  try {
    const encodedAddress = encodeURIComponent(address + ", Guarulhos, SP, Brasil");
    const url = `https://nominatim.openstreetmap.org/search?q=${encodedAddress}&format=json&limit=1&countrycodes=br`;

    const response = await fetch(url, {
      headers: { "User-Agent": "PizzariaLaPiacenza/1.0" },
    });

    if (!response.ok) {
      throw new Error("Geocoding service unavailable");
    }

    const data = await response.json() as Array<{ lat: string; lon: string }>;

    if (!data || data.length === 0) {
      const encodedFull = encodeURIComponent(address + ", Guarulhos, Brasil");
      const url2 = `https://nominatim.openstreetmap.org/search?q=${encodedFull}&format=json&limit=1&countrycodes=br`;
      const resp2 = await fetch(url2, { headers: { "User-Agent": "PizzariaLaPiacenza/1.0" } });
      const data2 = await resp2.json() as Array<{ lat: string; lon: string }>;
      if (!data2 || data2.length === 0) {
        return {
          valid: false,
          distanceKm: 0,
          fee: 0,
          feeText: "R$ 0,00",
          message: "Não consegui localizar esse endereço. Pode confirmar o endereço completo com rua, número e bairro?",
        };
      }
      return computeFee(parseFloat(data2[0].lat), parseFloat(data2[0].lon));
    }

    return computeFee(parseFloat(data[0].lat), parseFloat(data[0].lon));

  } catch (err) {
    logger.error({ err }, "Error geocoding address");
    // Fallback: taxa padrão de 2km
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

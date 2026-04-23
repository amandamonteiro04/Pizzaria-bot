type StoreConfig = {
  deliveryTime: string;
};

const config: StoreConfig = {
  deliveryTime: "45-60 min",
};

export function getDeliveryTime(): string {
  return config.deliveryTime;
}

export function setDeliveryTime(value: string): void {
  config.deliveryTime = value.trim();
}

export const orderStatuses = [
  "PENDING",
  "PAID",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELED"
] as const;

export const orderStatusLabels: Record<(typeof orderStatuses)[number], string> = {
  PENDING: "Хүлээгдэж байна",
  PAID: "Төлсөн",
  PROCESSING: "Бэлтгэж байна",
  SHIPPED: "Илгээсэн",
  DELIVERED: "Хүргэсэн",
  CANCELED: "Цуцалсан"
};

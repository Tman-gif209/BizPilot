export function formatCurrency(value: number) {
  return (
    "R " +
    Number(value).toLocaleString("en-ZA", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

export function formatPercentage(value: number) {
  return `${Number(value).toFixed(1)}%`;
}

export function formatDate(date: string | Date) {
  return new Date(date).toLocaleDateString("en-ZA", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
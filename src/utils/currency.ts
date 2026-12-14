export function formatCurrency(value: number) {
  return (
    "R " +
    Number(value).toLocaleString("en-ZA", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}
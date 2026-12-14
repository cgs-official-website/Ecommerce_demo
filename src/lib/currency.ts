const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

const inrFormatterPaise = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** Formats an amount as Indian Rupees, e.g. 1299 -> "₹1,299". */
export function formatINR(amount: number, opts?: { paise?: boolean }): string {
  return (opts?.paise ? inrFormatterPaise : inrFormatter).format(amount)
}

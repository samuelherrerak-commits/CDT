/** Precio legible: "Gratis" o "$25" (sin decimales si son .00). Los montos viajan en centavos.
 *  Se formatea con el símbolo delante ("$25") y no como en es-ES ("25 $"), que es lo que se espera en Latinoamérica. */
export function precio(centavos, moneda = 'USD') {
  if (!centavos) return 'Gratis'
  const v = centavos / 100
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: moneda, currencyDisplay: 'narrowSymbol', minimumFractionDigits: Number.isInteger(v) ? 0 : 2 }).format(v)
  } catch { return `${v} ${moneda}` }
}

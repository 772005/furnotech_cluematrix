export interface MaterialRow {
  materialId: number
  materialName: string
  defaultPrice: number
  price: number
  quantity: number
}

export interface LabourRow {
  label: string
  charges: number
}

export interface TaxInfo {
  taxId: number
  name: string
  percentage: number
}

export interface CalculationResult {
  materialTotal: number
  labourTotal: number
  miscellaneousCost: number
  marginCost: number
  subtotal: number
  taxAmount: number
  grandTotal: number
}

export function roundTo(value: number, decimals: number): number {
  return Math.floor(value * Math.pow(10, decimals)) / Math.pow(10, decimals)
}

export function calculateGrandTotal(
  materials: MaterialRow[],
  labours: LabourRow[],
  miscellaneousPercent: number,
  marginPercent: number,
  tax: TaxInfo | null
): CalculationResult {
  const materialTotal = roundTo(
    materials.reduce((sum, m) => sum + m.price * m.quantity, 0),
    2
  )

  const labourTotal = roundTo(
    labours.reduce((sum, l) => sum + (l.charges || 0), 0),
    2
  )

  const baseCost = materialTotal + labourTotal
  const miscellaneousCost = roundTo(baseCost * (miscellaneousPercent / 100), 2)
  const afterMisc = baseCost + miscellaneousCost
  const marginCost = roundTo(afterMisc * (marginPercent / 100), 2)
  const subtotal = roundTo(afterMisc + marginCost, 2)

  const taxAmount = tax ? roundTo(subtotal * (tax.percentage / 100), 2) : 0
  const grandTotal = roundTo(subtotal + taxAmount, 2)

  return {
    materialTotal,
    labourTotal,
    miscellaneousCost,
    marginCost,
    subtotal,
    taxAmount,
    grandTotal,
  }
}

export function calculateFoamPrice(
  densityPrice: number,
  sheetSize1: number,
  sheetSize2: number,
  size1: number,
  size2: number,
  size3: number
): number {
  const sheetRatio = (densityPrice / sheetSize1) / sheetSize2
  const volume = size1 * size2 * size3
  return roundTo(volume * sheetRatio, 2)
}

export function numberToWords(num: number): string {
  if (num === 0) return 'Zero Rupee'

  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen']
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']

  function convertHundreds(n: number): string {
    if (n === 0) return ''
    if (n < 20) return ones[n] + ' '
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + ones[n % 10] : '') + ' '
    return ones[Math.floor(n / 100)] + ' Hundred ' + convertHundreds(n % 100)
  }

  function convertToWords(n: number): string {
    if (n === 0) return ''
    if (n < 100) return convertHundreds(n)
    if (n < 1000) return convertHundreds(n)
    if (n < 100000) return convertToWords(Math.floor(n / 1000)) + 'Thousand ' + convertHundreds(n % 1000)
    if (n < 10000000) return convertToWords(Math.floor(n / 100000)) + 'Lakh ' + convertToWords(n % 100000)
    return convertToWords(Math.floor(n / 10000000)) + 'Crore ' + convertToWords(n % 10000000)
  }

  const rupees = Math.floor(num)
  const paise = Math.round((num - rupees) * 100)

  let result = convertToWords(rupees).trim() + ' Rupee'
  if (paise > 0) {
    result += ' and ' + convertToWords(paise).trim() + ' Paise'
  }

  return result
}

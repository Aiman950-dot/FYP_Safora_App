// Normalize a phone number to E.164 (e.g. "03317711652" -> "+923317711652"),
// which is what Twilio requires. Defaults local numbers to Pakistan (+92);
// override via DEFAULT_COUNTRY_CODE env (digits only, e.g. "1" for US).
const DEFAULT_CC = (process.env.DEFAULT_COUNTRY_CODE || '92').replace(/\D/g, '')

export function normalizePhone(input: string): string {
  if (!input) return input
  const trimmed = input.trim()

  // Already international (+...): keep, stripping any spaces/dashes.
  if (trimmed.startsWith('+')) {
    return '+' + trimmed.slice(1).replace(/\D/g, '')
  }

  const digits = trimmed.replace(/\D/g, '')
  if (!digits) return input

  // 00 prefix = international dialing prefix -> '+'
  if (digits.startsWith('00')) return '+' + digits.slice(2)

  // Local trunk '0' -> replace with country code
  if (digits.startsWith('0')) return '+' + DEFAULT_CC + digits.slice(1)

  // Bare digits already starting with the country code
  if (digits.startsWith(DEFAULT_CC)) return '+' + digits

  // Bare local digits without trunk 0 (e.g. "3317711652")
  return '+' + DEFAULT_CC + digits
}

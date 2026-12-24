import { z } from 'zod'

/** Same rule as the API. */
export const newPassword = z.string().min(8, 'Use at least 8 characters').max(72, 'Use at most 72 characters')
  .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/, 'Include upper and lower case letters, a number and a symbol')

export const PASSWORD_HINT = 'At least 8 characters with upper and lower case, a number and a symbol.'

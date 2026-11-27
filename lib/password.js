import crypto from 'crypto'

export function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(plain, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

export function checkPassword(plain, saved) {
  const [salt, hash] = saved.split(':')
  if (!salt || !hash) return false
  const test = crypto.scryptSync(plain, salt, 64)
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), test)
}

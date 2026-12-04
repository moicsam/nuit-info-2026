export const RSA_PRIME_P =
  6864797660130609714981900799081393217269435300143305409394463459185543183397656052122559640661454554977296311391480858037121987999716643812574028291115057151n;

export const RSA_PRIME_Q =
  531137992816767098689588206552468627329593117727031923199444138200403559860852242739162502265229285668889329486246501015346579337652707239409519978766587351943831270835393219031728127n;

export const RSA_MODULUS = RSA_PRIME_P * RSA_PRIME_Q;
export const RSA_PUBLIC_EXPONENT = 65537n;

export const RSA_CIPHERTEXT =
  2351553283972979188782958006968684989538253707884719599474506204475262513974691419933501702032239771515865745020580837779505713626986216672301746723072369744955233088316709245980457224072989059377658816255094452860140295929516640710584349194643012085663935020927453698821366127513728123335761728075828563734847301559174930656376273997113993n;

export function modularPower(base: bigint, exponent: bigint, modulus: bigint): bigint {
  let result = 1n;
  let factor = base % modulus;
  let power = exponent;
  while (power > 0n) {
    if (power & 1n) {
      result = (result * factor) % modulus;
    }
    factor = (factor * factor) % modulus;
    power >>= 1n;
  }
  return result;
}

export function modularInverse(value: bigint, modulus: bigint): bigint {
  let oldR = value;
  let r = modulus;
  let oldS = 1n;
  let s = 0n;
  while (r !== 0n) {
    const quotient = oldR / r;
    [oldR, r] = [r, oldR - quotient * r];
    [oldS, s] = [s, oldS - quotient * s];
  }
  if (oldR !== 1n) {
    throw new Error('Aucun inverse modulaire pour ces paramètres.');
  }
  return ((oldS % modulus) + modulus) % modulus;
}

export function rsaPlaintext(ciphertext: bigint, prime: bigint): string {
  if (prime <= 1n || RSA_MODULUS % prime !== 0n) {
    throw new Error("Ce nombre n'est pas un facteur de N.");
  }
  const otherPrime = RSA_MODULUS / prime;
  const phi = (prime - 1n) * (otherPrime - 1n);
  const privateExponent = modularInverse(RSA_PUBLIC_EXPONENT, phi);
  const message = modularPower(ciphertext, privateExponent, RSA_MODULUS);
  let hex = message.toString(16);
  if (hex.length % 2 !== 0) {
    hex = `0${hex}`;
  }
  let plaintext = '';
  for (let i = 0; i < hex.length; i += 2) {
    plaintext += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16));
  }
  return plaintext;
}

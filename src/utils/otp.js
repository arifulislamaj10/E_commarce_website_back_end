import crypto from 'crypto';
import bcrypt from 'bcryptjs';

/** Generate a cryptographically-random numeric OTP of the given length. */
export const generateOtp = (length = 6) => {
  let code = '';
  for (let i = 0; i < length; i += 1) code += crypto.randomInt(0, 10);
  return code;
};

export const hashOtp = (code) => bcrypt.hash(code, 10);
export const compareOtp = (code, hash) => bcrypt.compare(code, hash);

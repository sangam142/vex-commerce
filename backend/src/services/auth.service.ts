import { authenticator } from 'otplib';
import { User, UserDoc } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { randomToken, sha256, generateOtp } from '../utils/crypto';
import { bus } from '../events/bus';
import { signTwoFactorToken, verifyAccessToken } from '../utils/jwt';

export async function registerUser(name: string, email: string, password: string, role: 'customer' | 'seller') {
  const existing = await User.findOne({ email });
  if (existing) throw ApiError.conflict('An account with this email already exists');
  const verifyToken = randomToken(24);
  const user = await User.create({
    name, email, password, role,
    emailVerifyTokenHash: sha256(verifyToken),
  });
  bus.emitEvent('user.registered', { userId: String(user._id), email, name, verifyToken });
  return user;
}

export async function verifyEmailToken(token: string): Promise<void> {
  const user = await User.findOne({ emailVerifyTokenHash: sha256(token) }).select('+emailVerifyTokenHash');
  if (!user) throw ApiError.badRequest('Invalid or already-used verification link');
  user.isEmailVerified = true;
  user.emailVerifyTokenHash = undefined;
  await user.save();
}

export async function authenticate(email: string, password: string): Promise<{ user: UserDoc } | { twoFactorToken: string }> {
  const user = await User.findOne({ email }).select('+password +sessions +twoFactorSecret');
  if (!user || !(await user.comparePassword(password))) throw ApiError.unauthorized('Invalid email or password');
  if (!user.isActive || user.deletedAt) throw ApiError.forbidden('This account has been deactivated');
  if (user.twoFactorEnabled) return { twoFactorToken: signTwoFactorToken(String(user._id)) };
  return { user };
}

export async function completeTwoFactor(tempToken: string, code: string): Promise<UserDoc> {
  let payload;
  try { payload = verifyAccessToken(tempToken); } catch { throw ApiError.unauthorized('2FA session expired'); }
  if (payload.type !== 'twofactor') throw ApiError.unauthorized();
  const user = await User.findById(payload.sub).select('+sessions +twoFactorSecret');
  if (!user || !user.twoFactorSecret) throw ApiError.unauthorized();
  if (!authenticator.verify({ token: code, secret: user.twoFactorSecret })) {
    throw ApiError.unauthorized('Invalid authenticator code');
  }
  return user;
}

export async function startTwoFactorSetup(user: UserDoc) {
  const secret = authenticator.generateSecret();
  await User.findByIdAndUpdate(user._id, { twoFactorSecret: secret });
  return {
    secret,
    otpauthUrl: authenticator.keyuri(user.email, 'VEX Marketplace', secret),
  };
}

export async function enableTwoFactor(userId: string, code: string): Promise<void> {
  const user = await User.findById(userId).select('+twoFactorSecret');
  if (!user?.twoFactorSecret) throw ApiError.badRequest('Start 2FA setup first');
  if (!authenticator.verify({ token: code, secret: user.twoFactorSecret })) throw ApiError.badRequest('Invalid code, try again');
  user.twoFactorEnabled = true;
  await user.save();
}

export async function requestPasswordReset(email: string): Promise<string | null> {
  const user = await User.findOne({ email });
  if (!user) return null; // do not leak account existence
  const otp = generateOtp();
  user.passwordResetOtpHash = sha256(otp);
  user.passwordResetExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
  user.passwordResetAttempts = 0;
  await user.save();
  return otp;
}

export async function resetPassword(email: string, otp: string, newPassword: string): Promise<void> {
  const user = await User.findOne({ email }).select('+passwordResetOtpHash +sessions +password');
  if (!user || !user.passwordResetOtpHash || !user.passwordResetExpiresAt) throw ApiError.badRequest('No reset request found');
  if (user.passwordResetExpiresAt < new Date()) throw ApiError.badRequest('OTP has expired, request a new one');
  if (user.passwordResetAttempts >= 5) throw ApiError.tooMany('Too many wrong attempts, request a new OTP');
  if (user.passwordResetOtpHash !== sha256(otp)) {
    user.passwordResetAttempts += 1;
    await user.save();
    throw ApiError.badRequest('Incorrect OTP');
  }
  user.password = newPassword;
  user.passwordResetOtpHash = undefined;
  user.passwordResetExpiresAt = undefined;
  user.sessions.splice(0, user.sessions.length); // revoke all sessions
  await user.save();
}

import mongoose, { Schema, Types, HydratedDocument, Model } from 'mongoose';
import bcrypt from 'bcryptjs';
import { Role, ROLES } from '../types/rbac';

export interface ISession {
  _id: Types.ObjectId;
  refreshTokenHash: string;
  userAgent: string;
  ip: string;
  createdAt: Date;
  lastUsedAt: Date;
}

export type OAuthProvider = 'google' | 'github';

export interface IOAuthAccount {
  provider: OAuthProvider;
  providerId: string;
  linkedAt: Date;
}

export interface IUser {
  name: string;
  email: string;
  password?: string;
  role: Role;
  avatar?: string;
  oauthAccounts: Types.DocumentArray<IOAuthAccount>;
  isEmailVerified: boolean;
  emailVerifyTokenHash?: string;
  passwordResetOtpHash?: string;
  passwordResetExpiresAt?: Date;
  passwordResetAttempts: number;
  twoFactorEnabled: boolean;
  twoFactorSecret?: string;
  sessions: Types.DocumentArray<ISession>;
  isActive: boolean;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserMethods {
  comparePassword(candidate: string): Promise<boolean>;
}

export type UserDoc = HydratedDocument<IUser, IUserMethods>;
type UserModel = Model<IUser, Record<string, never>, IUserMethods>;

const sessionSchema = new Schema<ISession>(
  {
    refreshTokenHash: { type: String, required: true },
    userAgent: { type: String, default: 'unknown' },
    ip: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now },
    lastUsedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const oauthAccountSchema = new Schema<IOAuthAccount>(
  {
    provider: { type: String, enum: ['google', 'github'], required: true },
    providerId: { type: String, required: true },
    linkedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const userSchema = new Schema<IUser, UserModel, IUserMethods>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, index: true },
    // Password is optional for accounts created via social login; required otherwise.
    password: {
      type: String,
      select: false,
      required: function (this: IUser) { return !this.oauthAccounts || this.oauthAccounts.length === 0; },
    },
    role: { type: String, enum: ROLES, default: 'customer' },
    avatar: String,
    oauthAccounts: { type: [oauthAccountSchema], default: [] },
    isEmailVerified: { type: Boolean, default: false },
    emailVerifyTokenHash: { type: String, select: false },
    passwordResetOtpHash: { type: String, select: false },
    passwordResetExpiresAt: Date,
    passwordResetAttempts: { type: Number, default: 0 },
    twoFactorEnabled: { type: Boolean, default: false },
    twoFactorSecret: { type: String, select: false },
    sessions: { type: [sessionSchema], default: [], select: false },
    isActive: { type: Boolean, default: true },
    deletedAt: Date,
  },
  { timestamps: true }
);

// Fast lookup when resolving a returning OAuth user.
userSchema.index({ 'oauthAccounts.provider': 1, 'oauthAccounts.providerId': 1 });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.comparePassword = function (candidate: string) {
  // OAuth-only accounts have no password and can never match a password login.
  if (!this.password) return Promise.resolve(false);
  return bcrypt.compare(candidate, this.password);
};

userSchema.set('toJSON', {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  transform: (_doc, ret: any) => {
    delete ret.password;
    delete ret.sessions;
    delete ret.twoFactorSecret;
    delete ret.emailVerifyTokenHash;
    delete ret.passwordResetOtpHash;
    return ret;
  },
});

export const User = mongoose.model<IUser, UserModel>('User', userSchema);

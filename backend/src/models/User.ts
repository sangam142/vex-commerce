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

export interface IUser {
  name: string;
  email: string;
  password: string;
  role: Role;
  avatar?: string;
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

const userSchema = new Schema<IUser, UserModel, IUserMethods>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, index: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: 'customer' },
    avatar: String,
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

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.comparePassword = function (candidate: string) {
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

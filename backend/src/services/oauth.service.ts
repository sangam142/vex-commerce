import { User, UserDoc, OAuthProvider } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { env } from '../config/env';
import { logger } from '../config/logger';

/** A provider profile normalized to the fields we care about. */
export interface OAuthProfile {
  providerId: string;
  email: string;
  name: string;
  avatar?: string;
  emailVerified: boolean;
}

interface ProviderConfig {
  clientId: string;
  clientSecret: string;
  authorizeUrl: string;
  tokenUrl: string;
  scope: string;
  /** Extra params appended to the authorize URL (e.g. Google's offline access hints). */
  authorizeParams?: Record<string, string>;
  fetchProfile: (accessToken: string) => Promise<OAuthProfile>;
}

const providers: Record<OAuthProvider, () => ProviderConfig> = {
  google: () => ({
    clientId: env.oauth.google.clientId,
    clientSecret: env.oauth.google.clientSecret,
    authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    scope: 'openid email profile',
    authorizeParams: { access_type: 'online', prompt: 'select_account' },
    async fetchProfile(accessToken) {
      const res = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw ApiError.badGateway('Failed to fetch Google profile');
      const p = (await res.json()) as { sub: string; email?: string; email_verified?: boolean; name?: string; picture?: string };
      if (!p.email) throw ApiError.badRequest('Google account has no email address');
      return {
        providerId: p.sub,
        email: p.email.toLowerCase(),
        name: p.name || p.email.split('@')[0],
        avatar: p.picture,
        emailVerified: p.email_verified !== false,
      };
    },
  }),
  github: () => ({
    clientId: env.oauth.github.clientId,
    clientSecret: env.oauth.github.clientSecret,
    authorizeUrl: 'https://github.com/login/oauth/authorize',
    tokenUrl: 'https://github.com/login/oauth/access_token',
    scope: 'read:user user:email',
    async fetchProfile(accessToken) {
      const headers = { Authorization: `Bearer ${accessToken}`, Accept: 'application/vnd.github+json', 'User-Agent': 'vex-commerce' };
      const userRes = await fetch('https://api.github.com/user', { headers });
      if (!userRes.ok) throw ApiError.badGateway('Failed to fetch GitHub profile');
      const u = (await userRes.json()) as { id: number; login: string; name?: string; avatar_url?: string; email?: string };

      // GitHub omits the email from /user unless it's public — resolve the primary verified one.
      let email = u.email;
      let emailVerified = false;
      const emailRes = await fetch('https://api.github.com/user/emails', { headers });
      if (emailRes.ok) {
        const emails = (await emailRes.json()) as { email: string; primary: boolean; verified: boolean }[];
        const primary = emails.find((e) => e.primary && e.verified) || emails.find((e) => e.verified);
        if (primary) { email = primary.email; emailVerified = true; }
      }
      if (!email) throw ApiError.badRequest('No verified email is available from GitHub');
      return {
        providerId: String(u.id),
        email: email.toLowerCase(),
        name: u.name || u.login,
        avatar: u.avatar_url,
        emailVerified,
      };
    },
  }),
};

export function isProvider(value: string): value is OAuthProvider {
  return value === 'google' || value === 'github';
}

/** Providers with credentials configured — drives which social buttons the UI shows. */
export function enabledProviders(): Record<OAuthProvider, boolean> {
  return {
    google: Boolean(env.oauth.google.clientId && env.oauth.google.clientSecret),
    github: Boolean(env.oauth.github.clientId && env.oauth.github.clientSecret),
  };
}

function configFor(provider: OAuthProvider): ProviderConfig {
  const cfg = providers[provider]();
  if (!cfg.clientId || !cfg.clientSecret) {
    throw ApiError.badRequest(`${provider} sign-in is not configured on this server`);
  }
  return cfg;
}

export const callbackUrl = (provider: OAuthProvider) => `${env.serverUrl}/api/v1/auth/oauth/${provider}/callback`;

/** Builds the provider's consent-screen URL the browser is redirected to. */
export function buildAuthorizeUrl(provider: OAuthProvider, state: string): string {
  const cfg = configFor(provider);
  const params = new URLSearchParams({
    client_id: cfg.clientId,
    redirect_uri: callbackUrl(provider),
    response_type: 'code',
    scope: cfg.scope,
    state,
    ...cfg.authorizeParams,
  });
  return `${cfg.authorizeUrl}?${params.toString()}`;
}

/** Exchanges the authorization code for an access token, then fetches the profile. */
export async function exchangeCodeForProfile(provider: OAuthProvider, code: string): Promise<OAuthProfile> {
  const cfg = configFor(provider);
  const body = new URLSearchParams({
    client_id: cfg.clientId,
    client_secret: cfg.clientSecret,
    code,
    redirect_uri: callbackUrl(provider),
    grant_type: 'authorization_code',
  });
  const res = await fetch(cfg.tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body,
  });
  if (!res.ok) {
    logger.warn(`${provider} token exchange failed with status ${res.status}`);
    throw ApiError.badGateway(`${provider} rejected the sign-in attempt`);
  }
  const token = (await res.json()) as { access_token?: string; error?: string };
  if (!token.access_token) throw ApiError.badGateway(`${provider} did not return an access token`);
  return cfg.fetchProfile(token.access_token);
}

/**
 * Resolves the profile to a VEX user: reuse the linked account, link to an existing
 * email, or create a fresh customer. Returns the user and whether it was just created.
 */
export async function findOrCreateOAuthUser(provider: OAuthProvider, profile: OAuthProfile): Promise<{ user: UserDoc; created: boolean }> {
  // 1. Already linked — the fast, common path.
  const linked = await User.findOne({ 'oauthAccounts.provider': provider, 'oauthAccounts.providerId': profile.providerId }).select('+sessions');
  if (linked) {
    if (!linked.isActive || linked.deletedAt) throw ApiError.forbidden('This account has been deactivated');
    return { user: linked, created: false };
  }

  // 2. Same email exists — link the provider to it. Only trust a provider-verified email
  //    so a third party can't hijack an account by claiming its address.
  const byEmail = await User.findOne({ email: profile.email }).select('+sessions');
  if (byEmail) {
    if (!byEmail.isActive || byEmail.deletedAt) throw ApiError.forbidden('This account has been deactivated');
    if (!profile.emailVerified) throw ApiError.conflict('An account with this email exists. Sign in with your password to link social login.');
    byEmail.oauthAccounts.push({ provider, providerId: profile.providerId, linkedAt: new Date() });
    if (!byEmail.avatar && profile.avatar) byEmail.avatar = profile.avatar;
    byEmail.isEmailVerified = true;
    await byEmail.save();
    return { user: byEmail, created: false };
  }

  // 3. Brand-new user — passwordless, email pre-verified by the provider.
  const user = await User.create({
    name: profile.name,
    email: profile.email,
    role: 'customer',
    avatar: profile.avatar,
    isEmailVerified: profile.emailVerified,
    oauthAccounts: [{ provider, providerId: profile.providerId, linkedAt: new Date() }],
  });
  return { user, created: true };
}

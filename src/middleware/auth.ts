import type { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { profiles, walletTransactions, notifications } from '../db/schema.ts';
import { isInitialAdminEmail, verifySessionToken } from '../server/security.ts';

export interface SafeProfile {
  id: number;
  uid: string;
  fullName: string;
  email: string;
  role: string;
  phone: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  verificationStatus: string;
  demoWalletBalance: number;
  isDemo: boolean;
  isSuspended: boolean;
  createdAt: Date;
}

export interface AuthRequest extends Request {
  profile?: SafeProfile;
}

export function toSafeProfile(row: typeof profiles.$inferSelect): SafeProfile {
  return {
    id: row.id,
    uid: row.uid,
    fullName: row.fullName,
    email: row.email,
    role: row.role,
    phone: row.phone,
    emergencyContactName: row.emergencyContactName,
    emergencyContactPhone: row.emergencyContactPhone,
    verificationStatus: row.verificationStatus,
    demoWalletBalance: row.demoWalletBalance,
    isDemo: row.isDemo,
    isSuspended: row.isSuspended,
    createdAt: row.createdAt,
  };
}

async function resolveProfileFromToken(token: string): Promise<SafeProfile | null> {
  if (token.startsWith('duo.')) {
    const payload = verifySessionToken(token);
    if (!payload) return null;
    const rows = await db.select().from(profiles).where(eq(profiles.id, payload.profileId));
    const user = rows[0];
    if (!user || user.uid !== payload.uid) return null;
    return toSafeProfile(user);
  }

  // Otherwise verify Firebase ID token
  const decoded = await adminAuth.verifyIdToken(token);
  const email = (decoded.email ?? '').trim().toLowerCase();
  if (!email) return null;

  const fullName = decoded.name?.trim() || email.split('@')[0] || 'DUO Traveller';
  const defaultRole = isInitialAdminEmail(email) ? 'admin' : 'user';

  // Check if profile already exists by uid or email
  const existingByUid = await db.select().from(profiles).where(eq(profiles.uid, decoded.uid));
  if (existingByUid[0]) {
    if (defaultRole === 'admin' && existingByUid[0].role !== 'admin') {
      const updated = await db
        .update(profiles)
        .set({ role: 'admin', updatedAt: new Date() })
        .where(eq(profiles.id, existingByUid[0].id))
        .returning();
      return toSafeProfile(updated[0]);
    }
    return toSafeProfile(existingByUid[0]);
  }

  const existingByEmail = await db.select().from(profiles).where(eq(profiles.email, email));
  if (existingByEmail[0]) {
    const updated = await db
      .update(profiles)
      .set({
        uid: decoded.uid,
        role: defaultRole === 'admin' ? 'admin' : existingByEmail[0].role,
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, existingByEmail[0].id))
      .returning();
    return toSafeProfile(updated[0]);
  }

  const inserted = await db
    .insert(profiles)
    .values({
      uid: decoded.uid,
      fullName,
      email,
      role: defaultRole,
      demoWalletBalance: 2500,
      verificationStatus: 'verified_prototype',
    })
    .onConflictDoUpdate({
      target: profiles.uid,
      set: { email, updatedAt: new Date() },
    })
    .returning();

  const created = inserted[0];
  await db.insert(walletTransactions).values({
    userId: created.id,
    type: 'credit',
    amount: 2500,
    description: 'Welcome demo balance (Academic prototype only)',
    isDemoOnly: true,
  });
  await db.insert(notifications).values({
    userId: created.id,
    title: 'Welcome to DUO',
    message: "Your DUO account is ready. Don't Travel Alone. Share the Journey.",
    type: 'info',
  });

  return toSafeProfile(created);
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token is missing.' });
    return;
  }

  try {
    const profile = await resolveProfileFromToken(token);
    if (!profile) {
      res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
      return;
    }
    if (profile.isSuspended) {
      res.status(403).json({ error: 'This account has been suspended by an administrator.' });
      return;
    }
    req.profile = profile;
    next();
  } catch (error) {
    console.error('Authentication verification failed:', error);
    res.status(401).json({ error: 'Session verification failed. Please sign in again.' });
  }
};

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token) {
      try {
        const profile = await resolveProfileFromToken(token);
        if (profile && !profile.isSuspended) {
          req.profile = profile;
        }
      } catch {
        // Public route proceeds anonymously
      }
    }
  }
  next();
};

export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): void => {
  if (!req.profile || req.profile.role !== 'admin') {
    res.status(403).json({ error: 'Admin access required for this action.' });
    return;
  }
  next();
};

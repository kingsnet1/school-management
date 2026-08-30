import { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import { db, User, UserRole } from './db';

// Simple lightweight session store (token -> { userId, expiresAt })
const sessionStore = new Map<string, { userId: string; expiresAt: number }>();

export interface AuthenticatedRequest extends Request {
  user?: User;
  schoolId?: string | null;
}

export function createSession(userId: string): string {
  const token = 'ghsms_' + crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 days
  sessionStore.set(token, { userId, expiresAt });
  return token;
}

export function removeSession(token: string): void {
  sessionStore.delete(token);
}

export function authenticate(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  let token: string | undefined;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  } else if (req.headers['x-session-token']) {
    token = req.headers['x-session-token'] as string;
  }

  if (!token) {
    // Check if fallback header exists for rapid role switching/testing
    const fallbackUserId = req.headers['x-user-id'] as string;
    if (fallbackUserId) {
      const user = db.users.find((u) => u.id === fallbackUserId);
      if (user && user.status === 'active') {
        req.user = user;
        req.schoolId = user.schoolId;
        return next();
      }
    }
    return res.status(401).json({ error: 'Authentication required. Please log in.' });
  }

  const session = sessionStore.get(token);
  if (!session || session.expiresAt < Date.now()) {
    if (session) sessionStore.delete(token);
    return res.status(401).json({ error: 'Session expired. Please log in again.' });
  }

  const user = db.users.find((u) => u.id === session.userId);
  if (!user || user.status !== 'active') {
    return res.status(401).json({ error: 'User account is inactive or disabled.' });
  }

  req.user = user;
  req.schoolId = user.schoolId;
  next();
}

// Check role permissions
export function requireRoles(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized. Please login.' });
    }

    if (req.user.role === 'super_admin') {
      return next(); // Super admin has global bypass
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access Denied. Your role (${req.user.role}) is not authorized to perform this operation.`,
      });
    }

    next();
  };
}

// Tenant verification helper
export function verifySchoolAccess(req: AuthenticatedRequest, targetSchoolId: string): boolean {
  if (!req.user) return false;
  if (req.user.role === 'super_admin') return true;
  return req.user.schoolId === targetSchoolId;
}

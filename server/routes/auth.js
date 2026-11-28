import express from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../db/database.js';
import { auditLogger } from '../services/auditLogger.js';

export const authRouter = express.Router();
export const JWT_SECRET = process.env.JWT_SECRET || 'ahs-super-secret-jwt-key-2026';

export function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token missing' });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token' });
    req.user = decoded;
    next();
  });
}

export function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied. Role '${req.user?.role}' is not authorized for this resource. Required: ${allowedRoles.join(', ')}`,
      });
    }
    next();
  };
}

// Standard Login
authRouter.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password required' });
  }

  const user = db.findUserByEmail(email);
  if (!user || user.passwordHash !== password) {
    return res.status(401).json({ error: 'Invalid medical credentials' });
  }

  const { passwordHash, ...userProfile } = user;
  const token = jwt.sign(userProfile, JWT_SECRET, { expiresIn: '12h' });

  auditLogger.log(
    { userID: user.userID, name: user.name, role: user.role },
    'USER_AUTHENTICATED',
    { email: user.email, role: user.role }
  );

  res.json({ token, user: userProfile });
});

// Demo 1-Click Login for each role
authRouter.get('/demo-login/:role', (req, res) => {
  const { role } = req.params;
  const roleEmailMap = {
    Patient: 'patient@ahs.med',
    Doctor: 'doctor@ahs.med',
    Nurse: 'nurse@ahs.med',
    ClinicalStaff: 'staff@ahs.med',
    CSSDManager: 'cssd@ahs.med',
    SystemAdmin: 'admin@ahs.med',
  };

  const email = roleEmailMap[role];
  if (!email) {
    return res.status(400).json({ error: `Unknown demo role '${role}'` });
  }

  const user = db.findUserByEmail(email);
  if (!user) {
    return res.status(404).json({ error: `Demo user for role '${role}' not found in database.` });
  }

  const { passwordHash, ...userProfile } = user;
  const token = jwt.sign(userProfile, JWT_SECRET, { expiresIn: '12h' });

  auditLogger.log(
    { userID: user.userID, name: user.name, role: user.role },
    'DEMO_ROLE_AUTHENTICATED',
    { role, email }
  );

  res.json({ token, user: userProfile });
});

// Current User Session
authRouter.get('/me', authenticateToken, (req, res) => {
  const user = db.findUserById(req.user.userID);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const { passwordHash, ...userProfile } = user;
  res.json({ user: userProfile });
});

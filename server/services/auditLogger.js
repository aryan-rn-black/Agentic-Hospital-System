import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const AUDIT_FILE = path.join(__dirname, '../data/audit_log.json');

const GENESIS_HASH = '0000000000000000000000000000000000000000000000000000000000000000';

class AuditLogger {
  constructor() {
    this.logs = [];
    this.ensureDirectory();
    this.loadLogs();
  }

  ensureDirectory() {
    const dir = path.dirname(AUDIT_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  loadLogs() {
    try {
      if (fs.existsSync(AUDIT_FILE)) {
        const raw = fs.readFileSync(AUDIT_FILE, 'utf-8');
        this.logs = JSON.parse(raw);
      } else {
        this.logs = [];
        this.initializeGenesis();
      }
    } catch (err) {
      console.error('[AuditLogger] Error loading logs, initializing new chain:', err.message);
      this.logs = [];
      this.initializeGenesis();
    }
  }

  saveLogs() {
    try {
      fs.writeFileSync(AUDIT_FILE, JSON.stringify(this.logs, null, 2), 'utf-8');
    } catch (err) {
      console.error('[AuditLogger] Error writing audit log file:', err.message);
    }
  }

  computeHash(entryIndex, timestamp, actor, action, details, prevHash) {
    const payload = `${entryIndex}|${timestamp}|${JSON.stringify(actor)}|${action}|${JSON.stringify(details)}|${prevHash}`;
    return crypto.createHash('sha256').update(payload).digest('hex');
  }

  initializeGenesis() {
    const timestamp = '2026-11-16T00:00:00.000Z';
    const actor = { userID: 'SYSTEM', name: 'AHS Genesis Core', role: 'System' };
    const action = 'CHAIN_INITIALIZED';
    const details = { note: 'AHS Tamper-Proof Cryptographic Audit Ledger Initialized' };
    const prevHash = GENESIS_HASH;
    const currentHash = this.computeHash(0, timestamp, actor, action, details, prevHash);

    const genesisEntry = {
      entryIndex: 0,
      timestamp,
      actor,
      action,
      details,
      prevHash,
      currentHash,
      tamperProofValid: true,
    };

    this.logs = [genesisEntry];
    this.saveLogs();
  }

  log(actor, action, details) {
    const entryIndex = this.logs.length;
    const timestamp = new Date().toISOString();
    const prevHash = this.logs.length > 0 ? this.logs[this.logs.length - 1].currentHash : GENESIS_HASH;
    const currentHash = this.computeHash(entryIndex, timestamp, actor, action, details, prevHash);

    const entry = {
      entryIndex,
      timestamp,
      actor,
      action,
      details,
      prevHash,
      currentHash,
      tamperProofValid: true,
    };

    this.logs.push(entry);
    this.saveLogs();
    return entry;
  }

  getLogs(limit = 100, filterAction = null) {
    let result = [...this.logs].reverse();
    if (filterAction && filterAction !== 'ALL') {
      result = result.filter(item => item.action === filterAction || item.action.includes(filterAction));
    }
    return result.slice(0, limit);
  }

  verifyChain() {
    if (this.logs.length === 0) {
      return { valid: true, count: 0, message: 'Chain is empty' };
    }

    for (let i = 0; i < this.logs.length; i++) {
      const entry = this.logs[i];

      // Check index
      if (entry.entryIndex !== i) {
        return {
          valid: false,
          brokenAt: i,
          reason: `Index mismatch at position ${i}: expected ${i}, found ${entry.entryIndex}`,
        };
      }

      // Check prevHash
      const expectedPrev = i === 0 ? GENESIS_HASH : this.logs[i - 1].currentHash;
      if (entry.prevHash !== expectedPrev) {
        return {
          valid: false,
          brokenAt: i,
          reason: `Broken hash chain at entry #${i}: prevHash does not match prior currentHash.`,
        };
      }

      // Recompute currentHash
      const recomputedHash = this.computeHash(
        entry.entryIndex,
        entry.timestamp,
        entry.actor,
        entry.action,
        entry.details,
        entry.prevHash
      );

      if (recomputedHash !== entry.currentHash) {
        return {
          valid: false,
          brokenAt: i,
          reason: `Tampering detected at entry #${i}: recomputed hash ${recomputedHash} does not match stored hash ${entry.currentHash}!`,
        };
      }
    }

    return {
      valid: true,
      count: this.logs.length,
      latestHash: this.logs[this.logs.length - 1].currentHash,
      message: `Audit ledger verified intact across all ${this.logs.length} immutable records.`,
    };
  }
}

export const auditLogger = new AuditLogger();

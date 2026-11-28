import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  SEED_USERS,
  SEED_PATIENT_RECORDS,
  SEED_DIAGNOSTIC_DRAFTS,
  SEED_PRESCRIPTIONS,
  SEED_APPOINTMENTS,
  SEED_BEDS,
  SEED_SURGICAL_INVENTORY,
  SEED_SUPPLY_REFILL_ORDERS,
  SEED_MAINTENANCE_SCHEDULE,
  SEED_ATTENDANCE,
  SEED_LEAVE_APPLICATIONS,
  SEED_AGENTS,
} from './seedData.js';
import { auditLogger } from '../services/auditLogger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_FILE = path.join(__dirname, '../data/ahs_db.json');

class Database {
  constructor() {
    this.data = {
      users: [],
      patientRecords: [],
      diagnosticDrafts: [],
      prescriptions: [],
      appointments: [],
      beds: [],
      surgicalInventory: [],
      supplyRefillOrders: [],
      maintenanceSchedule: [],
      attendance: [],
      leaveApplications: [],
      agents: [],
      doctorAllotments: [],
    };
    this.ensureDirectory();
    this.loadDatabase();
  }

  ensureDirectory() {
    const dir = path.dirname(DB_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  loadDatabase() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(raw);
        if (!this.data.doctorAllotments) this.data.doctorAllotments = [];
        // If users in existing DB lacks expanded doctors, re-seed users
        if (!this.data.users || this.data.users.length < 10) {
          this.data.users = JSON.parse(JSON.stringify(SEED_USERS));
          this.saveDatabase();
        }
        console.log('[Database] Loaded existing database records successfully.');
      } else {
        console.log('[Database] Initializing fresh database with clinical seed data...');
        this.seedInitialData();
      }
    } catch (err) {
      console.error('[Database] Error loading database file, re-seeding:', err.message);
      this.seedInitialData();
    }
  }

  seedInitialData() {
    this.data = {
      users: JSON.parse(JSON.stringify(SEED_USERS)),
      patientRecords: JSON.parse(JSON.stringify(SEED_PATIENT_RECORDS)),
      diagnosticDrafts: JSON.parse(JSON.stringify(SEED_DIAGNOSTIC_DRAFTS)),
      prescriptions: JSON.parse(JSON.stringify(SEED_PRESCRIPTIONS)),
      appointments: JSON.parse(JSON.stringify(SEED_APPOINTMENTS)),
      beds: JSON.parse(JSON.stringify(SEED_BEDS)),
      surgicalInventory: JSON.parse(JSON.stringify(SEED_SURGICAL_INVENTORY)),
      supplyRefillOrders: JSON.parse(JSON.stringify(SEED_SUPPLY_REFILL_ORDERS)),
      maintenanceSchedule: JSON.parse(JSON.stringify(SEED_MAINTENANCE_SCHEDULE)),
      attendance: JSON.parse(JSON.stringify(SEED_ATTENDANCE)),
      leaveApplications: JSON.parse(JSON.stringify(SEED_LEAVE_APPLICATIONS)),
      agents: JSON.parse(JSON.stringify(SEED_AGENTS)),
    };
    this.saveDatabase();

    auditLogger.log(
      { userID: 'SYSTEM', name: 'Database Seed Engine', role: 'System' },
      'DATABASE_SEEDED',
      {
        usersCount: this.data.users.length,
        bedsCount: this.data.beds.length,
        inventoryCount: this.data.surgicalInventory.length,
        draftsCount: this.data.diagnosticDrafts.length,
      }
    );
  }

  saveDatabase() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      console.error('[Database] Failed writing database to disk:', err.message);
    }
  }

  // --- Users & Roles ---
  findUserByEmail(email) {
    return this.data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  findUserById(userID) {
    return this.data.users.find(u => u.userID === userID);
  }

  getAllUsers() {
    return this.data.users.map(({ passwordHash, ...rest }) => rest);
  }

  createUser(userObj) {
    this.data.users.push(userObj);
    this.saveDatabase();
    return userObj;
  }

  updateUser(userID, updates) {
    const idx = this.data.users.findIndex(u => u.userID === userID);
    if (idx !== -1) {
      this.data.users[idx] = { ...this.data.users[idx], ...updates };
      this.saveDatabase();
      return this.data.users[idx];
    }
    return null;
  }

  // --- Patients & EHR ---
  getPatientRecord(patientID) {
    return this.data.patientRecords.find(r => r.patientID === patientID);
  }

  getAllPatientRecords() {
    return this.data.patientRecords;
  }

  updatePatientRecord(recordID, updates) {
    const idx = this.data.patientRecords.findIndex(r => r.recordID === recordID);
    if (idx !== -1) {
      this.data.patientRecords[idx] = {
        ...this.data.patientRecords[idx],
        ...updates,
        lastUpdated: new Date().toISOString(),
      };
      this.saveDatabase();
      return this.data.patientRecords[idx];
    }
    return null;
  }

  // --- Diagnostic Drafts (Human-in-the-loop) ---
  getAllDiagnosticDrafts() {
    return this.data.diagnosticDrafts;
  }

  getDiagnosticDraft(draftID) {
    return this.data.diagnosticDrafts.find(d => d.draftID === draftID);
  }

  addDiagnosticDraft(draft) {
    this.data.diagnosticDrafts.unshift(draft);
    this.saveDatabase();
    return draft;
  }

  updateDiagnosticDraft(draftID, updates) {
    const idx = this.data.diagnosticDrafts.findIndex(d => d.draftID === draftID);
    if (idx !== -1) {
      this.data.diagnosticDrafts[idx] = { ...this.data.diagnosticDrafts[idx], ...updates };
      this.saveDatabase();
      return this.data.diagnosticDrafts[idx];
    }
    return null;
  }

  // --- Prescriptions ---
  getAllPrescriptions() {
    return this.data.prescriptions;
  }

  getPatientPrescriptions(patientID) {
    return this.data.prescriptions.filter(p => p.patientID === patientID);
  }

  addPrescription(prescription) {
    this.data.prescriptions.unshift(prescription);
    this.saveDatabase();
    return prescription;
  }

  updatePrescription(prescriptionID, updates) {
    const idx = this.data.prescriptions.findIndex(p => p.prescriptionID === prescriptionID);
    if (idx !== -1) {
      this.data.prescriptions[idx] = { ...this.data.prescriptions[idx], ...updates };
      this.saveDatabase();
      return this.data.prescriptions[idx];
    }
    return null;
  }

  // --- Appointments ---
  getAllAppointments() {
    return this.data.appointments;
  }

  getPatientAppointments(patientID) {
    return this.data.appointments.filter(a => a.patientID === patientID);
  }

  addAppointment(appointment) {
    this.data.appointments.unshift(appointment);
    this.saveDatabase();
    return appointment;
  }

  updateAppointment(appointmentID, updates) {
    const idx = this.data.appointments.findIndex(a => a.appointmentID === appointmentID);
    if (idx !== -1) {
      this.data.appointments[idx] = { ...this.data.appointments[idx], ...updates };
      this.saveDatabase();
      return this.data.appointments[idx];
    }
    return null;
  }

  // --- Beds (Dynamic Ward Matrix) ---
  getAllBeds() {
    return this.data.beds;
  }

  getBedById(bedID) {
    return this.data.beds.find(b => b.bedID === bedID);
  }

  updateBed(bedID, updates) {
    const idx = this.data.beds.findIndex(b => b.bedID === bedID);
    if (idx !== -1) {
      this.data.beds[idx] = { ...this.data.beds[idx], ...updates };
      this.saveDatabase();
      return this.data.beds[idx];
    }
    return null;
  }

  // --- Surgical Inventory & RFID Trays ---
  getAllInventory() {
    return this.data.surgicalInventory;
  }

  getInventoryItem(itemID) {
    return this.data.surgicalInventory.find(i => i.itemID === itemID);
  }

  updateInventoryItem(itemID, updates) {
    const idx = this.data.surgicalInventory.findIndex(i => i.itemID === itemID);
    if (idx !== -1) {
      this.data.surgicalInventory[idx] = { ...this.data.surgicalInventory[idx], ...updates };
      this.saveDatabase();
      return this.data.surgicalInventory[idx];
    }
    return null;
  }

  // --- Supply Refill Orders ---
  getAllRefillOrders() {
    return this.data.supplyRefillOrders;
  }

  addRefillOrder(order) {
    this.data.supplyRefillOrders.unshift(order);
    this.saveDatabase();
    return order;
  }

  updateRefillOrder(orderID, updates) {
    const idx = this.data.supplyRefillOrders.findIndex(o => o.orderID === orderID);
    if (idx !== -1) {
      this.data.supplyRefillOrders[idx] = { ...this.data.supplyRefillOrders[idx], ...updates };
      this.saveDatabase();
      return this.data.supplyRefillOrders[idx];
    }
    return null;
  }

  // --- Maintenance Schedule ---
  getMaintenanceSchedule() {
    return this.data.maintenanceSchedule;
  }

  updateMaintenanceItem(scheduleID, updates) {
    const idx = this.data.maintenanceSchedule.findIndex(m => m.scheduleID === scheduleID);
    if (idx !== -1) {
      this.data.maintenanceSchedule[idx] = { ...this.data.maintenanceSchedule[idx], ...updates };
      this.saveDatabase();
      return this.data.maintenanceSchedule[idx];
    }
    return null;
  }

  // --- Attendance & Leave Applications ---
  getAttendance() {
    return this.data.attendance;
  }

  addAttendance(record) {
    this.data.attendance.unshift(record);
    this.saveDatabase();
    return record;
  }

  getLeaveApplications() {
    return this.data.leaveApplications;
  }

  addLeaveApplication(leave) {
    this.data.leaveApplications.unshift(leave);
    this.saveDatabase();
    return leave;
  }

  updateLeaveApplication(leaveID, updates) {
    const idx = this.data.leaveApplications.findIndex(l => l.leaveID === leaveID);
    if (idx !== -1) {
      this.data.leaveApplications[idx] = { ...this.data.leaveApplications[idx], ...updates };
      this.saveDatabase();
      return this.data.leaveApplications[idx];
    }
    return null;
  }

  // --- Autonomous Agents ---
  getAllAgents() {
    return this.data.agents;
  }

  updateAgent(agentID, updates) {
    const idx = this.data.agents.findIndex(a => a.agentID === agentID);
    if (idx !== -1) {
      this.data.agents[idx] = { ...this.data.agents[idx], ...updates };
      this.saveDatabase();
      return this.data.agents[idx];
    }
    return null;
  }

  // --- Doctors & Qualified Staff Allotment ---
  getAllDoctors() {
    return this.data.users.filter(u => u.role === 'Doctor').map(({ passwordHash, ...rest }) => rest);
  }

  getAllStaff() {
    return this.data.users.filter(u => u.role !== 'Patient').map(({ passwordHash, ...rest }) => rest);
  }

  getDoctorAllotments() {
    return this.data.doctorAllotments || [];
  }

  matchDoctorForPatient({ patientID, symptoms = '', condition = '', requiredSpecialty = '', minExperience = 0, severity = 'Urgent' }) {
    const patient = this.findUserById(patientID) || this.data.users.find(u => u.role === 'Patient');
    const patientRecord = patient ? this.getPatientRecord(patient.userID) : null;
    const doctors = this.getAllDoctors();

    // Infer target specialty from condition/symptoms if not provided
    let targetSpecialty = requiredSpecialty;
    if (!targetSpecialty) {
      const lowerCond = (condition + ' ' + symptoms + ' ' + (patient?.currentDiagnosis || '') + ' ' + (patientRecord?.history || '')).toLowerCase();
      if (lowerCond.includes('chest') || lowerCond.includes('nstemi') || lowerCond.includes('cardio') || lowerCond.includes('heart') || lowerCond.includes('troponin') || lowerCond.includes('angina')) {
        targetSpecialty = 'Cardiology';
      } else if (lowerCond.includes('stroke') || lowerCond.includes('neuro') || lowerCond.includes('brain') || lowerCond.includes('head') || lowerCond.includes('mca') || lowerCond.includes('seizure')) {
        targetSpecialty = 'Neurology';
      } else if (lowerCond.includes('breath') || lowerCond.includes('ards') || lowerCond.includes('lung') || lowerCond.includes('pulmon') || lowerCond.includes('hypox') || lowerCond.includes('ventilat')) {
        targetSpecialty = 'Pulmonology';
      } else if (lowerCond.includes('fracture') || lowerCond.includes('bone') || lowerCond.includes('ortho') || lowerCond.includes('trauma') || lowerCond.includes('femur') || lowerCond.includes('joint')) {
        targetSpecialty = 'Orthopedics';
      } else if (lowerCond.includes('child') || lowerCond.includes('pediatric') || lowerCond.includes('infant') || lowerCond.includes('neonate')) {
        targetSpecialty = 'Pediatrics';
      } else if (lowerCond.includes('scan') || lowerCond.includes('mri') || lowerCond.includes('x-ray') || lowerCond.includes('ct') || lowerCond.includes('imaging')) {
        targetSpecialty = 'Radiology';
      } else {
        targetSpecialty = 'Internal Medicine';
      }
    }

    const scoredDoctors = doctors.map(doc => {
      let score = 0;
      const reasons = [];

      // 1. Specialty matching (40 points)
      if (doc.specialization?.toLowerCase() === targetSpecialty.toLowerCase()) {
        score += 40;
        reasons.push(`Direct Specialization Match: ${doc.specialization} (+40 pts)`);
      } else if (doc.subSpecialties?.some(s => s.toLowerCase().includes(targetSpecialty.toLowerCase()))) {
        score += 30;
        reasons.push(`Sub-specialty Match: ${targetSpecialty} (+30 pts)`);
      } else {
        score += 10;
        reasons.push(`Cross-disciplinary coverage (+10 pts)`);
      }

      // 2. Years of Qualified Experience (30 points)
      const exp = doc.experienceYears || 10;
      if (exp >= 20) {
        score += 30;
        reasons.push(`Senior Leadership: ${exp} years qualified experience (+30 pts)`);
      } else if (exp >= 15) {
        score += 25;
        reasons.push(`Senior Attending: ${exp} years qualified experience (+25 pts)`);
      } else if (exp >= 10) {
        score += 18;
        reasons.push(`Qualified Specialist: ${exp} years qualified experience (+18 pts)`);
      } else {
        score += 10;
      }

      // Check minimum experience
      const meetsMinExperience = exp >= minExperience;

      // 3. Clinical Success Rate & Patient Ratings (15 points)
      const successRate = doc.successRate || 98.0;
      const successPoints = Math.min(15, Math.round(((successRate - 95) / 5) * 15));
      score += Math.max(5, successPoints);
      reasons.push(`${successRate}% Verified Procedural Success Rate & ${doc.patientRating || 4.9}★ Rating`);

      // 4. Workload Capacity & Availability (15 points)
      const currentLoad = (doc.allotedPatientIds || []).length;
      const maxCap = doc.maxPatientCapacity || 8;
      const loadRatio = currentLoad / maxCap;

      if (doc.status === 'Available' && loadRatio < 0.7) {
        score += 15;
        reasons.push(`Immediate Availability (${currentLoad}/${maxCap} active patients) (+15 pts)`);
      } else if (doc.status === 'Available') {
        score += 10;
        reasons.push(`Available with moderate patient load (${currentLoad}/${maxCap}) (+10 pts)`);
      } else if (doc.status === 'In Consultation') {
        score += 5;
        reasons.push(`Currently in Consultation, next slot queued (+5 pts)`);
      } else {
        score += 2;
        reasons.push(`Currently in Surgery (${doc.status}) (+2 pts)`);
      }

      return {
        doctor: doc,
        matchScore: Math.min(100, score),
        meetsMinExperience,
        targetSpecialty,
        currentLoad,
        maxCapacity: maxCap,
        reasons,
        recommended: false,
      };
    });

    // Sort descending by matchScore
    scoredDoctors.sort((a, b) => b.matchScore - a.matchScore);
    if (scoredDoctors.length > 0) {
      scoredDoctors[0].recommended = true;
    }

    return {
      patient,
      patientRecord,
      targetSpecialty,
      urgency: severity,
      rankedDoctors: scoredDoctors,
      bestMatch: scoredDoctors[0] || null,
    };
  }

  allotDoctorToPatient({ patientID, doctorID, reason = '', priority = 'High', allotedBy = 'System' }) {
    const patient = this.findUserById(patientID);
    const doctor = this.findUserById(doctorID);
    if (!patient || !doctor) return { success: false, error: 'Patient or Doctor not found' };

    // Update patient record
    this.updateUser(patientID, { primaryPhysicianId: doctorID });

    // Update doctor's active patient list
    const currentPatients = doctor.allotedPatientIds || [];
    if (!currentPatients.includes(patientID)) {
      currentPatients.push(patientID);
      this.updateUser(doctorID, { allotedPatientIds: currentPatients });
    }

    if (!this.data.doctorAllotments) {
      this.data.doctorAllotments = [];
    }

    const allotmentID = `alt-${Date.now().toString().slice(-4)}`;
    const newAllotment = {
      allotmentID,
      patientID,
      patientName: patient.name,
      patientAge: patient.age,
      patientCondition: patient.currentDiagnosis || 'Clinical Review',
      doctorID,
      doctorName: doctor.name,
      doctorSpecialization: doctor.specialization,
      doctorExperience: doctor.experienceYears,
      degrees: doctor.degrees,
      reason: reason || `Matched for ${patient.currentDiagnosis || 'clinical consultation'}`,
      priority,
      status: 'Active',
      allotedAt: new Date().toISOString(),
      allotedBy,
    };

    this.data.doctorAllotments.unshift(newAllotment);
    this.saveDatabase();

    return {
      success: true,
      allotment: newAllotment,
      doctor,
      patient,
    };
  }
}

export const db = new Database();

// Frontend API Service
const API_BASE = '/api';

export function getAuthHeaders() {
  const token = localStorage.getItem('ahs_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export const api = {
  // Auth
  async login(email, password) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Login failed');
    return res.json();
  },

  async demoLogin(role) {
    const res = await fetch(`${API_BASE}/auth/demo-login/${role}`);
    if (!res.ok) throw new Error((await res.json()).error || 'Demo login failed');
    return res.json();
  },

  async getMe() {
    const res = await fetch(`${API_BASE}/auth/me`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed fetching profile');
    return res.json();
  },

  // Patients & EHR
  async getPatients() {
    const res = await fetch(`${API_BASE}/patients`, { headers: getAuthHeaders() });
    return res.json();
  },

  async getPatient(id) {
    const res = await fetch(`${API_BASE}/patients/${id}`, { headers: getAuthHeaders() });
    return res.json();
  },

  async getPatientAppointments(id) {
    const res = await fetch(`${API_BASE}/patients/${id}/appointments`, { headers: getAuthHeaders() });
    return res.json();
  },

  async bookAppointment(data) {
    const res = await fetch(`${API_BASE}/patients/appointments`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Booking failed');
    return res.json();
  },

  // Clinical & Prescriptions
  async sendChatMessage(payload) {
    const res = await fetch(`${API_BASE}/clinical/chatbot/message`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Failed sending message');
    return res.json();
  },

  async getPatientEhrSummary(patientID) {
    const res = await fetch(`${API_BASE}/clinical/chatbot/summary/${patientID}`, { headers: getAuthHeaders() });
    return res.json();
  },

  async getDiagnosticDrafts() {
    const res = await fetch(`${API_BASE}/clinical/drafts`, { headers: getAuthHeaders() });
    return res.json();
  },

  async reviewDraft(draftID, data) {
    const res = await fetch(`${API_BASE}/clinical/drafts/${draftID}/review`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Review submission failed');
    return res.json();
  },

  async checkPrescriptionSafety(patientID, proposedMedicines) {
    const res = await fetch(`${API_BASE}/clinical/prescriptions/check-safety`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ patientID, proposedMedicines }),
    });
    return res.json();
  },

  async getPrescriptions() {
    const res = await fetch(`${API_BASE}/clinical/prescriptions`, { headers: getAuthHeaders() });
    return res.json();
  },

  async signPrescription(data) {
    const res = await fetch(`${API_BASE}/clinical/prescriptions/sign`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Prescription signing failed');
    return res.json();
  },

  // Beds
  async getBeds() {
    const res = await fetch(`${API_BASE}/beds`, { headers: getAuthHeaders() });
    return res.json();
  },

  async updateBedStatus(bedID, data) {
    const res = await fetch(`${API_BASE}/beds/${bedID}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Bed update failed');
    return res.json();
  },

  async recommendBed(patientName, acuityScore, preferredWard) {
    const res = await fetch(`${API_BASE}/beds/recommend`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ patientName, acuityScore, preferredWard }),
    });
    return res.json();
  },

  async getBedForecast() {
    const res = await fetch(`${API_BASE}/beds/forecast`, { headers: getAuthHeaders() });
    return res.json();
  },

  // Inventory & CSSD
  async getInventory() {
    const res = await fetch(`${API_BASE}/inventory`, { headers: getAuthHeaders() });
    return res.json();
  },

  async getRefillOrders() {
    const res = await fetch(`${API_BASE}/inventory/refill-orders`, { headers: getAuthHeaders() });
    return res.json();
  },

  async approveRefillOrder(orderID) {
    const res = await fetch(`${API_BASE}/inventory/refill-orders/${orderID}/approve`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Approval failed');
    return res.json();
  },

  async getMaintenanceSchedule() {
    const res = await fetch(`${API_BASE}/inventory/maintenance`, { headers: getAuthHeaders() });
    return res.json();
  },

  async updateMaintenance(scheduleID, updates) {
    const res = await fetch(`${API_BASE}/inventory/maintenance/${scheduleID}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(updates),
    });
    return res.json();
  },

  // Navigation
  async getDestinations() {
    const res = await fetch(`${API_BASE}/navigation/destinations`, { headers: getAuthHeaders() });
    return res.json();
  },

  async computeRoute(originNodeKey, destinationNodeKey, accessibleMode = true) {
    const res = await fetch(`${API_BASE}/navigation/route`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ originNodeKey, destinationNodeKey, accessibleMode }),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Route computation failed');
    return res.json();
  },

  // Admin & Audit
  async getUsers() {
    const res = await fetch(`${API_BASE}/admin/users`, { headers: getAuthHeaders() });
    return res.json();
  },

  async updateUser(id, updates) {
    const res = await fetch(`${API_BASE}/admin/users/${id}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(updates),
    });
    return res.json();
  },

  async getAgents() {
    const res = await fetch(`${API_BASE}/admin/agents`, { headers: getAuthHeaders() });
    return res.json();
  },

  async getAuditLogs(limit = 100, action = null) {
    const url = action ? `${API_BASE}/admin/audit-logs?limit=${limit}&action=${action}` : `${API_BASE}/admin/audit-logs?limit=${limit}`;
    const res = await fetch(url, { headers: getAuthHeaders() });
    return res.json();
  },

  async verifyAuditChain() {
    const res = await fetch(`${API_BASE}/admin/audit-logs/verify`, { headers: getAuthHeaders() });
    return res.json();
  },

  async getAttendance() {
    const res = await fetch(`${API_BASE}/admin/attendance`, { headers: getAuthHeaders() });
    return res.json();
  },

  async markAttendance() {
    const res = await fetch(`${API_BASE}/admin/attendance`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    return res.json();
  },

  async getLeaves() {
    const res = await fetch(`${API_BASE}/admin/leaves`, { headers: getAuthHeaders() });
    return res.json();
  },

  async submitLeave(data) {
    const res = await fetch(`${API_BASE}/admin/leaves`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async reviewLeave(leaveID, status) {
    const res = await fetch(`${API_BASE}/admin/leaves/${leaveID}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status }),
    });
    return res.json();
  },

  // Staff & Doctor Allotment
  async getDoctors(filters = {}) {
    const params = new URLSearchParams(filters).toString();
    const res = await fetch(`${API_BASE}/staff/doctors${params ? '?' + params : ''}`, { headers: getAuthHeaders() });
    return res.json();
  },

  async getAllStaff() {
    const res = await fetch(`${API_BASE}/staff/all`, { headers: getAuthHeaders() });
    return res.json();
  },

  async matchDoctor(criteria) {
    const res = await fetch(`${API_BASE}/staff/match-doctor`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(criteria),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Failed matching doctors');
    return res.json();
  },

  async allotDoctor(data) {
    const res = await fetch(`${API_BASE}/staff/allot`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Failed allotting doctor');
    return res.json();
  },

  async getAllotments() {
    const res = await fetch(`${API_BASE}/staff/allotments`, { headers: getAuthHeaders() });
    return res.json();
  },
};

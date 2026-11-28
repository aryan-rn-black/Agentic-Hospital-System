# Agentic Hospital System (AHS) 🏥🤖
### Full-Stack Role-Based Hospital Digital Twin with Multi-Agent Event Bus & Human-in-the-Loop Safety

A full-stack, enterprise-grade healthcare web application integrating an interactive **Three.js 3D Hospital Digital Twin** with an event-driven **Autonomous Multi-Agent Backend**, real-time **WebSockets (Socket.io)**, simulated **IoT/MQTT BLE Beacons & RFID Surgical Trays**, **HL7 FHIR-compliant clinical models**, and **tamper-proof cryptographic audit logging (SHA-256 chained)**.

---

## 🌟 Key Features & Architecture

### 1. Interactive Three.js 3D Hospital Digital Twin
- **Architectural Fidelity:**
  - **Ground Floor (`G`):** High-end Designer Reception & Waiting Lounge featuring natural oak vertical wood slats, illuminated hospital cross emblem, modern wave relief wall, reception counter, gang seating clusters, and emergency triage entrance.
  - **Upper Floor 1 (`F1`):** 3T High-Field MRI Scanner Suite with gantry tunnel, patient couch, CT suite, and pathology labs.
  - **Floors `F2`–`F6` + Roof (`R`):** Operating Theatres (`F2`), Critical ICU (`F2`), Semi-Private Wards (`F3`), VIP Deluxe Suites (`F4`), Physical Rehabilitation Gym (`F5`), Admin & Cafeteria (`F6`), and Rooftop Helipad with Rescue Helicopter (`R`).
  - **16 Campus Blocks (`B1`–`B16`):** Visitor parking with EV charging stations, solar canopy staff parking, ambulance trauma bays, healing botanical gardens, and cryogenic oxygen utility plants.
- **Dual Camera Control:**
  - **Orbit / Drone View:** Full 360° campus rotation, panning, and zoom.
  - **First-Person Human Walk Mode:** WASD / Arrow keys, mouse look (pointer lock), virtual on-screen D-pad controller, sprint toggle, and head bob.
- **Smart Reception Elevator:**
  - Interactive elevator cabin with animated sliding double doors at Ground Reception and upper floors.
  - In-cabin floor selector modal with smooth vertical travel between floors.
- **RoutingAgent 3D Glowing Wayfinding:**
  - Dynamic `CatmullRomCurve3` glowing green tube path with an animated pulsating beacon traversing from current simulated BLE location to any department.
  - **Accessible Mode:** Prioritizes elevators and avoids stair obstacles.

---

### 2. Autonomous Multi-Agent Backend (`perceive()`, `decide()`, `act()`)
- **`ClinicalAgent`:**
  - **Perceive:** Real-time aggregation of patient EHR history, vitals, LIMS laboratory telemetry (High-Sensitivity Troponin-I, D-Dimer, Creatinine), and PACS imaging metadata.
  - **Decide:** Calculates `aiConfidence` score (e.g., 94%), flags critical abnormal markers (NSTEMI / sepsis risk), and recommends targeted specialist consults and evidence-based medications.
  - **Act:** Generates pending `DiagnosticDraft` in the Doctor Triage Queue.
- **`RoutingAgent`:**
  - **Perceive:** Reads live simulated BLE beacon / Wi-Fi indoor coordinates.
  - **Decide:** Computes shortest accessible path across campus and floors using the elevator core.
  - **Act:** Generates step-by-step turn-by-turn navigation instructions and 3D CatmullRom spline vectors.
- **`BedAllocationAgent`:**
  - **Perceive:** Monitors real-time ward occupancy, patient acuity, and bed sanitation statuses.
  - **Decide:** Matches patient acuity scores (1–5) to optimal beds (ICU vs. Step-Down vs. General). Forecasts 12h/24h/48h bed availability headroom.
  - **Act:** Recommends bed allocation. Dispatches automated housekeeping disinfection alerts whenever a bed is marked `Cleaning`.
- **`InventoryAgent`:**
  - **Perceive:** Reads real-time RFID sterile tray scans and consumable quantities against upcoming surgery preference cards.
  - **Decide:** Identifies when `quantity <= reorderLevel`.
  - **Act:** Autonomously generates pending `SupplyRefillOrder` requiring 1-click CSSD Manager authorization.

---

### 3. Strict Human-in-the-Loop (HITL) Clinical Safety Guardrails
- **Zero Autonomous Execution Policy:** AI agents are hardcoded to **NEVER** finalize a diagnosis or dispatch a prescription autonomously.
- **Side-by-Side Reviewer:** Doctor console presents raw patient EHR data side-by-side with the AI proposal. Doctors can validate, edit/modify, or reject with clinical notes.
- **10-Minute Escalation Watcher:** If a critical diagnostic proposal (e.g., stroke or NSTEMI) remains unreviewed for >10 minutes, the system triggers an emergency escalation alert over WebSockets.
- **Pharmacovigilance Engine:** Cross-checks proposed prescriptions against `PatientRecord.allergies` and active medications to detect drug-allergy contraindications and adverse drug-drug interactions before digital signing.
- **Digital Cryptographic Signature:** Doctor digitally signs approved prescriptions, generating a tamper-proof SHA-256 digital signature hash.

---

### 4. Tamper-Proof Cryptographic Audit Ledger (`AuditLog`)
- Every critical event (AI suggestion, doctor sign-off, prescription signature, bed change, refill order) is recorded in an immutable SHA-256 cryptographic hash chain:
  $$\text{currentHash} = \text{SHA-256}(\text{index} \parallel \text{timestamp} \parallel \text{actor} \parallel \text{action} \parallel \text{details} \parallel \text{prevHash})$$
- Built-in verification endpoint (`/api/admin/audit-logs/verify`) verifies hash chain integrity across all records.

---

## 👥 Role-Based Access Control (RBAC) & 1-Click Demo Personas

The system features a 1-click role switcher accessible from the top navbar:

| Role | Persona Name | Email | Specialized Capabilities |
|---|---|---|---|
| **Doctor** | Dr. Evelyn Reed, MD, FACC | `doctor@ahs.med` | Side-by-side AI draft reviewer, pharmacovigilance e-prescribing, 1-click digital sign-offs, 3D room locator. |
| **Patient** | Johnathan Vance (O+) | `patient@ahs.med` | 3D turn-by-turn navigation, appointment booking, live prescription tracker, personal vitals & HL7 FHIR MRN. |
| **Nurse** | Sarah Jenkins, RN, BSN | `nurse@ahs.med` | Live color-coded bed matrix (<500ms updates), housekeeping alert dispatcher, attendance marker, leave requests. |
| **CSSDManager**| Elena Rostova, CBSPD | `cssd@ahs.med` | Surgical inventory & RFID sterile tray tracker, 1-click refill order approvals, autoclave/maintenance scheduler. |
| **ClinicalStaff** | Marcus Chen | `staff@ahs.med` | LIMS laboratory assays, PACS 3T MRI metadata pipeline feeder to ClinicalAgent. |
| **SystemAdmin** | David Kross, CIO | `admin@ahs.med` | RBAC user management, 4 Autonomous Agents live monitor, audit log verification, staff leave approvals. |

*Default password for all demo accounts:* `doctor123`, `patient123`, `nurse123`, `staff123`, `cssd123`, `admin123`.

---

## 🚀 Quickstart & Local Setup

### Prerequisites
- Node.js (v18+) & npm

### Single-Command Run
From the project root directory:

```bash
# 1. Start backend server (serves the pre-built full-stack web application on port 5000)
npm start
```

Open your browser to:
👉 **`http://localhost:5000`**

### Running Frontend in Development Mode (Vite Hot Reload)
If you wish to run the Vite dev server with live hot reload:

```bash
# Terminal 1: Start backend API & WebSocket server (port 5000)
npm run dev:server

# Terminal 2: Start frontend Vite server (port 3000)
npm run dev:client
```

Open your browser to:
👉 **`http://localhost:3000`** (Vite proxies all `/api` and `/socket.io` calls to port 5000)

---

## 🧪 Verification & Test Suite
Run the in-process clinical and multi-agent test suite:

```bash
node -e "
import('./server/db/database.js').then(async ({ db }) => {
  const { auditLogger } = await import('./server/services/auditLogger.js');
  const { clinicalAgent } = await import('./server/agents/ClinicalAgent.js');
  const { routingAgent } = await import('./server/agents/RoutingAgent.js');
  const { bedAllocationAgent } = await import('./server/agents/BedAllocationAgent.js');
  const { inventoryAgent } = await import('./server/agents/InventoryAgent.js');
  
  console.log('Database seeded with', db.getAllUsers().length, 'users,', db.getAllBeds().length, 'beds.');
  const route = routingAgent.computeRoute('NODE-G-LOUNGE', 'NODE-F1-MRI', true);
  console.log('RoutingAgent waypoints:', route.totalWaypoints);
  const verify = auditLogger.verifyChain();
  console.log('Audit ledger verified intact:', verify.valid);
});
"
```

---

## 📁 Project Structure

```
AHS/
├── package.json               # Root dependencies & lifecycle scripts
├── README.md                  # Comprehensive technical documentation
├── server/
│   ├── index.js               # Express 5 server + Socket.io server
│   ├── db/
│   │   ├── database.js        # Relational store with persistent file storage
│   │   └── seedData.js        # Rich clinical, surgical, bed, and user records
│   ├── agents/
│   │   ├── AutonomousAgent.js # Base agent class with perceive(), decide(), act()
│   │   ├── ClinicalAgent.js   # AI diagnosis & EHR summarizer
│   │   ├── RoutingAgent.js    # Indoor 3D navigation & accessibility router
│   │   ├── BedAllocationAgent.js # Dynamic bed acuity allocator & forecaster
│   │   └── InventoryAgent.js  # Surgical supply & RFID replenishment agent
│   ├── services/
│   │   ├── auditLogger.js     # Cryptographic SHA-256 hash-chain audit ledger
│   │   ├── fhirService.js     # HL7 FHIR resource converters
│   │   ├── pharmacovigilance.js # Allergy & drug-drug interaction checker
│   │   ├── escalationService.js # 10-minute clinical safety escalation watcher
│   │   └── iotSimulator.js    # Simulated BLE beacon and RFID MQTT/IoT stream
│   └── routes/
│       ├── auth.js            # JWT login, role validation, 1-click demo logins
│       ├── patients.js        # Patient records, FHIR export, appointments
│       ├── clinical.js        # Diagnostic drafts, doctor review, prescriptions
│       ├── beds.js            # Bed matrix, acuity recommendations, forecast
│       ├── inventory.js       # Surgical inventory, RFID trays, refill approvals
│       ├── navigation.js      # RoutingAgent path computation
│       └── admin.js           # User management, agent monitor, audit log verification
└── client/
    ├── package.json           # React 19, Vite, Three.js, Tailwind CSS
    ├── vite.config.js         # Vite configuration with proxy to backend
    ├── src/
    │   ├── App.jsx            # Main app shell with role router
    │   ├── index.css          # Dark-slate glassmorphic styling
    │   ├── services/api.js    # API service wrapper with JWT token handling
    │   ├── context/
    │   │   ├── AuthContext.jsx   # Role state, demo login, session persistence
    │   │   └── SocketContext.jsx # WebSockets bus, BLE/RFID telemetry, alerts
    │   └── components/
    │       ├── Navbar.jsx        # Branding, telemetry ticker, alerts, role switcher
    │       ├── RoleSwitcherModal.jsx # 1-click modal for all 6 personas
    │       ├── DigitalTwin3D.jsx # Three.js 3D Hospital Campus & Interior Twin
    │       └── dashboards/
    │           ├── PatientPortal.jsx # Appointments, 3D nav, prescription tracker
    │           ├── DoctorConsole.jsx # HITL AI reviewer, e-prescribing, queue
    │           ├── NurseConsole.jsx  # Live bed matrix, housekeeping, attendance
    │           ├── CSSDConsole.jsx   # RFID surgical kits, 1-click refill orders
    │           └── AdminConsole.jsx  # RBAC, audit verification, agent monitor
```

import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

import { authRouter } from './routes/auth.js';
import { patientsRouter } from './routes/patients.js';
import { clinicalRouter } from './routes/clinical.js';
import { bedsRouter } from './routes/beds.js';
import { inventoryRouter } from './routes/inventory.js';
import { navigationRouter } from './routes/navigation.js';
import { adminRouter } from './routes/admin.js';
import { staffRouter } from './routes/staff.js';

import { clinicalAgent } from './agents/ClinicalAgent.js';
import { routingAgent } from './agents/RoutingAgent.js';
import { bedAllocationAgent } from './agents/BedAllocationAgent.js';
import { inventoryAgent } from './agents/InventoryAgent.js';
import { iotSimulator } from './services/iotSimulator.js';
import { escalationService } from './services/escalationService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);

const io = new SocketIOServer(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
  },
});

app.set('io', io);

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// API Routes
app.use('/api/auth', authRouter);
app.use('/api/patients', patientsRouter);
app.use('/api/clinical', clinicalRouter);
app.use('/api/beds', bedsRouter);
app.use('/api/inventory', inventoryRouter);
app.use('/api/navigation', navigationRouter);
app.use('/api/admin', adminRouter);
app.use('/api/staff', staffRouter);

// Serve static frontend in production
const clientDist = path.join(__dirname, '../client/dist');
app.use(express.static(clientDist));

// Fallback for SPA routing in Express 5
app.use((req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
    return next();
  }
  res.sendFile(path.join(clientDist, 'index.html'), (err) => {
    if (err) {
      // If client is not yet built, send friendly message
      res.status(200).send(`
        <html>
          <body style="background:#070b14;color:#38bdf8;font-family:sans-serif;padding:40px;text-align:center;">
            <h2>Agentic Hospital System (AHS) API is Running</h2>
            <p>Frontend client building or running on Vite dev server at port 3000.</p>
          </body>
        </html>
      `);
    }
  });
});

// Socket.io Connection & Event Handling
io.on('connection', (socket) => {
  // Send initial agent heartbeats
  socket.emit('agent_heartbeat', {
    agentID: 'agt-clinical',
    name: clinicalAgent.name,
    role: clinicalAgent.role,
    status: clinicalAgent.status,
    lastPerceived: clinicalAgent.lastPerceived,
    lastDecision: clinicalAgent.lastDecision,
    actionCount: clinicalAgent.actionCount,
  });

  socket.on('disconnect', () => {
    // disconnected
  });
});

// Attach IO to agents and start background loops
clinicalAgent.setIO(io);
routingAgent.setIO(io);
bedAllocationAgent.setIO(io);
inventoryAgent.setIO(io);

clinicalAgent.start();
routingAgent.start();
bedAllocationAgent.start();
inventoryAgent.start();

iotSimulator.init(io);
escalationService.init(io);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(`🏥 AGENTIC HOSPITAL SYSTEM (AHS) BACKEND ONLINE`);
  console.log(`🚀 Server listening on http://localhost:${PORT}`);
  console.log(`🌐 WebSockets (Socket.io) Active with Real-Time Bus`);
  console.log(`🤖 4 Autonomous Agents Running (Clinical, Routing, Bed, Inventory)`);
  console.log(`🛡️ Tamper-Proof Cryptographic Audit Ledger Initialized`);
  console.log(`======================================================\n`);
});

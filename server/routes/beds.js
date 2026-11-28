import express from 'express';
import { db } from '../db/database.js';
import { bedAllocationAgent } from '../agents/BedAllocationAgent.js';
import { authenticateToken, authorizeRoles } from './auth.js';

export const bedsRouter = express.Router();

// Live Bed Matrix
bedsRouter.get('/', authenticateToken, (req, res) => {
  const beds = db.getAllBeds();
  res.json({ beds });
});

// Update Bed Status (Available, Occupied, Cleaning, Maintenance, Reserved)
bedsRouter.patch('/:id/status', authenticateToken, (req, res) => {
  const { status, patientName, patientID, acuityScore } = req.body;
  const bedID = req.params.id;

  try {
    const updatedBed = bedAllocationAgent.setBedStatus(
      bedID,
      status,
      { patientName, patientID, acuityScore },
      { userID: req.user.userID, name: req.user.name, role: req.user.role }
    );
    res.json({ bed: updatedBed, message: `Bed ${bedID} status updated to ${status}` });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Acuity-based recommendation by BedAllocationAgent
bedsRouter.post('/recommend', authenticateToken, (req, res) => {
  const { patientName, acuityScore, preferredWard } = req.body;
  const recommendation = bedAllocationAgent.recommendBed(
    patientName || 'Admitting Patient',
    parseInt(acuityScore || 2),
    preferredWard
  );
  res.json({ recommendation });
});

// 12h/24h/48h Availability Forecast
bedsRouter.get('/forecast', authenticateToken, (req, res) => {
  const forecast = bedAllocationAgent.getAvailabilityForecast();
  res.json({ forecast });
});

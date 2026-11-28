import express from 'express';
import { routingAgent } from '../agents/RoutingAgent.js';
import { authenticateToken } from './auth.js';

export const navigationRouter = express.Router();

// Get list of navigation destinations across hospital floors
navigationRouter.get('/destinations', authenticateToken, (req, res) => {
  const destinations = routingAgent.getAvailableDestinations();
  res.json({ destinations });
});

// Compute indoor 3D route
navigationRouter.post('/route', authenticateToken, (req, res) => {
  const { originNodeKey, destinationNodeKey, accessibleMode } = req.body;
  try {
    const route = routingAgent.computeRoute(
      originNodeKey || 'NODE-G-LOUNGE',
      destinationNodeKey || 'NODE-F1-MRI',
      accessibleMode !== undefined ? accessibleMode : true
    );
    res.json({ route });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

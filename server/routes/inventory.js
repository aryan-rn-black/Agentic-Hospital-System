import express from 'express';
import { db } from '../db/database.js';
import { inventoryAgent } from '../agents/InventoryAgent.js';
import { authenticateToken, authorizeRoles } from './auth.js';
import { auditLogger } from '../services/auditLogger.js';

export const inventoryRouter = express.Router();

// Get all surgical inventory & RFID trays
inventoryRouter.get('/', authenticateToken, (req, res) => {
  const inventory = db.getAllInventory();
  res.json({ inventory });
});

// Update item quantity or sterile status
inventoryRouter.patch('/:id', authenticateToken, authorizeRoles('CSSDManager', 'ClinicalStaff', 'SystemAdmin'), (req, res) => {
  const itemID = req.params.id;
  const updates = req.body;
  const updated = db.updateInventoryItem(itemID, updates);
  if (!updated) return res.status(404).json({ error: 'Item not found' });

  const io = req.app.get('io');
  if (io) io.emit('inventory_updated', db.getAllInventory());

  res.json({ item: updated });
});

// Get supply refill orders
inventoryRouter.get('/refill-orders', authenticateToken, (req, res) => {
  const orders = db.getAllRefillOrders();
  res.json({ orders });
});

// 1-Click CSSD Manager Approval for supply refill order
inventoryRouter.post('/refill-orders/:id/approve', authenticateToken, authorizeRoles('CSSDManager', 'SystemAdmin'), (req, res) => {
  const orderID = req.params.id;
  try {
    const updatedOrder = inventoryAgent.approveRefillOrder(orderID, req.user);
    res.json({
      order: updatedOrder,
      message: `Refill order #${orderID} approved. Stock replenished!`,
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get equipment maintenance schedule
inventoryRouter.get('/maintenance', authenticateToken, (req, res) => {
  const schedule = db.getMaintenanceSchedule();
  res.json({ schedule });
});

// Update equipment maintenance status
inventoryRouter.patch('/maintenance/:id', authenticateToken, authorizeRoles('CSSDManager', 'ClinicalStaff', 'SystemAdmin'), (req, res) => {
  const scheduleID = req.params.id;
  const updates = req.body;
  const updated = db.updateMaintenanceItem(scheduleID, updates);
  if (!updated) return res.status(404).json({ error: 'Maintenance record not found' });

  auditLogger.log(
    { userID: req.user.userID, name: req.user.name, role: req.user.role },
    'EQUIPMENT_MAINTENANCE_UPDATED',
    { scheduleID, updates }
  );

  res.json({ schedule: updated });
});

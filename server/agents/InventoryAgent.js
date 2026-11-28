import { AutonomousAgent } from './AutonomousAgent.js';
import { db } from '../db/database.js';
import { auditLogger } from '../services/auditLogger.js';

export class InventoryAgent extends AutonomousAgent {
  constructor() {
    super('agt-inventory', 'InventoryAgent', 'Automated Surgical Supply Orchestration', 5000);
  }

  perceive() {
    const inventory = db.getAllInventory();
    const refillOrders = db.getAllRefillOrders();
    const lowStockItems = inventory.filter(item => item.quantity <= item.reorderLevel);

    this.lastPerceived = `Perceived ${inventory.length} surgical inventory items & RFID sterile trays. Detected ${lowStockItems.length} items at or below reorder threshold.`;
    return { inventory, refillOrders, lowStockItems };
  }

  decide(sensoryData) {
    const pendingRefills = sensoryData.refillOrders.filter(o => o.status === 'PendingApproval');

    // Auto-draft refill order if low stock item does not already have a pending order
    for (const item of sensoryData.lowStockItems) {
      const alreadyPending = pendingRefills.some(o => o.itemID === item.itemID);
      if (!alreadyPending) {
        this.lastDecision = `Autonomous Refill Triggered: '${item.itemName}' (Stock: ${item.quantity} <= Reorder: ${item.reorderLevel}). Drafting refill order for CSSD Manager sign-off.`;
        return { actionType: 'DRAFT_REFILL', item };
      }
    }

    if (pendingRefills.length > 0) {
      this.lastDecision = `${pendingRefills.length} supply refill order(s) awaiting CSSD Manager 1-click authorization.`;
      return { actionType: 'AWAITING_APPROVAL', count: pendingRefills.length };
    }

    this.lastDecision = 'All sterile surgical trays & implants within safe operating thresholds.';
    return { actionType: 'NORMAL' };
  }

  act(decision) {
    if (decision && decision.actionType === 'DRAFT_REFILL') {
      const item = decision.item;
      const orderID = `ORD-${Date.now().toString().slice(-4)}`;
      const orderQuantity = (item.reorderLevel * 2) - item.quantity;

      const newOrder = {
        orderID,
        itemID: item.itemID,
        itemName: item.itemName,
        quantity: Math.max(5, orderQuantity),
        status: 'PendingApproval',
        orderDate: new Date().toISOString(),
        requestedBy: `Autonomous InventoryAgent (Stock: ${item.quantity} <= Reorder: ${item.reorderLevel})`,
        approvedBy: null,
        urgency: item.category.includes('Tray') || item.category.includes('Implant') ? 'CriticalOT' : 'Routine',
        rationale: `Automated inventory replenishment triggered: Current stock of ${item.quantity} ${item.unit} fell below reorder threshold of ${item.reorderLevel}.`,
      };

      db.addRefillOrder(newOrder);

      auditLogger.log(
        { userID: this.agentID, name: this.name, role: 'AutonomousInventoryAgent' },
        'REFILL_ORDER_AUTO_DRAFTED',
        newOrder
      );

      if (this.io) {
        this.io.emit('new_refill_order', newOrder);
        this.io.emit('alert', {
          type: 'warning',
          title: 'Autonomous Supply Refill Drafted',
          message: `Pending Refill Order #${orderID} created for ${item.itemName} (${newOrder.quantity} ${item.unit}). Awaiting CSSD sign-off.`,
          timestamp: newOrder.orderDate,
        });
      }
    }

    this.broadcastHeartbeat();
  }

  // CSSD Manager 1-click approval
  approveRefillOrder(orderID, approverUser) {
    const existing = db.getAllRefillOrders().find(o => o.orderID === orderID);
    if (!existing) throw new Error(`Refill order ${orderID} not found.`);

    const updated = db.updateRefillOrder(orderID, {
      status: 'Approved',
      approvedBy: approverUser.name,
      approvedDate: new Date().toISOString(),
    });

    // Replenish inventory stock
    const item = db.getInventoryItem(existing.itemID);
    if (item) {
      db.updateInventoryItem(existing.itemID, {
        quantity: item.quantity + existing.quantity,
      });
    }

    auditLogger.log(
      { userID: approverUser.userID, name: approverUser.name, role: approverUser.role },
      'REFILL_ORDER_APPROVED',
      { orderID, itemID: existing.itemID, quantityAdded: existing.quantity }
    );

    if (this.io) {
      this.io.emit('refill_order_updated', updated);
      this.io.emit('inventory_updated', db.getAllInventory());
      this.io.emit('alert', {
        type: 'success',
        title: 'Refill Order Authorized',
        message: `Order #${orderID} for ${existing.itemName} approved by ${approverUser.name}. Inventory stock replenished!`,
        timestamp: new Date().toISOString(),
      });
    }

    return updated;
  }
}

export const inventoryAgent = new InventoryAgent();

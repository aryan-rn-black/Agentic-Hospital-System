import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { api } from '../../services/api';
import {
  PackageCheck,
  AlertTriangle,
  CheckCircle2,
  ScanLine,
  Layers,
  Wrench,
  Clock,
  Sparkles,
  RefreshCw,
  Plus,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';

export default function CSSDConsole() {
  const { user } = useAuth();
  const { socket, rfidTelemetry } = useSocket();
  const [inventory, setInventory] = useState([]);
  const [refillOrders, setRefillOrders] = useState([]);
  const [maintenanceSchedule, setMaintenanceSchedule] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCSSDData();

    if (socket) {
      socket.on('inventory_updated', (updatedList) => setInventory(updatedList));
      socket.on('new_refill_order', (newOrder) => setRefillOrders((prev) => [newOrder, ...prev]));
      socket.on('refill_order_updated', (updated) =>
        setRefillOrders((prev) => prev.map((o) => (o.orderID === updated.orderID ? updated : o)))
      );
    }

    return () => {
      if (socket) {
        socket.off('inventory_updated');
        socket.off('new_refill_order');
        socket.off('refill_order_updated');
      }
    };
  }, [socket]);

  const loadCSSDData = async () => {
    setLoading(true);
    try {
      const invData = await api.getInventory();
      const ordData = await api.getRefillOrders();
      const mntData = await api.getMaintenanceSchedule();

      setInventory(invData.inventory || []);
      setRefillOrders(ordData.orders || []);
      setMaintenanceSchedule(mntData.schedule || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleApproveRefill = async (orderID) => {
    try {
      await api.approveRefillOrder(orderID);
      alert(`Refill order #${orderID} approved! Inventory stock replenished and logged in audit ledger.`);
      await loadCSSDData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleUpdateMaintenance = async (scheduleID, newStatus) => {
    try {
      await api.updateMaintenance(scheduleID, { status: newStatus });
      await loadCSSDData();
    } catch (err) {
      alert(err.message);
    }
  };

  const lowStockCount = inventory.filter((i) => i.quantity <= i.reorderLevel).length;

  return (
    <div className="space-y-6">
      {/* CSSD Operational Metrics Banner */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass-panel p-4 rounded-2xl border border-slate-800">
          <span className="text-xs text-slate-400 block mb-1">Total Tracked Surgical Items</span>
          <div className="text-xl font-bold text-white">{inventory.length} Stock SKUs</div>
          <span className="text-[10px] text-sky-400 font-semibold">RFID Proximity Tracked</span>
        </div>

        <div className="glass-panel p-4 rounded-2xl border border-amber-500/30 bg-amber-950/20">
          <span className="text-xs text-amber-300 block mb-1">Low Stock Threshold Warnings</span>
          <div className="text-xl font-bold text-amber-200">{lowStockCount} Items Below Reorder</div>
          <span className="text-[10px] text-amber-400 font-semibold">InventoryAgent Refills Triggered</span>
        </div>

        <div className="glass-panel p-4 rounded-2xl border border-slate-800">
          <span className="text-xs text-slate-400 block mb-1">Pending Refill Approvals</span>
          <div className="text-xl font-bold text-white">
            {refillOrders.filter((o) => o.status === 'PendingApproval').length} Pending Orders
          </div>
          <span className="text-[10px] text-emerald-400">1-Click Sign-Off Ready</span>
        </div>

        <div className="glass-panel p-4 rounded-2xl border border-slate-800">
          <span className="text-xs text-slate-400 block mb-1">Live RFID Telemetry Gateway</span>
          <div className="text-sm font-bold text-white truncate mt-1">
            {rfidTelemetry?.itemName || 'Coronary Angio Tray'}
          </div>
          <span className="text-[10px] text-sky-400 font-mono">
            {rfidTelemetry?.location || 'CSSD Sterilization Bay'}
          </span>
        </div>
      </div>

      {/* Autonomous InventoryAgent Supply Refill Approvals */}
      <div className="glass-panel p-5 rounded-3xl border border-amber-500/30 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-400" /> Autonomous InventoryAgent Refill Orders
            </h3>
            <p className="text-xs text-slate-400">
              Orders automatically generated when surgical stock &lt;= reorder threshold or required for upcoming OT procedures.
            </p>
          </div>
          <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30">
            CSSD Authorization Required
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {refillOrders.map((order) => {
            const isPending = order.status === 'PendingApproval';

            return (
              <div
                key={order.orderID}
                className={`p-4 rounded-2xl border transition-all space-y-3 ${
                  isPending ? 'bg-amber-950/30 border-amber-500/40 shadow-lg' : 'bg-slate-900/80 border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-mono text-amber-400 font-bold">{order.orderID}</span>
                    <h4 className="text-sm font-bold text-white mt-0.5">{order.itemName}</h4>
                  </div>
                  <span
                    className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded ${
                      isPending
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    }`}
                  >
                    {order.status}
                  </span>
                </div>

                <div className="text-xs text-slate-300 leading-snug">{order.rationale}</div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-slate-400">
                    Quantity: <strong className="text-white font-mono">{order.quantity} Units</strong>
                  </span>
                  <span className="text-slate-400 font-mono text-[10px]">
                    {new Date(order.orderDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                {isPending && (
                  <button
                    onClick={() => handleApproveRefill(order.orderID)}
                    className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>1-Click Authorize & Replenish Stock</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Real-Time Surgical Inventory & RFID Sterile Trays Table */}
      <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <ScanLine className="w-4 h-4 text-sky-400" /> Real-Time Surgical Inventory & RFID Tray Status
          </h3>
          <span className="text-xs text-slate-400 font-mono">{inventory.length} Active Items</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-900/80 text-[10px] uppercase font-mono text-slate-400">
              <tr>
                <th className="p-3">SKU / Item Name</th>
                <th className="p-3">Category</th>
                <th className="p-3">Quantity</th>
                <th className="p-3">Reorder Threshold</th>
                <th className="p-3">RFID Tag</th>
                <th className="p-3">Sterility / Location</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {inventory.map((item) => {
                const isLow = item.quantity <= item.reorderLevel;

                return (
                  <tr key={item.itemID} className="hover:bg-slate-800/40 transition-colors">
                    <td className="p-3">
                      <div className="font-bold text-white">{item.itemName}</div>
                      <div className="text-[10px] font-mono text-slate-400">{item.itemID}</div>
                    </td>
                    <td className="p-3 font-medium">{item.category}</td>
                    <td className="p-3">
                      <span className={`font-mono font-bold ${isLow ? 'text-amber-400' : 'text-emerald-400'}`}>
                        {item.quantity} {item.unit}
                      </span>
                    </td>
                    <td className="p-3 font-mono text-slate-400">{item.reorderLevel} Units</td>
                    <td className="p-3 font-mono text-sky-400">{item.rfidTag}</td>
                    <td className="p-3">
                      <span
                        className={`inline-block text-[10px] font-mono px-2 py-0.5 rounded-full ${
                          item.sterileStatus === 'SterileReady'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        {item.sterileStatus}
                      </span>
                      <div className="text-[10px] text-slate-400 mt-0.5">{item.trayLocation}</div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Equipment Sterilization & Maintenance Scheduler */}
      <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Wrench className="w-4 h-4 text-purple-400" /> Equipment Sterilization & Maintenance Compliance
          </h3>
          <span className="text-xs text-slate-400 font-mono">Biomedical Engineering Gateway</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {maintenanceSchedule.map((mnt) => (
            <div key={mnt.scheduleID} className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">{mnt.equipment}</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {mnt.status}
                </span>
              </div>
              <div className="text-slate-400">Department: {mnt.department}</div>
              <div className="text-slate-300">Frequency: {mnt.frequency}</div>
              <div className="flex items-center justify-between text-[11px] text-sky-300 pt-1">
                <span>Next Service: {mnt.nextCleaning}</span>
                <button
                  onClick={() => handleUpdateMaintenance(mnt.scheduleID, 'Compliant')}
                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-white font-semibold"
                >
                  Verify Compliance
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

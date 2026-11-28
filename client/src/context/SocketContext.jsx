import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [bleTelemetry, setBleTelemetry] = useState(null);
  const [rfidTelemetry, setRfidTelemetry] = useState(null);
  const [escalationAlert, setEscalationAlert] = useState(null);
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [agentHeartbeats, setAgentHeartbeats] = useState({});

  const playAlertBeep = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(650, ctx.currentTime);
      osc.frequency.setValueAtTime(850, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } catch {
      // Audio autoplay policy
    }
  };

  useEffect(() => {
    // In dev with Vite proxy, '/' connects to backend
    const s = io('/', {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
    });

    s.on('connect', () => {
      setConnected(true);
      console.log('[Socket] Connected to AHS event bus');
    });

    s.on('disconnect', () => {
      setConnected(false);
    });

    s.on('ble_beacon_telemetry', (data) => {
      setBleTelemetry(data);
    });

    s.on('rfid_telemetry', (data) => {
      setRfidTelemetry(data);
    });

    s.on('critical_escalation_alert', (data) => {
      setEscalationAlert(data);
      playAlertBeep();
    });

    s.on('alert', (alert) => {
      setRecentAlerts((prev) => [alert, ...prev.slice(0, 19)]);
    });

    s.on('agent_heartbeat', (heartbeat) => {
      setAgentHeartbeats((prev) => ({
        ...prev,
        [heartbeat.agentID]: heartbeat,
      }));
    });

    setSocket(s);

    return () => {
      s.disconnect();
    };
  }, []);

  const dismissEscalationAlert = () => setEscalationAlert(null);

  return (
    <SocketContext.Provider
      value={{
        socket,
        connected,
        bleTelemetry,
        rfidTelemetry,
        escalationAlert,
        dismissEscalationAlert,
        recentAlerts,
        agentHeartbeats,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) throw new Error('useSocket must be used within a SocketProvider');
  return context;
}

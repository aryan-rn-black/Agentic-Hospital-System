// Base Autonomous Agent Class with perceive, decide, act loops
export class AutonomousAgent {
  constructor(agentID, name, role, loopIntervalMs = 5000) {
    this.agentID = agentID;
    this.name = name;
    this.role = role;
    this.status = 'Active';
    this.loopIntervalMs = loopIntervalMs;
    this.lastPerceived = 'Agent initialized';
    this.lastDecision = 'Standby for sensory perception';
    this.actionCount = 0;
    this.timer = null;
    this.io = null;
  }

  setIO(io) {
    this.io = io;
  }

  start() {
    if (this.timer) clearInterval(this.timer);
    this.status = 'Active';
    this.timer = setInterval(() => this.cycle(), this.loopIntervalMs);
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.status = 'Idle';
  }

  cycle() {
    try {
      const sensoryData = this.perceive();
      const decision = this.decide(sensoryData);
      this.act(decision);
      this.actionCount++;
    } catch (err) {
      console.error(`[Agent ${this.name}] Error in cycle:`, err.message);
    }
  }

  perceive() {
    throw new Error('perceive() must be implemented by subclass');
  }

  decide(sensoryData) {
    throw new Error('decide() must be implemented by subclass');
  }

  act(decision) {
    throw new Error('act() must be implemented by subclass');
  }

  broadcastHeartbeat() {
    if (this.io) {
      this.io.emit('agent_heartbeat', {
        agentID: this.agentID,
        name: this.name,
        role: this.role,
        status: this.status,
        lastPerceived: this.lastPerceived,
        lastDecision: this.lastDecision,
        actionCount: this.actionCount,
        timestamp: new Date().toISOString(),
      });
    }
  }
}

import { AutonomousAgent } from './AutonomousAgent.js';
import { auditLogger } from '../services/auditLogger.js';

const FLOOR_HEIGHT = 4.2;

// Hospital Navigation Nodes across 3D Campus & Tower
const HOSPITAL_NODES = {
  // Campus Blocks
  'NODE-B1-PARK': { name: 'Visitor Parking (B1)', floor: 'G', x: -37.5, y: 0.5, z: -37.5, type: 'campus' },
  'NODE-B3-AMB': { name: 'Ambulance Bay (B3)', floor: 'G', x: 12.5, y: 0.5, z: -37.5, type: 'campus' },
  'NODE-B11-PORTICO': { name: 'Grand Entrance Portico (B11)', floor: 'G', x: 12.5, y: 0.5, z: 12.5, type: 'campus' },

  // Ground Floor Interior
  'NODE-G-ENTRANCE': { name: 'Reception Main Doors', floor: 'G', x: 0.0, y: 1.65, z: 9.0, type: 'interior' },
  'NODE-G-LOUNGE': { name: 'Reception Waiting Lounge', floor: 'G', x: 0.0, y: 1.65, z: 4.5, type: 'interior' },
  'NODE-G-DESK': { name: 'Reception Desk & Admitting', floor: 'G', x: 1.5, y: 1.65, z: 0.0, type: 'interior' },
  'NODE-G-PHARM': { name: 'Outpatient Pharmacy (G-PHARM)', floor: 'G', x: -9.0, y: 1.65, z: 7.0, type: 'interior' },
  'NODE-G-ER': { name: 'Emergency Trauma Triage (G-ER)', floor: 'G', x: 10.0, y: 1.65, z: 7.0, type: 'interior' },
  'NODE-G-LIFT-DOOR': { name: 'Reception Smart Lift Landing Door', floor: 'G', x: 6.8, y: 1.65, z: -8.0, type: 'elevator_door' },
  'NODE-LIFT-CABIN-G': { name: 'Smart Elevator Cabin A (Ground)', floor: 'G', x: 6.8, y: 1.65, z: -10.5, type: 'elevator' },

  // Floor 1 (Upper Radiology & MRI)
  'NODE-LIFT-CABIN-F1': { name: 'Smart Elevator Cabin A (Floor 1)', floor: 'F1', x: 6.8, y: 1 * FLOOR_HEIGHT + 1.65, z: -10.5, type: 'elevator' },
  'NODE-F1-LIFT-DOOR': { name: 'Floor 1 Lift Landing Door', floor: 'F1', x: 6.8, y: 1 * FLOOR_HEIGHT + 1.65, z: -8.0, type: 'elevator_door' },
  'NODE-F1-HALLWAY': { name: 'Upper Floor 1 Central Radiology Concourse', floor: 'F1', x: 0.0, y: 1 * FLOOR_HEIGHT + 1.65, z: -4.0, type: 'interior' },
  'NODE-F1-MRI': { name: '3T High-Field MRI Scanner Suite', floor: 'F1', x: -9.0, y: 1 * FLOOR_HEIGHT + 1.65, z: -7.0, type: 'destination' },
  'NODE-F1-CT': { name: '64-Slice CT Scan & Fluoroscopy Suite', floor: 'F1', x: 9.0, y: 1 * FLOOR_HEIGHT + 1.65, z: -7.0, type: 'destination' },
  'NODE-F1-LAB': { name: 'Pathology Diagnostics & Blood Bank', floor: 'F1', x: 9.0, y: 1 * FLOOR_HEIGHT + 1.65, z: 7.0, type: 'destination' },

  // Floor 2 (Surgery & ICU)
  'NODE-LIFT-CABIN-F2': { name: 'Smart Elevator Cabin A (Floor 2)', floor: 'F2', x: 6.8, y: 2 * FLOOR_HEIGHT + 1.65, z: -10.5, type: 'elevator' },
  'NODE-F2-LIFT-DOOR': { name: 'Floor 2 Lift Landing Door', floor: 'F2', x: 6.8, y: 2 * FLOOR_HEIGHT + 1.65, z: -8.0, type: 'elevator_door' },
  'NODE-F2-ICU': { name: 'Critical Intensive Care Unit (ICU)', floor: 'F2', x: -9.0, y: 2 * FLOOR_HEIGHT + 1.65, z: 7.0, type: 'destination' },
  'NODE-F2-OT1': { name: 'Operating Theatre 1 & 2', floor: 'F2', x: -9.0, y: 2 * FLOOR_HEIGHT + 1.65, z: -7.0, type: 'destination' },

  // Floor 3 (Wards)
  'NODE-LIFT-CABIN-F3': { name: 'Smart Elevator Cabin A (Floor 3)', floor: 'F3', x: 6.8, y: 3 * FLOOR_HEIGHT + 1.65, z: -10.5, type: 'elevator' },
  'NODE-F3-WARD': { name: 'Semi-Private Inpatient Wards (F3)', floor: 'F3', x: -8.0, y: 3 * FLOOR_HEIGHT + 1.65, z: -6.0, type: 'destination' },

  // Floor 4 (VIP)
  'NODE-LIFT-CABIN-F4': { name: 'Smart Elevator Cabin A (Floor 4)', floor: 'F4', x: 6.8, y: 4 * FLOOR_HEIGHT + 1.65, z: -10.5, type: 'elevator' },
  'NODE-F4-VIP': { name: 'Presidential VIP Suites (F4)', floor: 'F4', x: -9.0, y: 4 * FLOOR_HEIGHT + 1.65, z: -7.0, type: 'destination' },

  // Floor 5 (Rehab)
  'NODE-LIFT-CABIN-F5': { name: 'Smart Elevator Cabin A (Floor 5)', floor: 'F5', x: 6.8, y: 5 * FLOOR_HEIGHT + 1.65, z: -10.5, type: 'elevator' },
  'NODE-F5-REHAB': { name: 'Physical Therapy & Rehab Gymnasium (F5)', floor: 'F5', x: -8.0, y: 5 * FLOOR_HEIGHT + 1.65, z: -6.0, type: 'destination' },

  // Floor 6 (Admin & Dining)
  'NODE-LIFT-CABIN-F6': { name: 'Smart Elevator Cabin A (Floor 6)', floor: 'F6', x: 6.8, y: 6 * FLOOR_HEIGHT + 1.65, z: -10.5, type: 'elevator' },
  'NODE-F6-DINING': { name: 'Hospital Cafeteria & Terrace (F6)', floor: 'F6', x: 8.0, y: 6 * FLOOR_HEIGHT + 1.65, z: -6.0, type: 'destination' },

  // Roof Helipad (R)
  'NODE-LIFT-CABIN-R': { name: 'Smart Elevator Cabin A (Helipad R)', floor: 'R', x: 6.8, y: 7 * FLOOR_HEIGHT + 1.65, z: -10.5, type: 'elevator' },
  'NODE-R-HELIPAD': { name: 'Rooftop Helipad Touchdown Deck', floor: 'R', x: 0.0, y: 7 * FLOOR_HEIGHT + 1.65, z: 0.0, type: 'destination' },
};

export class RoutingAgent extends AutonomousAgent {
  constructor() {
    super('agt-routing', 'RoutingAgent', 'Indoor 3D Navigation & Accessible Wayfinding', 3000);
  }

  perceive() {
    this.lastPerceived = 'RoutingAgent online. Spatial coordinate graph synchronized with 3D Digital Twin.';
    return { status: 'READY' };
  }

  decide(sensoryData) {
    this.lastDecision = 'Active spatial wayfinding matrix ready for CatmullRom indoor route requests.';
    return { actionType: 'READY' };
  }

  act(decision) {
    this.broadcastHeartbeat();
  }

  // Calculate step-by-step indoor route
  computeRoute(originNodeKey, destinationNodeKey, accessibleMode = true) {
    const origin = HOSPITAL_NODES[originNodeKey] || HOSPITAL_NODES['NODE-G-LOUNGE'];
    const destination = HOSPITAL_NODES[destinationNodeKey] || HOSPITAL_NODES['NODE-F1-MRI'];

    const pathNodes = [];
    const instructions = [];

    // Always start at origin
    pathNodes.push(origin);
    instructions.push(`Depart from ${origin.name}.`);

    // If different floors, route via Smart Reception Elevator
    if (origin.floor !== destination.floor) {
      if (origin.floor === 'G') {
        pathNodes.push(HOSPITAL_NODES['NODE-G-LIFT-DOOR']);
        instructions.push('Proceed straight towards the Smart Reception Lift landing doors.');

        pathNodes.push(HOSPITAL_NODES['NODE-LIFT-CABIN-G']);
        instructions.push('Enter Smart Elevator Cabin A.');

        const liftDestKey = `NODE-LIFT-CABIN-${destination.floor}`;
        if (HOSPITAL_NODES[liftDestKey]) {
          pathNodes.push(HOSPITAL_NODES[liftDestKey]);
          instructions.push(`Ride elevator smoothly to ${destination.floor}.`);
        }

        const liftDoorKey = `NODE-${destination.floor}-LIFT-DOOR`;
        if (HOSPITAL_NODES[liftDoorKey]) {
          pathNodes.push(HOSPITAL_NODES[liftDoorKey]);
          instructions.push(`Step out onto ${destination.floor} concourse.`);
        }
      }
    }

    // Connect to destination corridor if floor 1
    if (destination.floor === 'F1' && destinationNodeKey === 'NODE-F1-MRI') {
      pathNodes.push(HOSPITAL_NODES['NODE-F1-HALLWAY']);
      instructions.push('Follow corridor west towards the 3T High-Field MRI Scanner Suite.');
    }

    pathNodes.push(destination);
    instructions.push(`Arrive at destination: ${destination.name}.`);

    // Build 3D coordinates array for CatmullRomCurve3
    const curvePoints = pathNodes.map(n => ({ x: n.x, y: n.y, z: n.z }));

    const routeResult = {
      routeID: `RTE-${Date.now().toString().slice(-4)}`,
      origin: origin.name,
      destination: destination.name,
      accessibleMode,
      totalWaypoints: curvePoints.length,
      estimatedWalkTimeSeconds: curvePoints.length * 8,
      instructions,
      curvePoints,
      timestamp: new Date().toISOString(),
    };

    auditLogger.log(
      { userID: this.agentID, name: this.name, role: 'AutonomousRoutingAgent' },
      'INDOOR_ROUTE_COMPUTED',
      { origin: origin.name, destination: destination.name, accessibleMode }
    );

    return routeResult;
  }

  getAvailableDestinations() {
    return Object.entries(HOSPITAL_NODES).map(([key, val]) => ({
      key,
      name: val.name,
      floor: val.floor,
      coordinates: { x: val.x, y: val.y, z: val.z },
    }));
  }
}

export const routingAgent = new RoutingAgent();

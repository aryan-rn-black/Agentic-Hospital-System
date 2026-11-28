// Simulated MQTT / IoT Event Stream for BLE Indoor Beacons & RFID Surgical Trays

class IoTSimulator {
  constructor() {
    this.io = null;
    this.timer = null;
    this.currentWaypointIndex = 0;

    this.simulatedWaypoints = [
      { floor: 'G', x: 0, y: 1.65, z: 5.5, zone: 'Ground Grand Reception & Lounge' },
      { floor: 'G', x: 4.5, y: 1.65, z: 0.0, zone: 'Ground Reception Hallway' },
      { floor: 'G', x: 6.8, y: 1.65, z: -8.5, zone: 'Reception Smart Lift Landing Door' },
      { floor: 'Cabin', x: 6.8, y: 3.5, z: -10.5, zone: 'Smart Lift Cabin A (Ascending)' },
      { floor: 'F1', x: 6.8, y: 5.85, z: -6.5, zone: 'Upper Floor 1 Radiology Corridor' },
      { floor: 'F1', x: -9.0, y: 5.85, z: -7.0, zone: '3T High-Field MRI Scanner Suite' },
      { floor: 'F2', x: -9.0, y: 10.05, z: 7.0, zone: 'Floor 2 Intensive Care Unit (ICU)' },
      { floor: 'F2', x: 0.0, y: 10.05, z: -7.0, zone: 'Operating Theatre 1 & 2 Surgical Corridor' },
    ];

    this.rfidEvents = [
      { tag: 'RFID-TRAY-9901', item: 'Coronary Angiography Sterile Tray', location: 'OT-1 Preparation Bay', status: 'Sterile Verified (134°C Autoclave Passed)' },
      { tag: 'RFID-STENT-3018', item: 'Drug-Eluting Stent Kit (3.0 x 18mm)', location: 'Cath Lab Implants Vault', status: 'RFID Proximity Scan Active' },
      { tag: 'RFID-TRAY-4412', item: 'Laparoscopic Cholecystectomy Set', location: 'CSSD Packaging Cleanroom', status: 'Biochemical Indicator Positive' },
      { tag: 'RFID-TRAY-8823', item: 'Orthopedic Arthroplasty Tray', location: 'CSSD Autoclave Chamber 2', status: 'Sterilization Cycle Complete' },
    ];
    this.currentRfidIndex = 0;
  }

  init(io) {
    this.io = io;
    this.timer = setInterval(() => this.pulseIoTStream(), 4000);
    console.log('[IoTSimulator] Simulated MQTT/IoT BLE & RFID Event Stream Active (4s interval).');
  }

  pulseIoTStream() {
    if (!this.io) return;

    // 1. Emit BLE Beacon Telemetry
    const wp = this.simulatedWaypoints[this.currentWaypointIndex];
    this.currentWaypointIndex = (this.currentWaypointIndex + 1) % this.simulatedWaypoints.length;

    const blePayload = {
      beaconID: 'BLE-AHS-PATIENT-01',
      subject: 'Simulated Patient Telemetry Badge (Johnathan Vance)',
      role: 'Patient',
      floor: wp.floor,
      coordinates: { x: wp.x, y: wp.y, z: wp.z },
      zone: wp.zone,
      signalStrengthDbm: -58 + Math.floor(Math.random() * 8 - 4),
      battery: '94%',
      timestamp: new Date().toISOString(),
    };

    this.io.emit('ble_beacon_telemetry', blePayload);

    // 2. Emit RFID Surgical Tray Scan
    const rfidItem = this.rfidEvents[this.currentRfidIndex];
    this.currentRfidIndex = (this.currentRfidIndex + 1) % this.rfidEvents.length;

    const rfidPayload = {
      readerID: 'RFID-GATEWAY-CSSD-OT',
      rfidTag: rfidItem.tag,
      itemName: rfidItem.item,
      location: rfidItem.location,
      status: rfidItem.status,
      timestamp: new Date().toISOString(),
    };

    this.io.emit('rfid_telemetry', rfidPayload);
  }
}

export const iotSimulator = new IoTSimulator();

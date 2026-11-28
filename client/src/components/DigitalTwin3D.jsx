import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { gsap } from 'gsap';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { api } from '../services/api';
import {
  Compass,
  Footprints,
  Maximize2,
  Minimize2,
  Layers,
  Sparkles,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  X,
  CheckCircle2,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ShieldAlert,
  Building,
  HeartPulse,
  Pill,
  Bed,
  PackageCheck,
  Search,
  Check,
  Play,
  RotateCcw,
  DoorOpen,
  ArrowUpDown,
  Car,
  TreePine,
  Activity,
  AlertTriangle,
} from 'lucide-react';

const FLOOR_HEIGHT = 4.2;
const HUMAN_EYE_HEIGHT = 1.65;
const THEMES = ['Daylight', 'Sunset', 'Cyber Night', 'Blueprint'];

export default function DigitalTwin3D({ onNavigateToSection = null }) {
  const containerRef = useRef(null);
  const { user, demoLogin } = useAuth();
  const { socket, bleTelemetry, rfidTelemetry } = useSocket();

  // Mode and view state
  const [isHumanWalkMode, setIsHumanWalkMode] = useState(true); // Starts right inside the Designer Reception Lounge
  const [currentSelectedFloor, setCurrentSelectedFloor] = useState('ALL');
  const [currentHumanFloor, setCurrentHumanFloor] = useState(0);
  const [currentSelectedBlock, setCurrentSelectedBlock] = useState(null);
  const [currentTab, setCurrentTab] = useState('floors'); // 'floors' | 'blocks'
  const [isExploded, setIsExploded] = useState(false);
  const [currentThemeIndex, setCurrentThemeIndex] = useState(0);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [isFullScreen, setIsFullScreen] = useState(false);

  // Inspector and Navigation state
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilterTag, setActiveFilterTag] = useState('ALL');
  const [activeNavTarget, setActiveNavTarget] = useState(null);
  const [turnInstructions, setTurnInstructions] = useState([]);
  const [elevatorModalOpen, setElevatorModalOpen] = useState(false);
  const [currentLiftFloor, setCurrentLiftFloor] = useState(0);

  // Automated Journey State
  const [journeyActive, setJourneyActive] = useState(false);
  const [journeyTitle, setJourneyTitle] = useState('');
  const [journeyDesc, setJourneyDesc] = useState('');
  const [journeyProgress, setJourneyProgress] = useState(0);

  // Live Application Demonstration Drawers / Modals
  const [demoModal, setDemoModal] = useState(null); // 'NSTEMI' | 'DOCTOR_REVIEW' | 'BED_MATRIX' | 'CSSD_RFID' | 'AUDIT_VERIFY' | 'PRESCRIPTION'
  const [activeDraft, setActiveDraft] = useState(null);
  const [doctorNotes, setDoctorNotes] = useState('');
  const [auditVerifyResult, setAuditVerifyResult] = useState(null);
  const [allBeds, setAllBeds] = useState([]);
  const [allInventory, setAllInventory] = useState([]);
  const [allRefillOrders, setAllRefillOrders] = useState([]);

  // Three.js instances refs
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const controlsRef = useRef(null);
  const floorGroupsRef = useRef({});
  const blockMeshMapRef = useRef({});
  const interactiveObjectsRef = useRef([]);
  const floorLandingDoorsRef = useRef({});
  const liftCabinRef = useRef(null);
  const liftCableRef = useRef(null);
  const helicopterRotorRef = useRef(null);
  const activeNavCurveRef = useRef(null);
  const navigationPathMeshRef = useRef(null);
  const navigationPulseMeshRef = useRef(null);
  const bleMarkerMeshRef = useRef(null);
  const ambientLightRef = useRef(null);
  const dirLightRef = useRef(null);

  // Human walk state
  const humanPosRef = useRef(new THREE.Vector3(0, HUMAN_EYE_HEIGHT, 5.5));
  const humanEulerRef = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));
  const walkKeysRef = useRef({ forward: false, backward: false, left: false, right: false, isSprinting: false });
  const isPointerLockedRef = useRef(false);
  const headBobTimerRef = useRef(0);
  const isAutomatedJourneyRef = useRef(false);

  // Audio Context
  const audioCtxRef = useRef(null);

  // --- AUDIO SYNTHESIZERS ---
  const initAudio = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
  };

  const playClickSound = () => {
    if (!audioEnabled) return;
    initAudio();
    try {
      const osc = audioCtxRef.current.createOscillator();
      const gain = audioCtxRef.current.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, audioCtxRef.current.currentTime);
      gain.gain.setValueAtTime(0.08, audioCtxRef.current.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtxRef.current.currentTime + 0.04);
      osc.connect(gain);
      gain.connect(audioCtxRef.current.destination);
      osc.start();
      osc.stop(audioCtxRef.current.currentTime + 0.04);
    } catch {}
  };

  const playElevatorChime = () => {
    if (!audioEnabled) return;
    initAudio();
    try {
      const osc = audioCtxRef.current.createOscillator();
      const gain = audioCtxRef.current.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(587.33, audioCtxRef.current.currentTime);
      osc.frequency.setValueAtTime(880.0, audioCtxRef.current.currentTime + 0.15);
      gain.gain.setValueAtTime(0.12, audioCtxRef.current.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtxRef.current.currentTime + 0.6);
      osc.connect(gain);
      gain.connect(audioCtxRef.current.destination);
      osc.start();
      osc.stop(audioCtxRef.current.currentTime + 0.6);
    } catch {}
  };

  const playChimeSound = () => {
    if (!audioEnabled) return;
    initAudio();
    try {
      const osc = audioCtxRef.current.createOscillator();
      const gain = audioCtxRef.current.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, audioCtxRef.current.currentTime);
      osc.frequency.setValueAtTime(659.25, audioCtxRef.current.currentTime + 0.1);
      osc.frequency.setValueAtTime(783.99, audioCtxRef.current.currentTime + 0.2);
      gain.gain.setValueAtTime(0.1, audioCtxRef.current.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtxRef.current.currentTime + 0.5);
      osc.connect(gain);
      gain.connect(audioCtxRef.current.destination);
      osc.start();
      osc.stop(audioCtxRef.current.currentTime + 0.5);
    } catch {}
  };

  // --- INITIALIZE THREE.JS SCENE ---
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf1f5f9);
    scene.fog = new THREE.FogExp2(0xf1f5f9, 0.003);
    sceneRef.current = scene;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 800);
    camera.position.copy(humanPosRef.current);
    camera.quaternion.setFromEuler(humanEulerRef.current);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2 - 0.02;
    controls.minDistance = 2;
    controls.maxDistance = 250;
    controls.target.set(0, 1.4, -4);
    controls.enabled = false; // Starts in Human Walk Mode
    controlsRef.current = controls;

    // Lighting
    const amb = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(amb);
    ambientLightRef.current = amb;

    const dir = new THREE.DirectionalLight(0xfffaed, 1.35);
    dir.position.set(70, 95, 50);
    dir.castShadow = true;
    dir.shadow.mapSize.width = 2048;
    dir.shadow.mapSize.height = 2048;
    scene.add(dir);
    dirLightRef.current = dir;

    const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.45);
    fillLight.position.set(-60, 45, -60);
    scene.add(fillLight);

    // Live BLE Beacon Position Marker Mesh
    const bleGroup = new THREE.Group();
    const bleOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    const bleRing = new THREE.Mesh(
      new THREE.RingGeometry(0.5, 0.7, 24),
      new THREE.MeshBasicMaterial({ color: 0x0284c7, side: THREE.DoubleSide })
    );
    bleRing.rotation.x = -Math.PI / 2;
    bleGroup.add(bleOrb, bleRing);
    bleGroup.position.set(0, 1.65, 5.5);
    scene.add(bleGroup);
    bleMarkerMeshRef.current = bleGroup;

    // Construct 3D Campus & Tower
    build16CampusBlocks(scene);
    buildHospitalTowerFloors(scene);
    buildSmartReceptionElevatorCore(scene);

    // Initial data load for live demonstrations
    loadLiveBackendData();

    // Event Listeners
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const onPointerDown = (event) => {
      if (walkKeysRef.current.isWalkingMode) return;
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(interactiveObjectsRef.current, true);

      if (intersects.length > 0) {
        let hit = intersects[0].object;
        while (hit && !hit.userData.isElevatorDoor && !hit.userData.isCampusBlock && !hit.userData.isRoom && hit.parent) {
          hit = hit.parent;
        }

        if (hit && hit.userData.isElevatorDoor) {
          setElevatorModalOpen(true);
          playClickSound();
        } else if (hit && hit.userData.isCampusBlock) {
          focusOnCampusBlock(hit.userData.blockId);
        } else if (hit && hit.userData.isRoom) {
          setSelectedRoom(hit.userData.data);
          playClickSound();
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    // Pointer lock for First-Person Walk Look
    const onCanvasClick = () => {
      if (walkKeysRef.current.isWalkingMode && !isPointerLockedRef.current && !isAutomatedJourneyRef.current) {
        renderer.domElement.requestPointerLock?.();
      }
    };
    renderer.domElement.addEventListener('click', onCanvasClick);

    const onPointerLockChange = () => {
      isPointerLockedRef.current = document.pointerLockElement === renderer.domElement;
    };
    document.addEventListener('pointerlockchange', onPointerLockChange);

    const onMouseMove = (e) => {
      if (!walkKeysRef.current.isWalkingMode || !isPointerLockedRef.current || isAutomatedJourneyRef.current) return;
      humanEulerRef.current.y -= (e.movementX || 0) * 0.0024;
      humanEulerRef.current.x -= (e.movementY || 0) * 0.0024;
      humanEulerRef.current.x = Math.max(-Math.PI / 2.3, Math.min(Math.PI / 2.3, humanEulerRef.current.x));
    };
    document.addEventListener('mousemove', onMouseMove);

    // Keyboard controls
    const onKeyDown = (e) => {
      if (!walkKeysRef.current.isWalkingMode) return;
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          walkKeysRef.current.forward = true;
          break;
        case 'KeyS':
        case 'ArrowDown':
          walkKeysRef.current.backward = true;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          walkKeysRef.current.left = true;
          break;
        case 'KeyD':
        case 'ArrowRight':
          walkKeysRef.current.right = true;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          walkKeysRef.current.isSprinting = true;
          break;
        case 'KeyE':
          setElevatorModalOpen(true);
          break;
      }
    };

    const onKeyUp = (e) => {
      if (!walkKeysRef.current.isWalkingMode) return;
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          walkKeysRef.current.forward = false;
          break;
        case 'KeyS':
        case 'ArrowDown':
          walkKeysRef.current.backward = false;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          walkKeysRef.current.left = false;
          break;
        case 'KeyD':
        case 'ArrowRight':
          walkKeysRef.current.right = false;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          walkKeysRef.current.isSprinting = false;
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Animation Loop
    let animId;
    let lastTime = performance.now();
    let navPulseTime = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const now = performance.now();
      const delta = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      // Helicopter rotor
      if (helicopterRotorRef.current) {
        helicopterRotorRef.current.rotation.y += 0.35;
      }

      // CatmullRom pulsating beacon
      if (activeNavCurveRef.current && navigationPulseMeshRef.current) {
        navPulseTime = (navPulseTime + 0.006) % 1.0;
        const pt = activeNavCurveRef.current.getPointAt(navPulseTime);
        if (pt) navigationPulseMeshRef.current.position.copy(pt);
      }

      // Human walk or Orbit controls
      if (walkKeysRef.current.isWalkingMode && !isAutomatedJourneyRef.current) {
        updateHumanWalkPhysics(delta, camera);
      } else if (!walkKeysRef.current.isWalkingMode) {
        controls.update();
      }

      renderer.render(scene, camera);
    };

    walkKeysRef.current.isWalkingMode = true;
    animate();

    // Resize Handler
    const handleResize = () => {
      if (!containerRef.current || !rendererRef.current || !cameraRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('click', onCanvasClick);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.dispose();
    };
  }, []);

  // Update BLE marker mesh in 3D when socket broadcasts telemetry
  useEffect(() => {
    if (bleTelemetry && bleMarkerMeshRef.current && bleTelemetry.coordinates) {
      gsap.to(bleMarkerMeshRef.current.position, {
        x: bleTelemetry.coordinates.x,
        y: bleTelemetry.coordinates.y || 1.65,
        z: bleTelemetry.coordinates.z,
        duration: 2.0,
        ease: 'power1.out',
      });
    }
  }, [bleTelemetry]);

  // Load backend records for demonstrations
  const loadLiveBackendData = async () => {
    try {
      const [draftsRes, bedsRes, invRes, ordersRes] = await Promise.all([
        api.getDiagnosticDrafts(),
        api.getBeds(),
        api.getInventory(),
        api.getRefillOrders(),
      ]);
      if (draftsRes.drafts && draftsRes.drafts.length > 0) {
        setActiveDraft(draftsRes.drafts[0]);
        setDoctorNotes(draftsRes.drafts[0].doctorNotes || '');
      }
      setAllBeds(bedsRes.beds || []);
      setAllInventory(invRes.inventory || []);
      setAllRefillOrders(ordersRes.orders || []);
    } catch (err) {
      console.warn('Backend connection note:', err.message);
    }
  };

  // --- SUBROUTINES: 3D CAMPUS & ARCHITECTURAL BUILDERS ---
  const build16CampusBlocks = (scene) => {
    const campusGroup = new THREE.Group();
    campusGroup.name = 'campus_16_blocks';

    const baseGeo = new THREE.BoxGeometry(120, 2, 120);
    const baseMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.95 });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = -1.0;
    baseMesh.receiveShadow = true;
    campusGroup.add(baseMesh);

    const roadGeo = new THREE.PlaneGeometry(114, 114);
    const roadMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 });
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.y = 0.01;
    campusGroup.add(roadMesh);

    createCampusRoadNetwork(campusGroup);

    CAMPUS_BLOCKS_DATA.forEach((block) => {
      const bGroup = new THREE.Group();
      bGroup.position.set(block.x, 0.05, block.z);
      bGroup.name = `block_${block.id}`;

      const curbGeo = new THREE.BoxGeometry(block.width, 0.25, block.depth);
      const curbMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
      const curb = new THREE.Mesh(curbGeo, curbMat);
      curb.position.y = 0.12;
      bGroup.add(curb);

      if (block.isParking) {
        const asphalt = new THREE.Mesh(
          new THREE.PlaneGeometry(block.width - 0.8, block.depth - 0.8),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 })
        );
        asphalt.rotation.x = -Math.PI / 2;
        asphalt.position.y = 0.26;
        bGroup.add(asphalt);
        createParkingMarkings(bGroup, block);
        createParkedCars(bGroup, block);
        if (block.evBays > 0) createEVChargingStations(bGroup, block);
        if (block.id === 2) createSolarCanopy(bGroup, block.width - 2, block.depth - 4);
      } else if (block.type === 'GARDEN') {
        const turf = new THREE.Mesh(
          new THREE.BoxGeometry(block.width - 0.8, 0.2, block.depth - 0.8),
          new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 })
        );
        turf.position.y = 0.24;
        bGroup.add(turf);
        createGardenFlora(bGroup);
        if (block.id === 5) createWaterFountain(bGroup);
      } else if (block.type === 'FACILITY') {
        const bld = new THREE.Mesh(
          new THREE.BoxGeometry(block.width - 4, 3.2, block.depth - 4),
          new THREE.MeshStandardMaterial({ color: 0x1e293b })
        );
        bld.position.y = 1.8;
        bGroup.add(bld);
      } else {
        const plaza = new THREE.Mesh(
          new THREE.PlaneGeometry(block.width - 0.8, block.depth - 0.8),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
        );
        plaza.rotation.x = -Math.PI / 2;
        plaza.position.y = 0.26;
        bGroup.add(plaza);
        if (block.id === 11) createGrandEntrancePortico(bGroup);
      }

      const signMesh = create3DBlockSign(block.id, block.name, block.isParking);
      signMesh.position.set(0, 0.45, block.depth / 2 - 1.2);
      bGroup.add(signMesh);

      const hitMesh = new THREE.Mesh(new THREE.BoxGeometry(block.width, 0.5, block.depth), new THREE.MeshBasicMaterial({ visible: false }));
      hitMesh.position.y = 0.25;
      hitMesh.userData = { isCampusBlock: true, blockId: block.id, data: block };
      bGroup.add(hitMesh);
      interactiveObjectsRef.current.push(hitMesh);

      campusGroup.add(bGroup);
      blockMeshMapRef.current[block.id] = bGroup;
    });

    createCampusStreetLamps(campusGroup);
    scene.add(campusGroup);
  };

  const createCampusRoadNetwork = (parent) => {
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const zebraMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

    const line1 = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 100), lineMat);
    line1.rotation.x = -Math.PI / 2;
    line1.position.set(0, 0.02, 0);
    parent.add(line1);

    const line2 = new THREE.Mesh(new THREE.PlaneGeometry(100, 0.3), lineMat);
    line2.rotation.x = -Math.PI / 2;
    line2.position.set(0, 0.02, 0);
    parent.add(line2);

    [[-24, 0], [24, 0], [0, -24], [0, 24], [12.5, 24]].forEach(([cx, cz]) => {
      for (let i = -3; i <= 3; i++) {
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 3.2), zebraMat);
        stripe.rotation.x = -Math.PI / 2;
        stripe.position.set(cx + i * 1.0, 0.025, cz);
        parent.add(stripe);
      }
    });
  };

  const createCampusStreetLamps = (parent) => {
    const lampPositions = [
      [-25, -25], [25, -25], [-25, 25], [25, 25], [0, -48], [0, 48], [-48, 0], [48, 0], [12.5, 30],
    ];
    const poleGeo = new THREE.CylinderGeometry(0.1, 0.12, 5.0, 8);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8 });
    const headGeo = new THREE.BoxGeometry(0.5, 0.2, 1.0);
    const headMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });

    lampPositions.forEach(([lx, lz]) => {
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(lx, 2.5, lz);
      parent.add(pole);
      const head = new THREE.Mesh(headGeo, headMat);
      head.position.set(lx, 5.0, lz);
      parent.add(head);
      const spot = new THREE.PointLight(0xfef08a, 0.6, 18);
      spot.position.set(lx, 4.8, lz);
      parent.add(spot);
    });
  };

  const createGrandEntrancePortico = (bGroup) => {
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.4, 8),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.6, roughness: 0.2 })
    );
    canopy.position.set(0, 4.2, -6);
    bGroup.add(canopy);

    const colGeo = new THREE.CylinderGeometry(0.25, 0.25, 4.2, 12);
    const colMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7 });
    [[-7, -3], [7, -3]].forEach(([px, pz]) => {
      const col = new THREE.Mesh(colGeo, colMat);
      col.position.set(px, 2.1, pz);
      bGroup.add(col);
    });
  };

  const createParkingMarkings = (parent, block) => {
    const lineMat = new THREE.MeshBasicMaterial({ color: block.id === 3 ? 0xf43f5e : 0xf8fafc });
    for (let r = 0; r < 2; r++) {
      const zOffset = r === 0 ? -5.5 : 5.5;
      for (let c = 0; c < 5; c++) {
        const xOffset = -6 + c * 3;
        const lineMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.12), lineMat);
        lineMesh.rotation.x = -Math.PI / 2;
        lineMesh.position.set(xOffset, 0.27, zOffset + (r === 0 ? -2.25 : 2.25));
        parent.add(lineMesh);
      }
    }
  };

  const createParkedCars = (parent, block) => {
    const colors = [0x38bdf8, 0xef4444, 0xf59e0b, 0x10b981, 0xe2e8f0, 0x1e293b];
    for (let r = 0; r < 2; r++) {
      const zOffset = r === 0 ? -5.5 : 5.5;
      for (let c = 0; c < 5; c++) {
        if (Math.random() > 0.75) continue;
        const xOffset = -6 + c * 3;
        const car = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(1.9, 0.65, 3.8),
          new THREE.MeshStandardMaterial({ color: colors[(c + r * 3) % colors.length], metalness: 0.3 })
        );
        body.position.y = 0.55;
        const cabin = new THREE.Mesh(
          new THREE.BoxGeometry(1.6, 0.5, 2.0),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.8 })
        );
        cabin.position.set(0, 1.0, -0.2);
        car.add(body, cabin);
        car.position.set(xOffset, 0.27, zOffset);
        parent.add(car);
      }
    }
  };

  const createEVChargingStations = (parent) => {
    for (let i = 0; i < 4; i++) {
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 1.2, 0.4),
        new THREE.MeshStandardMaterial({ color: 0x0284c7 })
      );
      pillar.position.set(-7 + i * 4.5, 0.8, -9);
      parent.add(pillar);
    }
  };

  const createSolarCanopy = (parent, w, d) => {
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.15, d),
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.8 })
    );
    canopy.position.y = 2.8;
    parent.add(canopy);
  };

  const createGardenFlora = (parent) => {
    [[-6, -6], [6, -6], [-5, 6], [6, 5]].forEach(([tx, tz]) => {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.3, 1.8, 6),
        new THREE.MeshStandardMaterial({ color: 0x5c3a21 })
      );
      trunk.position.set(tx, 1.0, tz);
      const foliage = new THREE.Mesh(
        new THREE.ConeGeometry(1.6, 2.6, 7),
        new THREE.MeshStandardMaterial({ color: 0x16a34a })
      );
      foliage.position.set(tx, 2.6, tz);
      parent.add(trunk, foliage);
    });
  };

  const createWaterFountain = (parent) => {
    const basin = new THREE.Mesh(
      new THREE.CylinderGeometry(3.5, 3.8, 0.6, 24),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1 })
    );
    basin.position.set(0, 0.3, 0);
    parent.add(basin);
  };

  const create3DBlockSign = (blockId, name, isParking) => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(7, 11, 20, 0.9)';
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = isParking ? '#10b981' : '#38bdf8';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 88);
    ctx.fillStyle = isParking ? '#34d399' : '#38bdf8';
    ctx.font = 'bold 36px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`BLOCK B${blockId}`, 128, 38);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(isParking ? 'PARKING PLAZA' : 'CAMPUS FACILITY', 128, 70);

    const tex = new THREE.CanvasTexture(canvas);
    const signPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 1.6),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })
    );
    signPlane.rotation.x = -Math.PI / 4;
    return signPlane;
  };

  // Build 8 Hospital Tower Floors
  const buildHospitalTowerFloors = (scene) => {
    const floorKeys = [0, 1, 2, 3, 4, 5, 6, 7];

    floorKeys.forEach((floorId) => {
      const fGroup = new THREE.Group();
      const floorY = floorId * FLOOR_HEIGHT;
      fGroup.position.set(0, floorY, 0);
      fGroup.name = `floor_${floorId}`;
      fGroup.userData = { floorId, baseY: floorY };

      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(32, 0.35, 32),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.2 })
      );
      slab.position.y = 0.18;
      fGroup.add(slab);

      // Glass wall envelope
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.12,
        roughness: 0.1,
        metalness: 0.8,
      });
      const wallH = FLOOR_HEIGHT - 0.4;
      const wallN = new THREE.Mesh(new THREE.PlaneGeometry(31, wallH), glassMat);
      wallN.position.set(0, wallH / 2 + 0.35, -16);
      fGroup.add(wallN);

      // Specific floor content
      if (floorId === 0) {
        buildDetailedReceptionLounge(fGroup);
      } else if (floorId === 1) {
        buildUpperFloorMRISuite(fGroup);
      } else if (floorId === 2) {
        buildFloor2SurgeryAndICU(fGroup);
      } else if (floorId === 7) {
        buildHelipadDeck(fGroup);
      } else {
        // Floor rooms for F3-F6
        buildGenericFloorRooms(fGroup, floorId);
      }

      if (floorId >= 1) {
        createUpperFloorElevatorDoor(fGroup, floorId);
      }

      floorGroupsRef.current[floorId] = fGroup;
      scene.add(fGroup);
    });
  };

  // Architectural Ground Reception & Waiting Lounge
  const buildDetailedReceptionLounge = (parent) => {
    const lounge = new THREE.Group();

    // Ceramic grey tile floor
    const tileMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(28, 20),
      new THREE.MeshStandardMaterial({ color: 0xb8c4cb, roughness: 0.3, metalness: 0.15 })
    );
    tileMesh.rotation.x = -Math.PI / 2;
    tileMesh.position.y = 0.02;
    lounge.add(tileMesh);

    // Soft teal walls with white wainscot stripe
    const tealMat = new THREE.MeshStandardMaterial({ color: 0x7fa5af, roughness: 0.5 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(28, 3.6, 0.4), tealMat);
    backWall.position.set(0, 1.8, -10.0);
    lounge.add(backWall);

    const whiteStripe = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.3, 0.45),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
    );
    whiteStripe.position.set(0, 1.2, -10.0);
    lounge.add(whiteStripe);

    // Vertical natural oak wood slats feature wall
    const oakMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 });
    const slatBacking = new THREE.Mesh(
      new THREE.BoxGeometry(6.5, 3.6, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x92400e })
    );
    slatBacking.position.set(2.5, 1.8, -9.75);
    lounge.add(slatBacking);

    for (let i = -14; i <= 14; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.4, 0.12), oakMat);
      slat.position.set(2.5 + i * 0.18, 1.8, -9.55);
      lounge.add(slat);
    }

    const woodGlow = new THREE.PointLight(0xfde047, 1.2, 8);
    woodGlow.position.set(2.5, 2.2, -9.3);
    lounge.add(woodGlow);

    // Diamond cross emblem
    const logoGroup = new THREE.Group();
    logoGroup.position.set(2.5, 2.4, -9.45);
    const diaMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.8 });
    [[-0.4, 0.4], [0, 0.55], [0.4, 0.4], [-0.55, 0], [0, 0], [0.55, 0], [-0.4, -0.4], [0, -0.55], [0.4, -0.4]].forEach(
      ([dx, dy]) => {
        const dia = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 6), diaMat);
        dia.rotation.x = Math.PI / 2;
        dia.position.set(dx, dy, 0);
        logoGroup.add(dia);
      }
    );
    lounge.add(logoGroup);

    // Reception counter desk with curved tambour right corner
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 1.15, 1.2),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 })
    );
    desk.position.set(1.5, 0.58, -6.5);
    const topStone = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.08, 1.3),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2 })
    );
    topStone.position.set(1.5, 1.18, -6.5);
    lounge.add(desk, topStone);

    // Gang seating benches
    [{ x: 1.5, z: 1.5 }, { x: -6.5, z: 1.5 }, { x: -6.5, z: -1.0 }, { x: 8.5, z: 1.5 }].forEach((pos) => {
      const bench = createGangBench();
      bench.position.set(pos.x, 0, pos.z);
      lounge.add(bench);
    });

    // Potted monstera plants
    [[-11.5, 5.0], [-8.5, -8.8], [8.8, -8.8]].forEach(([px, pz]) => {
      const plant = createPottedPlant();
      plant.position.set(px, 0, pz);
      lounge.add(plant);
    });

    // Smart Reception Elevator Double Landing Door
    const doubleDoorGroup = new THREE.Group();
    doubleDoorGroup.position.set(6.8, 1.3, -9.75);

    const dFrame = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 2.6, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8 })
    );
    doubleDoorGroup.add(dFrame);

    const doorMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.4, roughness: 0.3 });
    const leftDoor = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.45, 0.08), doorMat);
    leftDoor.position.set(-0.75, 0, 0.01);
    const rightDoor = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.45, 0.08), doorMat);
    rightDoor.position.set(0.75, 0, 0.01);
    doubleDoorGroup.add(leftDoor, rightDoor);

    floorLandingDoorsRef.current[0] = { left: leftDoor, right: rightDoor };

    const doorHit = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.6, 0.6), new THREE.MeshBasicMaterial({ visible: false }));
    doorHit.userData = { isElevatorDoor: true, floorId: 0 };
    doubleDoorGroup.add(doorHit);
    interactiveObjectsRef.current.push(doorHit);

    lounge.add(doubleDoorGroup);

    // Interactive Hitbox
    const hit = new THREE.Mesh(new THREE.BoxGeometry(26, 3.5, 18), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(0, 1.8, 0);
    hit.userData = {
      isRoom: true,
      data: {
        id: 'G-RECEP',
        name: 'Grand Reception & Waiting Lounge',
        category: 'RECEPTION',
        type: 'Reception & Admission Atrium',
        floor: 'G',
        desc: 'Ground Floor high-end admission atrium featuring vertical oak slats, modern wave relief wall, reception desk, gang seating, and Smart Elevator entrance.',
      },
    };
    lounge.add(hit);
    interactiveObjectsRef.current.push(hit);

    parent.add(lounge);
  };

  const createGangBench = () => {
    const row = new THREE.Group();
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.08, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8 })
    );
    beam.position.set(0, 0.42, 0);
    row.add(beam);

    const seatMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.6 });
    [-0.75, 0, 0.75].forEach((sx) => {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.52), seatMat);
      seat.position.set(sx, 0.48, 0.04);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.45, 0.07), seatMat);
      back.position.set(sx, 0.78, -0.22);
      back.rotation.x = -0.15;
      row.add(seat, back);
    });
    return row;
  };

  const createPottedPlant = () => {
    const pGroup = new THREE.Group();
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.32, 0.7, 16),
      new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.8 })
    );
    pot.position.y = 0.35;
    pGroup.add(pot);

    const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.4, side: THREE.DoubleSide });
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), leafMat);
      leaf.scale.set(1.0, 0.1, 1.8);
      leaf.position.set(Math.cos(angle) * 0.4, 0.95, Math.sin(angle) * 0.4);
      leaf.rotation.y = angle;
      pGroup.add(leaf);
    }
    return pGroup;
  };

  const buildUpperFloorMRISuite = (parent) => {
    const mriGroup = new THREE.Group();
    mriGroup.position.set(-9.0, 0, -7.0);

    const gantry = new THREE.Mesh(
      new THREE.TorusGeometry(1.5, 0.65, 20, 36),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.4 })
    );
    gantry.position.set(0, 1.5, 0);
    const couch = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 0.4, 3.4),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 })
    );
    couch.position.set(0, 0.4, 0);
    mriGroup.add(gantry, couch);

    const hit = new THREE.Mesh(new THREE.BoxGeometry(11, 3.5, 9), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 1.8;
    hit.userData = {
      isRoom: true,
      data: {
        id: 'F1-MRI',
        name: '3T High-Field MRI Scanner Suite',
        category: 'MRI',
        type: 'Radiology Imaging',
        floor: 'F1',
        desc: 'Advanced 3-Tesla High-Field Magnetic Resonance Imaging with cardiac and neural diffusion sequences.',
      },
    };
    mriGroup.add(hit);
    interactiveObjectsRef.current.push(hit);

    parent.add(mriGroup);
  };

  const buildFloor2SurgeryAndICU = (parent) => {
    const otGroup = new THREE.Group();
    otGroup.position.set(-9.0, 0, 7.0);

    for (let i = 0; i < 4; i++) {
      const bed = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 0.6, 2.2),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
      );
      bed.position.set(-4 + i * 2.8, 0.35, 0);
      otGroup.add(bed);
    }

    const hit = new THREE.Mesh(new THREE.BoxGeometry(14, 3.5, 8), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 1.8;
    hit.userData = {
      isRoom: true,
      data: {
        id: 'F2-ICU',
        name: 'Critical Intensive Care Unit (ICU)',
        category: 'SURGERY',
        type: 'Critical Care & Surgical Suites',
        floor: 'F2',
        desc: '24-bed critical care unit with invasive hemodynamics and direct laminar flow operation theatre access.',
      },
    };
    otGroup.add(hit);
    interactiveObjectsRef.current.push(hit);

    parent.add(otGroup);
  };

  const buildHelipadDeck = (parent) => {
    const heliGroup = new THREE.Group();

    const circle = new THREE.Mesh(
      new THREE.RingGeometry(6.0, 6.6, 36),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e, side: THREE.DoubleSide })
    );
    circle.rotation.x = -Math.PI / 2;
    circle.position.y = 0.38;
    heliGroup.add(circle);

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 1.4, 4.2),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.3 })
    );
    body.position.y = 1.2;
    heliGroup.add(body);

    const rotor = new THREE.Mesh(
      new THREE.BoxGeometry(7.0, 0.05, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x111827 })
    );
    rotor.position.set(0, 2.2, 0);
    helicopterRotorRef.current = rotor;
    heliGroup.add(rotor);

    const hit = new THREE.Mesh(new THREE.BoxGeometry(16, 3.5, 16), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 1.8;
    hit.userData = {
      isRoom: true,
      data: {
        id: 'R-HELI',
        name: 'Rooftop Helipad Touchdown Deck',
        category: 'EMERGENCY',
        type: 'Aviation Emergency',
        floor: 'R',
        desc: 'FAA certified rooftop emergency air ambulance landing deck with express elevator connection to Floor 2.',
      },
    };
    heliGroup.add(hit);
    interactiveObjectsRef.current.push(hit);

    parent.add(heliGroup);
  };

  const buildGenericFloorRooms = (parent, floorId) => {
    const room = new THREE.Mesh(
      new THREE.BoxGeometry(12, 2.6, 10),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.25 })
    );
    room.position.set(0, 1.3, 0);
    parent.add(room);
  };

  const createUpperFloorElevatorDoor = (parent, floorId) => {
    const doorGroup = new THREE.Group();
    doorGroup.position.set(6.8, 1.3, -8.75);

    const dFrame = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 2.6, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.3 })
    );
    doorGroup.add(dFrame);

    const leafMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });
    const leftLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.45, 0.08), leafMat);
    leftLeaf.position.set(-0.75, 0, 0.01);
    const rightLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.45, 0.08), leafMat);
    rightLeaf.position.set(0.75, 0, 0.01);
    doorGroup.add(leftLeaf, rightLeaf);

    floorLandingDoorsRef.current[floorId] = { left: leftLeaf, right: rightLeaf };

    const hit = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.6, 0.4), new THREE.MeshBasicMaterial({ visible: false }));
    hit.userData = { isElevatorDoor: true, floorId };
    doorGroup.add(hit);
    interactiveObjectsRef.current.push(hit);

    parent.add(doorGroup);
  };

  const buildSmartReceptionElevatorCore = (scene) => {
    const shaftH = 8 * FLOOR_HEIGHT;
    const shaft = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, shaftH, 3.4),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.15, metalness: 0.85 })
    );
    shaft.position.set(6.8, shaftH / 2, -10.5);
    scene.add(shaft);

    const cabin = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 3.0, 2.6),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.8 })
    );
    cabin.add(box);

    const win = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 2.4),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35 })
    );
    win.position.set(0, 0, 1.31);
    cabin.add(win);

    cabin.position.set(6.8, 1.6, -10.5);
    liftCabinRef.current = cabin;
    scene.add(cabin);
  };

  // --- SMART ELEVATOR CALL & RIDE LOGIC ---
  const openDoorAnimation = (floorNum, onDone) => {
    const doors = floorLandingDoorsRef.current[floorNum];
    if (!doors) {
      if (onDone) onDone();
      return;
    }
    gsap.to(doors.left.position, { x: -1.45, duration: 0.8, ease: 'power2.out' });
    gsap.to(doors.right.position, {
      x: 1.45,
      duration: 0.8,
      ease: 'power2.out',
      onComplete: () => {
        if (onDone) onDone();
      },
    });
  };

  const closeDoorAnimation = (floorNum, onDone) => {
    const doors = floorLandingDoorsRef.current[floorNum];
    if (!doors) {
      if (onDone) onDone();
      return;
    }
    gsap.to(doors.left.position, { x: -0.75, duration: 0.7, ease: 'power2.in' });
    gsap.to(doors.right.position, {
      x: 0.75,
      duration: 0.7,
      ease: 'power2.in',
      onComplete: () => {
        if (onDone) onDone();
      },
    });
  };

  const callElevator = (targetFloor) => {
    const floorNum = targetFloor === 'ALL' || targetFloor === null ? 0 : parseInt(targetFloor);
    const targetY = floorNum * FLOOR_HEIGHT;

    playElevatorChime();
    setCurrentLiftFloor(floorNum);

    if (liftCabinRef.current) {
      gsap.to(liftCabinRef.current.position, {
        y: targetY + 1.6,
        duration: Math.max(1.2, Math.abs(liftCabinRef.current.position.y - (targetY + 1.6)) * 0.18),
        ease: 'power2.inOut',
        onComplete: () => {
          playChimeSound();
          openDoorAnimation(floorNum, () => {
            setTimeout(() => closeDoorAnimation(floorNum), 2500);
          });
        },
      });
    }
  };

  const rideElevatorToFloor = (targetFloorNum) => {
    setElevatorModalOpen(false);
    playElevatorChime();

    const originFloor = currentHumanFloor;
    const targetY = targetFloorNum * FLOOR_HEIGHT;

    openDoorAnimation(originFloor, () => {
      if (isHumanWalkMode) {
        gsap.to(cameraRef.current.position, {
          x: 6.8,
          y: originFloor * FLOOR_HEIGHT + HUMAN_EYE_HEIGHT,
          z: -10.5,
          duration: 1.0,
          ease: 'power1.inOut',
          onUpdate: () => {
            cameraRef.current.lookAt(6.8, originFloor * FLOOR_HEIGHT + HUMAN_EYE_HEIGHT, 0);
            humanPosRef.current.copy(cameraRef.current.position);
          },
          onComplete: () => {
            closeDoorAnimation(originFloor, () => {
              setCurrentLiftFloor(targetFloorNum);
              setCurrentHumanFloor(targetFloorNum);

              gsap.to(liftCabinRef.current.position, {
                y: targetY + 1.6,
                duration: 3.2,
                ease: 'power2.inOut',
                onUpdate: () => {
                  cameraRef.current.position.y = liftCabinRef.current.position.y - 1.6 + HUMAN_EYE_HEIGHT;
                  humanPosRef.current.y = cameraRef.current.position.y;
                },
                onComplete: () => {
                  playChimeSound();
                  openDoorAnimation(targetFloorNum, () => {
                    gsap.to(cameraRef.current.position, {
                      x: 6.8,
                      y: targetY + HUMAN_EYE_HEIGHT,
                      z: -6.5,
                      duration: 1.2,
                      ease: 'power1.out',
                      onUpdate: () => {
                        cameraRef.current.lookAt(0, targetY + HUMAN_EYE_HEIGHT, 0);
                        humanPosRef.current.copy(cameraRef.current.position);
                      },
                      onComplete: () => {
                        closeDoorAnimation(targetFloorNum);
                      },
                    });
                  });
                },
              });
            });
          },
        });
      } else {
        callElevator(targetFloorNum);
      }
    });
  };

  // --- FIRST-PERSON WALK PHYSICS ---
  const updateHumanWalkPhysics = (delta, camera) => {
    const keys = walkKeysRef.current;
    const speed = (keys.isSprinting ? 12.0 : 5.5) * delta;
    const walkVelocity = new THREE.Vector3();

    const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), humanEulerRef.current.y);
    const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), humanEulerRef.current.y);

    if (keys.forward) walkVelocity.add(forward);
    if (keys.backward) walkVelocity.sub(forward);
    if (keys.right) walkVelocity.add(right);
    if (keys.left) walkVelocity.sub(right);

    if (walkVelocity.lengthSq() > 0) {
      walkVelocity.normalize().multiplyScalar(speed);
      humanPosRef.current.add(walkVelocity);

      headBobTimerRef.current += delta * (keys.isSprinting ? 14 : 9);
      const baseFloorY = currentHumanFloor * FLOOR_HEIGHT;
      humanPosRef.current.y = baseFloorY + HUMAN_EYE_HEIGHT + Math.sin(headBobTimerRef.current) * 0.05;
    }

    humanPosRef.current.x = Math.max(-54, Math.min(54, humanPosRef.current.x));
    humanPosRef.current.z = Math.max(-54, Math.min(54, humanPosRef.current.z));

    camera.position.copy(humanPosRef.current);
    camera.quaternion.setFromEuler(humanEulerRef.current);
  };

  const toggleHumanWalkMode = () => {
    const nextMode = !isHumanWalkMode;
    setIsHumanWalkMode(nextMode);
    walkKeysRef.current.isWalkingMode = nextMode;

    if (controlsRef.current) {
      controlsRef.current.enabled = !nextMode;
    }

    if (nextMode) {
      cameraRef.current.position.copy(humanPosRef.current);
      cameraRef.current.quaternion.setFromEuler(humanEulerRef.current);
      playChimeSound();
    } else {
      if (document.exitPointerLock) document.exitPointerLock();
      setCameraPreset('iso');
    }
  };

  // --- AUTOMATED CINEMATIC JOURNEYS ---
  const startAutomatedHumanJourney = (journeyType) => {
    if (!isHumanWalkMode) toggleHumanWalkMode();
    isAutomatedJourneyRef.current = true;
    setJourneyActive(true);
    playElevatorChime();

    let waypoints = [];
    if (journeyType === 'reception_to_mri') {
      setJourneyTitle('JOURNEY: RECEPTION ➔ UPPER MRI (F1)');
      setJourneyDesc('Reception Lounge ➔ Smart Lift ➔ Upper Floor 1 3T MRI Suite');

      waypoints = [
        { pos: new THREE.Vector3(0, HUMAN_EYE_HEIGHT, 5.5), look: new THREE.Vector3(0, 1.4, -4), dur: 2.5, desc: '[1/5] Inside Designer Reception Lounge...' },
        { pos: new THREE.Vector3(6.8, HUMAN_EYE_HEIGHT, -4.5), look: new THREE.Vector3(6.8, HUMAN_EYE_HEIGHT, -9.0), dur: 2.2, desc: '[2/5] Approaching Reception Lift Landing Doors...' },
        { pos: new THREE.Vector3(6.8, HUMAN_EYE_HEIGHT, -10.5), look: new THREE.Vector3(6.8, HUMAN_EYE_HEIGHT, 0), dur: 2.0, desc: '[3/5] Stepping through Reception Door into Smart Lift...', isLift: true, liftFloor: 0 },
        { pos: new THREE.Vector3(6.8, HUMAN_EYE_HEIGHT + FLOOR_HEIGHT, -10.5), look: new THREE.Vector3(6.8, HUMAN_EYE_HEIGHT + FLOOR_HEIGHT, 0), dur: 3.5, desc: '[4/5] Riding Lift up to Upper Floor 1...', isLift: true, liftFloor: 1 },
        { pos: new THREE.Vector3(-9.0, HUMAN_EYE_HEIGHT + FLOOR_HEIGHT, -7.0), look: new THREE.Vector3(-9, HUMAN_EYE_HEIGHT + FLOOR_HEIGHT, -12), dur: 3.0, desc: '[5/5] Arriving inside 3T High-Field MRI Scanner Suite!' },
      ];
    } else if (journeyType === 'parking_to_reception') {
      setJourneyTitle('JOURNEY: VISITOR PARKING ➔ RECEPTION');
      setJourneyDesc('Parking B1 ➔ Campus Road ➔ Grand Entrance Portico ➔ Reception');

      waypoints = [
        { pos: new THREE.Vector3(-37.5, HUMAN_EYE_HEIGHT, -37.5), look: new THREE.Vector3(0, HUMAN_EYE_HEIGHT, 0), dur: 2.5, desc: '[1/3] Walking from Visitor Parking B1...' },
        { pos: new THREE.Vector3(12.5, HUMAN_EYE_HEIGHT, 22.0), look: new THREE.Vector3(0, HUMAN_EYE_HEIGHT, 0), dur: 3.0, desc: '[2/3] Walking through Grand Entrance Portico...' },
        { pos: new THREE.Vector3(0, HUMAN_EYE_HEIGHT, 5.5), look: new THREE.Vector3(0, 1.4, -4), dur: 3.0, desc: '[3/3] Arrived at Designer Reception Lounge & Lift!' },
      ];
    } else if (journeyType === 'entrance_to_helipad') {
      setJourneyTitle('JOURNEY: RECEPTION ➔ ROOFTOP HELIPAD');
      setJourneyDesc('Reception Lounge ➔ Express Lift to Level 7 ➔ Helipad');

      waypoints = [
        { pos: new THREE.Vector3(0, HUMAN_EYE_HEIGHT, 5.5), look: new THREE.Vector3(6.8, HUMAN_EYE_HEIGHT, -9.0), dur: 2.0, desc: '[1/4] Walking from Reception Desk...' },
        { pos: new THREE.Vector3(6.8, HUMAN_EYE_HEIGHT, -10.5), look: new THREE.Vector3(6.8, HUMAN_EYE_HEIGHT, 0), dur: 2.0, desc: '[2/4] Entering Smart Lift at Reception Door...' },
        { pos: new THREE.Vector3(6.8, HUMAN_EYE_HEIGHT + 7 * FLOOR_HEIGHT, -10.5), look: new THREE.Vector3(0, HUMAN_EYE_HEIGHT + 7 * FLOOR_HEIGHT, 0), dur: 4.5, desc: '[3/4] Ascending to Roof Helipad Level 7...', isLift: true, liftFloor: 7 },
        { pos: new THREE.Vector3(0, HUMAN_EYE_HEIGHT + 7 * FLOOR_HEIGHT, 6.0), look: new THREE.Vector3(0, HUMAN_EYE_HEIGHT + 7 * FLOOR_HEIGHT, 0), dur: 3.0, desc: '[4/4] Stepping onto Helicopter Landing Deck!' },
      ];
    }

    executeJourneyStep(waypoints, 0);
  };

  const executeJourneyStep = (waypoints, index) => {
    if (index >= waypoints.length) {
      setJourneyDesc('Journey Complete! Walk freely or explore.');
      setTimeout(() => {
        setJourneyActive(false);
        isAutomatedJourneyRef.current = false;
      }, 2500);
      return;
    }

    const step = waypoints[index];
    setJourneyDesc(step.desc);
    setJourneyProgress(((index + 1) / waypoints.length) * 100);

    if (step.isLift) callElevator(step.liftFloor);

    gsap.to(cameraRef.current.position, {
      x: step.pos.x,
      y: step.pos.y,
      z: step.pos.z,
      duration: step.dur,
      ease: 'power1.inOut',
      onUpdate: () => {
        cameraRef.current.lookAt(step.look);
        humanPosRef.current.copy(cameraRef.current.position);
      },
      onComplete: () => {
        executeJourneyStep(waypoints, index + 1);
      },
    });
  };

  // --- 3D CATMULLROM INDOOR PATH GENERATOR ---
  const startNavigationToItem = (item) => {
    setSelectedRoom(null);
    clearNavigationPath();

    const startPos = new THREE.Vector3(12.5, 0.5, 12.5);
    const targetPos = new THREE.Vector3(item.x || -9.0, (item.floor === 'F1' ? 1 : 0) * FLOOR_HEIGHT + 1.65, item.z || -7.0);

    const curve = new THREE.CatmullRomCurve3([startPos, new THREE.Vector3(0, targetPos.y + 0.3, 0), targetPos]);
    activeNavCurveRef.current = curve;

    const tubeGeo = new THREE.TubeGeometry(curve, 64, 0.22, 8, false);
    const tubeMat = new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.85 });
    const pathMesh = new THREE.Mesh(tubeGeo, tubeMat);
    sceneRef.current.add(pathMesh);
    navigationPathMeshRef.current = pathMesh;

    const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 16), new THREE.MeshBasicMaterial({ color: 0x34d399 }));
    sceneRef.current.add(pulse);
    navigationPulseMeshRef.current = pulse;

    setActiveNavTarget(item.name);
    playChimeSound();
  };

  const clearNavigationPath = () => {
    if (navigationPathMeshRef.current && sceneRef.current) {
      sceneRef.current.remove(navigationPathMeshRef.current);
      navigationPathMeshRef.current = null;
    }
    if (navigationPulseMeshRef.current && sceneRef.current) {
      sceneRef.current.remove(navigationPulseMeshRef.current);
      navigationPulseMeshRef.current = null;
    }
    activeNavCurveRef.current = null;
    setActiveNavTarget(null);
  };

  // --- CAMERA PRESETS & THEMES ---
  const setCameraPreset = (mode) => {
    playClickSound();
    if (mode === 'reception') {
      if (!isHumanWalkMode) toggleHumanWalkMode();
      humanPosRef.current.set(0, HUMAN_EYE_HEIGHT, 5.5);
      humanEulerRef.current.set(0, 0, 0, 'YXZ');
      cameraRef.current.position.copy(humanPosRef.current);
      cameraRef.current.quaternion.setFromEuler(humanEulerRef.current);
      selectFloor(0);
      return;
    }

    if (isHumanWalkMode) toggleHumanWalkMode();

    if (mode === 'iso') {
      gsap.to(cameraRef.current.position, { x: 65, y: 55, z: 75, duration: 1.4, ease: 'power2.out' });
      gsap.to(controlsRef.current.target, { x: 0, y: 12, z: 0, duration: 1.4, ease: 'power2.out' });
    } else if (mode === 'mri') {
      gsap.to(cameraRef.current.position, { x: -14, y: 12, z: -16, duration: 1.4, ease: 'power2.out' });
      gsap.to(controlsRef.current.target, { x: -9, y: FLOOR_HEIGHT + 1.5, z: -7, duration: 1.4, ease: 'power2.out' });
    } else if (mode === 'campus') {
      gsap.to(cameraRef.current.position, { x: 0, y: 110, z: 40, duration: 1.4, ease: 'power2.out' });
      gsap.to(controlsRef.current.target, { x: 0, y: 0, z: 0, duration: 1.4, ease: 'power2.out' });
    } else if (mode === 'helipad') {
      gsap.to(cameraRef.current.position, { x: 20, y: 48, z: 25, duration: 1.4, ease: 'power2.out' });
      gsap.to(controlsRef.current.target, { x: 0, y: 32, z: 0, duration: 1.4, ease: 'power2.out' });
    }
  };

  const cycleTheme = () => {
    playClickSound();
    const nextIdx = (currentThemeIndex + 1) % THEMES.length;
    setCurrentThemeIndex(nextIdx);
    const theme = THEMES[nextIdx];

    const scene = sceneRef.current;
    if (!scene) return;

    if (theme === 'Daylight') {
      scene.background.setHex(0xf1f5f9);
      ambientLightRef.current.color.setHex(0xffffff);
      ambientLightRef.current.intensity = 0.85;
      dirLightRef.current.color.setHex(0xfffaed);
      dirLightRef.current.intensity = 1.35;
    } else if (theme === 'Sunset') {
      scene.background.setHex(0x1a0f1f);
      ambientLightRef.current.color.setHex(0xfda4af);
      ambientLightRef.current.intensity = 0.65;
      dirLightRef.current.color.setHex(0xf97316);
      dirLightRef.current.intensity = 1.5;
    } else if (theme === 'Cyber Night') {
      scene.background.setHex(0x020617);
      ambientLightRef.current.color.setHex(0x38bdf8);
      ambientLightRef.current.intensity = 0.55;
      dirLightRef.current.color.setHex(0x818cf8);
      dirLightRef.current.intensity = 0.9;
    } else if (theme === 'Blueprint') {
      scene.background.setHex(0x031d38);
      ambientLightRef.current.color.setHex(0x38bdf8);
      ambientLightRef.current.intensity = 0.9;
      dirLightRef.current.color.setHex(0xffffff);
      dirLightRef.current.intensity = 0.5;
    }
  };

  const toggleExplodedView = () => {
    playClickSound();
    const nextExploded = !isExploded;
    setIsExploded(nextExploded);

    Object.entries(floorGroupsRef.current).forEach(([k, fg]) => {
      const floorId = parseInt(k);
      const targetY = nextExploded ? fg.userData.baseY + floorId * 4.5 : fg.userData.baseY;
      gsap.to(fg.position, { y: targetY, duration: 1.2, ease: 'back.out(1.2)' });
    });
  };

  const selectFloor = (floorId) => {
    playClickSound();
    setCurrentSelectedFloor(floorId);

    if (floorId === 'ALL') {
      Object.keys(floorGroupsRef.current).forEach((k) => (floorGroupsRef.current[k].visible = true));
    } else {
      Object.keys(floorGroupsRef.current).forEach((k) => (floorGroupsRef.current[k].visible = parseInt(k) === parseInt(floorId)));
      if (!isHumanWalkMode && controlsRef.current) {
        gsap.to(controlsRef.current.target, { y: floorId * FLOOR_HEIGHT + 2, duration: 1, ease: 'power2.out' });
      }
    }
  };

  const focusOnCampusBlock = (blockId) => {
    playClickSound();
    const block = CAMPUS_BLOCKS_DATA.find((b) => b.id === blockId);
    if (!block) return;
    setCurrentSelectedBlock(block);

    if (isHumanWalkMode) toggleHumanWalkMode();
    gsap.to(cameraRef.current.position, { x: block.x + 25, y: 22, z: block.z + 30, duration: 1.4, ease: 'power2.out' });
    gsap.to(controlsRef.current.target, { x: block.x, y: 1.0, z: block.z, duration: 1.4, ease: 'power2.out' });
  };

  // --- LIVE MULTI-AGENT APPLICATION DEMONSTRATIONS ---
  const triggerNSTEMIEmergencySimulation = async () => {
    playElevatorChime();
    try {
      // 1. Clinical check-in booked
      const res = await api.bookAppointment({
        patientID: 'usr-pat-001',
        department: 'Interventional Cardiology & Emergency ICU',
        purpose: 'Acute crushing substernal chest pressure with left arm radiation',
        urgency: 'Critical',
      });

      // 2. Refresh active draft and open HITL doctor review drawer
      const dRes = await api.getDiagnosticDrafts();
      if (dRes.drafts && dRes.drafts.length > 0) {
        setActiveDraft(dRes.drafts[0]);
      }
      setDemoModal('DOCTOR_REVIEW');

      // 3. Draw 3D route to ICU bed
      const routeRes = await api.computeRoute('NODE-G-LOUNGE', 'NODE-F2-ICU', true);
      drawCatmullRomRouteFromPoints(routeRes.route.curvePoints);
      setActiveNavTarget('Floor 2 Critical ICU (Acuity 5)');
    } catch (err) {
      alert(err.message);
    }
  };

  const drawCatmullRomRouteFromPoints = (points) => {
    clearNavigationPath();
    const vectors = points.map((p) => new THREE.Vector3(p.x, p.y || 1.65, p.z));
    const curve = new THREE.CatmullRomCurve3(vectors);
    activeNavCurveRef.current = curve;

    const tubeGeo = new THREE.TubeGeometry(curve, 64, 0.22, 8, false);
    const tubeMat = new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.85 });
    const pathMesh = new THREE.Mesh(tubeGeo, tubeMat);
    sceneRef.current.add(pathMesh);
    navigationPathMeshRef.current = pathMesh;

    const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 16), new THREE.MeshBasicMaterial({ color: 0x34d399 }));
    sceneRef.current.add(pulse);
    navigationPulseMeshRef.current = pulse;
  };

  const handleDoctorSignOff = async (decision) => {
    if (!activeDraft) return;
    try {
      await api.reviewDraft(activeDraft.draftID, { decision, doctorNotes });
      alert(`Doctor sign-off recorded in immutable audit log: ${decision}`);
      setDemoModal(null);
      loadLiveBackendData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDispatchCleaning = async (bedID) => {
    try {
      await api.updateBedStatus(bedID, { status: 'Cleaning' });
      alert(`Bed ${bedID} marked for terminal cleaning. Disinfection dispatch alert broadcasted!`);
      loadLiveBackendData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleApproveRefill = async (orderID) => {
    try {
      await api.approveRefillOrder(orderID);
      alert(`Refill order #${orderID} authorized by CSSD Manager! Surgical stock replenished.`);
      loadLiveBackendData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleVerifyLedger = async () => {
    try {
      const res = await api.verifyAuditChain();
      setAuditVerifyResult(res.verification);
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className={`relative w-full overflow-hidden select-none font-sans ${isFullScreen ? 'fixed inset-0 z-50 h-screen' : 'h-[780px] rounded-3xl border border-sky-500/30'}`}>
      {/* 3D Canvas Container */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Crosshair for FPS Walk */}
      {isHumanWalkMode && isPointerLockedRef.current && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-30">
          <div className="w-3.5 h-0.5 bg-sky-400 shadow" />
          <div className="w-0.5 h-3.5 bg-sky-400 shadow -mt-2 ml-1.5" />
        </div>
      )}

      {/* ==================== TOP NAVIGATION HEADER ==================== */}
      <header className="absolute top-3 left-4 right-4 z-20 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-2 pointer-events-none">
        {/* Branding & Subtitle */}
        <div className="glass-panel px-4 py-2.5 rounded-2xl pointer-events-auto flex items-center gap-3 shadow-2xl">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-blue-700 flex items-center justify-center text-white text-lg shadow-lg shadow-sky-500/30">
            <Building className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm md:text-base font-extrabold tracking-tight text-white">Agentic HEALTH INSTITUTE</h1>
              <span className="text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-400 border border-sky-500/30">
                CAMPUS TWIN 2.0
              </span>
            </div>
            <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
              <span>Ground Reception Lounge</span> • <span>Upper 3T MRI</span> • <span>Interactive Human Walk & Lifts</span>
            </p>
          </div>
        </div>

        {/* Real-time Status Bar & Persona Quick Switcher */}
        <div className="glass-panel px-3.5 py-1.5 rounded-2xl pointer-events-auto flex flex-wrap items-center gap-3 text-xs text-slate-300 shadow-2xl">
          {/* Parking count */}
          <div className="flex items-center gap-1.5">
            <Car className="w-4 h-4 text-emerald-400" />
            <div className="flex flex-col">
              <span className="text-[9px] text-slate-400 uppercase font-semibold">Campus Parking</span>
              <span className="text-xs font-bold text-white"><strong className="text-emerald-400">92</strong> / 360 Free</span>
            </div>
          </div>

          <div className="w-px h-6 bg-slate-700/60 hidden sm:block" />

          {/* Smart Elevator status */}
          <div className="flex items-center gap-1.5">
            <DoorOpen className="w-4 h-4 text-indigo-400" />
            <div className="flex flex-col">
              <span className="text-[9px] text-slate-400 uppercase font-semibold">Reception Lift</span>
              <span className="text-xs font-bold text-indigo-300 font-mono">
                {currentLiftFloor === 0 ? 'Ground Floor (G) • Ready' : currentLiftFloor === 7 ? 'Roof Helipad (R)' : `Floor ${currentLiftFloor} • Ready`}
              </span>
            </div>
          </div>

          <div className="w-px h-6 bg-slate-700/60 hidden md:block" />

          {/* Human walk toggle */}
          <button
            onClick={toggleHumanWalkMode}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
              isHumanWalkMode
                ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30'
                : 'glass-button text-emerald-300 hover:text-white'
            }`}
          >
            <Footprints className="w-3.5 h-3.5" />
            <span>{isHumanWalkMode ? 'Exit Walk' : 'Enter Human Walk'}</span>
          </button>

          {/* Sound toggle */}
          <button
            onClick={() => setAudioEnabled(!audioEnabled)}
            className="glass-button w-8 h-8 rounded-xl flex items-center justify-center text-slate-300 hover:text-white"
          >
            {audioEnabled ? <Volume2 className="w-4 h-4 text-sky-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
          </button>

          {/* Fullscreen toggle */}
          <button
            onClick={() => setIsFullScreen(!isFullScreen)}
            className="glass-button w-8 h-8 rounded-xl flex items-center justify-center text-slate-300 hover:text-white"
          >
            {isFullScreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* ==================== APPLICATION LIVE DEMO MISSION CONTROL BAR ==================== */}
      <div className="absolute top-16 left-4 z-20 glass-panel px-3 py-1.5 rounded-2xl flex flex-wrap items-center gap-2 text-xs shadow-2xl pointer-events-auto border border-sky-500/30">
        <span className="text-[10px] font-mono font-bold text-sky-400 flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5" /> LIVE DEMO TRIGGERS:
        </span>

        <button
          onClick={triggerNSTEMIEmergencySimulation}
          className="px-2.5 py-1 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold flex items-center gap-1 shadow-md shadow-rose-500/20"
        >
          <Activity className="w-3 h-3" />
          <span>Simulate Emergency NSTEMI</span>
        </button>

        <button
          onClick={() => setDemoModal('DOCTOR_REVIEW')}
          className="px-2.5 py-1 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold flex items-center gap-1"
        >
          <CheckCircle2 className="w-3 h-3" />
          <span>Doctor HITL Review</span>
        </button>

        <button
          onClick={() => setDemoModal('BED_MATRIX')}
          className="px-2.5 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1"
        >
          <Bed className="w-3 h-3" />
          <span>Live Bed Matrix</span>
        </button>

        <button
          onClick={() => setDemoModal('CSSD_RFID')}
          className="px-2.5 py-1 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold flex items-center gap-1"
        >
          <PackageCheck className="w-3 h-3" />
          <span>CSSD RFID Trays</span>
        </button>

        <button
          onClick={() => setDemoModal('AUDIT_VERIFY')}
          className="px-2.5 py-1 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center gap-1"
        >
          <ShieldAlert className="w-3 h-3" />
          <span>Verify Audit Ledger</span>
        </button>
      </div>

      {/* ==================== HUMAN FIRST-PERSON HUD CONTROLS ==================== */}
      {isHumanWalkMode && (
        <div className="absolute top-28 left-1/2 -translate-x-1/2 z-30 glass-panel px-5 py-2 rounded-2xl shadow-2xl border border-emerald-500/40 flex items-center gap-3 pointer-events-auto">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">Human Walk Mode</span>
          </div>
          <div className="w-px h-4 bg-slate-700" />
          <span className="text-xs text-sky-300 font-mono">
            {currentHumanFloor === 0 ? 'Ground Floor (G) • Reception Lounge' : `Floor ${currentHumanFloor} • Corridor`}
          </span>
          <div className="w-px h-4 bg-slate-700" />

          <button
            onClick={() => setElevatorModalOpen(true)}
            className="px-3 py-1 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white flex items-center gap-1 shadow-md shadow-indigo-500/30"
          >
            <DoorOpen className="w-3 h-3" /> Use Smart Lift
          </button>
          <button
            onClick={toggleHumanWalkMode}
            className="px-2 py-1 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white"
          >
            Exit
          </button>
        </div>
      )}

      {/* On-Screen Virtual Walking D-Pad */}
      {isHumanWalkMode && (
        <div className="absolute bottom-6 left-6 z-30 glass-panel p-3 rounded-2xl shadow-2xl border border-sky-500/30 flex flex-col items-center gap-1 pointer-events-auto">
          <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Walk Controller</div>
          <button
            onMouseDown={() => (walkKeysRef.current.forward = true)}
            onMouseUp={() => (walkKeysRef.current.forward = false)}
            className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-sky-600 text-white font-bold flex items-center justify-center active:scale-95 shadow"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-1">
            <button
              onMouseDown={() => (walkKeysRef.current.left = true)}
              onMouseUp={() => (walkKeysRef.current.left = false)}
              className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-sky-600 text-white font-bold flex items-center justify-center active:scale-95 shadow"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              onMouseDown={() => (walkKeysRef.current.backward = true)}
              onMouseUp={() => (walkKeysRef.current.backward = false)}
              className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-sky-600 text-white font-bold flex items-center justify-center active:scale-95 shadow"
            >
              <ArrowDown className="w-4 h-4" />
            </button>
            <button
              onMouseDown={() => (walkKeysRef.current.right = true)}
              onMouseUp={() => (walkKeysRef.current.right = false)}
              className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-sky-600 text-white font-bold flex items-center justify-center active:scale-95 shadow"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <button
            onClick={() => (walkKeysRef.current.isSprinting = !walkKeysRef.current.isSprinting)}
            className="mt-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-emerald-600 text-[10px] font-bold text-slate-300 hover:text-white transition-colors w-full"
          >
            Sprint: {walkKeysRef.current.isSprinting ? 'ON' : 'OFF'}
          </button>
        </div>
      )}

      {/* Automated Journey Banner */}
      {journeyActive && (
        <div className="absolute top-40 left-1/2 -translate-x-1/2 z-30 glass-panel px-6 py-2.5 rounded-2xl shadow-2xl border border-sky-500/40 flex flex-col items-center gap-1 pointer-events-auto">
          <div className="flex items-center gap-2 text-xs font-bold text-sky-400">
            <Play className="w-3.5 h-3.5 animate-pulse" />
            <span>{journeyTitle}</span>
          </div>
          <div className="text-xs font-semibold text-white">{journeyDesc}</div>
          <div className="w-64 h-1 bg-slate-800 rounded-full overflow-hidden mt-1">
            <div className="h-full bg-sky-400 transition-all duration-300" style={{ width: `${journeyProgress}%` }} />
          </div>
        </div>
      )}

      {/* ==================== LEFT FLOATING SIDEBAR: FLOOR & CAMPUS MATRIX ==================== */}
      <aside className="absolute top-28 left-4 z-20 flex flex-col gap-2.5 w-60 max-h-[calc(100vh-10rem)] overflow-y-auto glass-panel p-3 rounded-2xl shadow-2xl pointer-events-auto">
        {/* Tab switcher: Tower Floors vs 16 Blocks */}
        <div className="flex rounded-xl bg-slate-900/80 p-1 border border-slate-700/60 text-xs">
          <button
            onClick={() => {
              setCurrentTab('floors');
              playClickSound();
            }}
            className={`w-1/2 py-1.5 rounded-lg font-bold transition-all ${
              currentTab === 'floors' ? 'bg-sky-500 text-white shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            Tower Floors
          </button>
          <button
            onClick={() => {
              setCurrentTab('blocks');
              playClickSound();
            }}
            className={`w-1/2 py-1.5 rounded-lg font-bold transition-all ${
              currentTab === 'blocks' ? 'bg-sky-500 text-white shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            16 Blocks
          </button>
        </div>

        {/* TAB 1: TOWER FLOORS LIST */}
        {currentTab === 'floors' && (
          <div className="flex flex-col gap-1.5 text-xs">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1 flex justify-between items-center">
              <span>Elevator & Floor View</span>
              <span className="font-mono text-sky-400">{currentSelectedFloor}</span>
            </div>

            <button
              onClick={() => selectFloor('ALL')}
              className={`glass-button w-full py-1.5 px-3 rounded-xl font-semibold text-left flex items-center justify-between ${
                currentSelectedFloor === 'ALL' ? 'active' : ''
              }`}
            >
              <span>Full Campus Tower</span>
              <span className="text-[10px] bg-slate-800 px-1.5 py-0.5 rounded font-mono">ALL</span>
            </button>

            {[
              { id: 7, label: 'Roof Helipad', code: 'R' },
              { id: 6, label: 'Admin & Cafeteria', code: 'F6' },
              { id: 5, label: 'Rehab & Day Surgery', code: 'F5' },
              { id: 4, label: 'VIP Deluxe Suites', code: 'F4' },
              { id: 3, label: 'Semi-Private Wards', code: 'F3' },
              { id: 2, label: 'OT Theatres & ICU', code: 'F2' },
              { id: 1, label: 'Upper Radiology & 3T MRI', code: 'F1' },
              { id: 0, label: 'Grand Reception & Lobby', code: 'G' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => selectFloor(f.id)}
                className={`glass-button w-full py-1.5 px-3 rounded-xl text-xs text-left flex items-center justify-between ${
                  currentSelectedFloor === f.id ? 'active' : ''
                }`}
              >
                <span className="truncate">{f.label}</span>
                <span className="text-[10px] font-mono text-slate-400 ml-1">{f.code}</span>
              </button>
            ))}
          </div>
        )}

        {/* TAB 2: 16 BLOCKS (B1 to B16) */}
        {currentTab === 'blocks' && (
          <div className="flex flex-col gap-2">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1 flex justify-between items-center">
              <span>4x4 Campus Matrix</span>
              <span className="text-[10px] text-emerald-400 font-mono">16 Blocks</span>
            </div>

            <div className="grid grid-cols-4 gap-1.5 p-2 rounded-xl bg-slate-900/90 border border-slate-700/60 text-center text-[10px] font-bold">
              {CAMPUS_BLOCKS_DATA.map((b) => (
                <button
                  key={b.id}
                  onClick={() => focusOnCampusBlock(b.id)}
                  className={`py-1.5 rounded-lg border transition-all ${
                    currentSelectedBlock?.id === b.id
                      ? 'ring-2 ring-sky-400 bg-sky-600/50 text-white'
                      : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300'
                  }`}
                >
                  B{b.id}
                </button>
              ))}
            </div>

            {currentSelectedBlock && (
              <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-[11px] text-slate-300 space-y-1">
                <div className="font-bold text-sky-400">{currentSelectedBlock.name}</div>
                <p className="text-[10px] text-slate-400 leading-tight">{currentSelectedBlock.desc}</p>
              </div>
            )}
          </div>
        )}

        {/* Guided Cinematic Tours */}
        <div className="pt-2 border-t border-slate-700/60 flex flex-col gap-1.5">
          <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider px-1">Human Cinematic Tours</div>
          <button
            onClick={() => startAutomatedHumanJourney('reception_to_mri')}
            className="glass-button w-full py-1.5 px-2.5 rounded-xl text-[11px] font-semibold text-left"
          >
            <div className="text-white">Reception ➔ Upper MRI</div>
            <div className="text-[9px] text-slate-400">Ground Lobby ➔ Lift F1 ➔ 3T MRI</div>
          </button>

          <button
            onClick={() => startAutomatedHumanJourney('parking_to_reception')}
            className="glass-button w-full py-1.5 px-2.5 rounded-xl text-[11px] font-semibold text-left"
          >
            <div className="text-white">Visitor Park ➔ Reception</div>
            <div className="text-[9px] text-slate-400">Campus Roads ➔ Main Atrium</div>
          </button>

          <button
            onClick={() => startAutomatedHumanJourney('entrance_to_helipad')}
            className="glass-button w-full py-1.5 px-2.5 rounded-xl text-[11px] font-semibold text-left"
          >
            <div className="text-white">Reception ➔ Roof Helipad</div>
            <div className="text-[9px] text-slate-400">Ground Atrium ➔ Express Lift</div>
          </button>

          <button
            onClick={toggleExplodedView}
            className={`glass-button w-full py-1.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 mt-1 ${
              isExploded ? 'active' : ''
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-sky-400" />
            <span>{isExploded ? 'Collapse View' : 'Exploded View'}</span>
          </button>
        </div>
      </aside>

      {/* ==================== RIGHT FLOATING SIDEBAR: INSPECTOR & DIRECTORY ==================== */}
      <aside className="absolute top-28 right-4 z-20 flex flex-col gap-3 w-80 max-h-[calc(100vh-10rem)] glass-panel p-3.5 rounded-2xl shadow-2xl pointer-events-auto overflow-hidden">
        {/* Search */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search reception, MRI, parking, lift..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-400"
          />
        </div>

        {/* Quick Tag Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[10px]">
          {['ALL', 'RECEPTION', 'MRI', 'PARKING', 'LIFT'].map((tag) => (
            <button
              key={tag}
              onClick={() => {
                setActiveFilterTag(tag);
                playClickSound();
              }}
              className={`px-2.5 py-1 rounded-lg font-semibold whitespace-nowrap transition-colors ${
                activeFilterTag === tag ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        {/* Overview Header Card */}
        <div className="p-3 rounded-xl bg-gradient-to-r from-sky-950/70 to-slate-900/80 border border-sky-500/20">
          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 uppercase tracking-wider font-mono">
            Campus Overview
          </span>
          <h3 className="text-sm font-bold text-white mt-1">Agentic Health Institute</h3>
          <p className="text-xs text-slate-300 mt-1 leading-relaxed">
            Ground Floor Reception Lounge, Upper Floor 3T MRI Diagnostics, Surgical Suites & Smart Elevators.
          </p>
        </div>

        {/* Smart Single Elevator Dispatch Module */}
        <div className="p-3 rounded-xl bg-slate-900/80 border border-indigo-500/30 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <DoorOpen className="w-4 h-4 text-indigo-400" /> Smart Reception Lift
            </span>
            <span className="text-[10px] text-indigo-300 font-mono bg-indigo-950 px-2 py-0.5 rounded">
              Direct to Reception
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-300">
            <span>Location:</span>
            <span className="font-mono text-sky-400 font-bold">
              {currentLiftFloor === 0 ? 'Ground Floor (G)' : currentLiftFloor === 7 ? 'Roof Helipad (R)' : `Floor ${currentLiftFloor}`}
            </span>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <button
              onClick={() => callElevator(currentSelectedFloor === 'ALL' ? 0 : currentSelectedFloor)}
              className="flex-1 py-1.5 rounded-lg bg-indigo-600/50 hover:bg-indigo-600 text-[11px] font-bold text-white border border-indigo-500/40"
            >
              Call Lift
            </button>
            <button
              onClick={() => {
                setElevatorModalOpen(true);
                playClickSound();
              }}
              className="flex-1 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-[11px] font-bold text-white shadow"
            >
              Enter Cabin
            </button>
          </div>
        </div>

        {/* Active Navigation Wayfinding Banner */}
        {activeNavTarget && (
          <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-500/40 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-emerald-400" /> Active 3D Wayfinding
              </span>
              <button onClick={clearNavigationPath} className="text-[10px] text-slate-400 hover:text-white px-1.5 py-0.5 bg-slate-800 rounded">
                Clear
              </button>
            </div>
            <div className="text-xs text-white">Target: <strong>{activeNavTarget}</strong></div>
          </div>
        )}

        {/* Departments Directory List */}
        <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
          {DIRECTORY_FACILITIES_DATA.filter(
            (item) =>
              (activeFilterTag === 'ALL' || item.category === activeFilterTag) &&
              (searchQuery.trim() === '' || item.name.toLowerCase().includes(searchQuery.toLowerCase()))
          ).map((item) => (
            <div
              key={item.id}
              onClick={() => setSelectedRoom(item)}
              className="p-2 rounded-xl bg-slate-900/70 hover:bg-sky-950/60 border border-slate-800 hover:border-sky-500/40 cursor-pointer transition-all flex items-center justify-between text-xs"
            >
              <div>
                <div className="font-semibold text-white">{item.name}</div>
                <div className="text-[10px] text-slate-400">Floor {item.floor} • {item.type}</div>
              </div>
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300">{item.id}</span>
            </div>
          ))}
        </div>
      </aside>

      {/* ==================== BOTTOM FLOATING HUD CONTROLS ==================== */}
      <footer className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 glass-panel p-2 rounded-2xl shadow-2xl pointer-events-auto text-xs">
        <button
          onClick={toggleHumanWalkMode}
          className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-all ${
            isHumanWalkMode ? 'bg-emerald-500 text-white shadow-lg' : 'glass-button text-emerald-300'
          }`}
        >
          <Footprints className="w-3.5 h-3.5" />
          <span>Human Walk</span>
        </button>

        <div className="w-px h-6 bg-slate-700 mx-0.5" />

        <button onClick={() => setCameraPreset('reception')} className="glass-button px-3 py-1.5 rounded-xl font-semibold text-slate-300 hover:text-white">
          Reception Lounge
        </button>
        <button onClick={() => setCameraPreset('mri')} className="glass-button px-3 py-1.5 rounded-xl font-semibold text-slate-300 hover:text-white">
          Upper MRI
        </button>
        <button onClick={() => setCameraPreset('iso')} className="glass-button px-3 py-1.5 rounded-xl font-semibold text-slate-300 hover:text-white">
          Isometric
        </button>
        <button onClick={() => setCameraPreset('campus')} className="glass-button px-3 py-1.5 rounded-xl font-semibold text-slate-300 hover:text-white">
          16 Blocks
        </button>
        <button onClick={() => setCameraPreset('helipad')} className="glass-button px-3 py-1.5 rounded-xl font-semibold text-slate-300 hover:text-white">
          Helipad
        </button>

        <div className="w-px h-6 bg-slate-700 mx-0.5" />

        <button onClick={cycleTheme} className="glass-button px-3 py-1.5 rounded-xl font-semibold flex items-center gap-1.5 text-slate-300 hover:text-white">
          {THEMES[currentThemeIndex] === 'Daylight' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-sky-400" />}
          <span>{THEMES[currentThemeIndex]}</span>
        </button>

        <button onClick={() => setCameraPreset('reception')} className="glass-button w-8 h-8 rounded-xl flex items-center justify-center text-slate-300 hover:text-white">
          <RotateCcw className="w-3.5 h-3.5 text-sky-400" />
        </button>
      </footer>

      {/* ==================== SMART ELEVATOR CABIN CONTROLLER MODAL ==================== */}
      {elevatorModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 pointer-events-auto">
          <div className="relative w-full max-w-sm glass-panel p-6 rounded-3xl shadow-2xl border border-indigo-500/40 space-y-4">
            <button onClick={() => setElevatorModalOpen(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white text-lg font-bold shadow-lg shadow-indigo-500/30">
                ▲
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 font-mono">Smart Elevator Cabin A</span>
                <h3 className="text-base font-bold text-white">Select Destination Floor</h3>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { f: 7, label: 'Roof Helipad', code: 'R' },
                { f: 6, label: 'Admin & Cafe', code: 'F6' },
                { f: 5, label: 'Rehab & Gym', code: 'F5' },
                { f: 4, label: 'VIP Suites', code: 'F4' },
                { f: 3, label: 'Semi-Private', code: 'F3' },
                { f: 2, label: 'Surgery & ICU', code: 'F2' },
                { f: 1, label: 'Upper MRI & Rad', code: 'F1' },
                { f: 0, label: 'Grand Reception', code: 'G' },
              ].map((item) => (
                <button
                  key={item.f}
                  onClick={() => rideElevatorToFloor(item.f)}
                  className="p-2.5 rounded-xl bg-slate-800 hover:bg-indigo-600 hover:text-white border border-slate-700 text-left transition-all flex items-center justify-between"
                >
                  <span>{item.label}</span>
                  <span className="font-mono font-bold text-indigo-300">{item.code}</span>
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-400 text-center">Smooth cabin travel with realistic audio chime feedback.</p>
          </div>
        </div>
      )}

      {/* ==================== ROOM INSPECTOR MODAL ==================== */}
      {selectedRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 pointer-events-auto">
          <div className="relative w-full max-w-md glass-panel p-6 rounded-3xl shadow-2xl border border-sky-500/30 space-y-4">
            <button onClick={() => setSelectedRoom(null)} className="absolute top-4 right-4 text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>

            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-sky-500/20 text-sky-400 border border-sky-500/30">
                {selectedRoom.category || 'FACILITY'}
              </span>
              <h3 className="text-lg font-bold text-white mt-1">{selectedRoom.name}</h3>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">{selectedRoom.desc || 'High-performance clinical infrastructure with direct elevator access.'}</p>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-400 block font-semibold">Location</span>
                <span className="font-bold text-white">Floor {selectedRoom.floor || 'G'}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-400 block font-semibold">Operational Status</span>
                <span className="font-bold text-emerald-400">Online 24/7</span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => {
                  setSelectedRoom(null);
                  if (!isHumanWalkMode) toggleHumanWalkMode();
                  humanPosRef.current.set(selectedRoom.x || 0, (selectedRoom.floor === 'F1' ? 1 : 0) * FLOOR_HEIGHT + HUMAN_EYE_HEIGHT, selectedRoom.z || 0);
                  cameraRef.current.position.copy(humanPosRef.current);
                }}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Footprints className="w-4 h-4" /> Walk Here in Human View
              </button>
              <button
                onClick={() => startNavigationToItem(selectedRoom)}
                className="py-2.5 px-4 glass-button text-xs font-bold text-sky-300 hover:text-white flex items-center gap-1.5"
              >
                <Compass className="w-4 h-4" /> 3D Route
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== APPLICATION DEMO MODAL 1: DOCTOR HITL REVIEW ==================== */}
      {demoModal === 'DOCTOR_REVIEW' && activeDraft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 pointer-events-auto">
          <div className="w-full max-w-2xl glass-panel p-6 rounded-3xl border border-sky-500/40 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-sky-400" />
                <h3 className="text-base font-bold text-white">Strict HITL Doctor Review: Draft #{activeDraft.draftID}</h3>
              </div>
              <button onClick={() => setDemoModal(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Raw Patient EHR Data</span>
                <div>Patient: <strong className="text-white">{activeDraft.patientName}</strong></div>
                <div>Allergies: <strong className="text-rose-300">Penicillin, Sulfa, Aspirin</strong></div>
                <div>Troponin-I: <strong className="text-rose-400 font-mono">1.48 ng/mL (CRITICAL)</strong></div>
                <div>3T MRI: <span className="text-slate-300">Anterolateral subendocardial ischemia</span></div>
              </div>

              <div className="p-3 rounded-2xl bg-sky-950/40 border border-sky-500/30 space-y-2">
                <span className="text-[10px] text-sky-400 font-bold uppercase block">ClinicalAgent Proposal (94% Conf)</span>
                <p className="text-slate-200 leading-snug">{activeDraft.findings}</p>
                <span className="text-amber-300 font-semibold text-[11px] block">Specialist: Dr. Evelyn Reed (Cath Lab)</span>
              </div>
            </div>

            <textarea
              rows={2}
              placeholder="Enter physician sign-off notes..."
              value={doctorNotes}
              onChange={(e) => setDoctorNotes(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
            />

            <div className="flex justify-end gap-2 pt-1">
              <button onClick={() => handleDoctorSignOff('Rejected')} className="px-4 py-2 bg-rose-600/30 hover:bg-rose-600 text-rose-300 text-xs font-bold rounded-xl">
                Reject
              </button>
              <button onClick={() => handleDoctorSignOff('Approved')} className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-emerald-500/30">
                1-Click Validate & Sign Off
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== APPLICATION DEMO MODAL 2: LIVE BED MATRIX ==================== */}
      {demoModal === 'BED_MATRIX' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 pointer-events-auto">
          <div className="w-full max-w-2xl glass-panel p-6 rounded-3xl border border-emerald-500/40 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Bed className="w-5 h-5 text-emerald-400" /> Live Bed Matrix (&lt;500ms WebSockets)
              </h3>
              <button onClick={() => setDemoModal(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
              {allBeds.map((bed) => (
                <div key={bed.bedID} className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-1.5">
                  <div className="flex justify-between font-mono font-bold text-sky-400">
                    <span>{bed.bedID}</span>
                    <span className="text-[10px] text-slate-400">{bed.type}</span>
                  </div>
                  <div className="text-white font-semibold">{bed.wardNo}</div>
                  <span className={`inline-block text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    bed.status === 'Available' ? 'bg-emerald-500/20 text-emerald-300' :
                    bed.status === 'Occupied' ? 'bg-rose-500/20 text-rose-300' :
                    bed.status === 'Cleaning' ? 'bg-amber-500/20 text-amber-300 animate-pulse' :
                    'bg-slate-800 text-slate-300'
                  }`}>
                    {bed.status}
                  </span>
                  <div className="pt-1 flex gap-1">
                    {bed.status !== 'Cleaning' && (
                      <button onClick={() => handleDispatchCleaning(bed.bedID)} className="px-2 py-0.5 bg-amber-600 text-white rounded text-[10px] font-bold">
                        Clean
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== APPLICATION DEMO MODAL 3: CSSD RFID & REFILLS ==================== */}
      {demoModal === 'CSSD_RFID' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 pointer-events-auto">
          <div className="w-full max-w-2xl glass-panel p-6 rounded-3xl border border-amber-500/40 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <PackageCheck className="w-5 h-5 text-amber-400" /> CSSD RFID Surgical Trays & Refills
              </h3>
              <button onClick={() => setDemoModal(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <span className="text-slate-400 font-bold block">Autonomous InventoryAgent Pending Refill Orders:</span>
              {allRefillOrders.map((ord) => (
                <div key={ord.orderID} className="p-3 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-white">{ord.itemName} ({ord.quantity} Units)</div>
                    <div className="text-slate-400 text-[11px]">{ord.rationale}</div>
                  </div>
                  {ord.status === 'PendingApproval' ? (
                    <button onClick={() => handleApproveRefill(ord.orderID)} className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs">
                      1-Click Authorize
                    </button>
                  ) : (
                    <span className="text-emerald-400 font-mono font-bold">Approved</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== APPLICATION DEMO MODAL 4: AUDIT LEDGER ==================== */}
      {demoModal === 'AUDIT_VERIFY' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 pointer-events-auto">
          <div className="w-full max-w-lg glass-panel p-6 rounded-3xl border border-indigo-500/40 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-indigo-400" /> Tamper-Proof Cryptographic Audit Ledger
              </h3>
              <button onClick={() => setDemoModal(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-slate-300">
              Every AI draft, doctor review, prescription digital signature, and bed status transition is cryptographically chained using SHA-256 hashes.
            </p>

            <button onClick={handleVerifyLedger} className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-indigo-500/30">
              Run Real-Time SHA-256 Hash Chain Verification
            </button>

            {auditVerifyResult && (
              <div className="p-3.5 rounded-2xl bg-emerald-950/60 border border-emerald-500 text-emerald-200 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Audit Ledger Verified 100% Intact
                </div>
                <div>{auditVerifyResult.message}</div>
                <div className="font-mono text-[10px] text-emerald-400">Latest Block: {auditVerifyResult.latestHash?.slice(0, 24)}...</div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Constant Data Structures matching provided architectural masterplan
const CAMPUS_BLOCKS_DATA = [
  { id: 1, name: 'Block B1: Visitor Parking', type: 'PARKING', color: '#10b981', x: -37.5, z: -37.5, width: 22, depth: 22, desc: '120-bay outdoor visitor parking plaza with 8 fast EV charging ports.', isParking: true, evBays: 8 },
  { id: 2, name: 'Block B2: Staff Parking', type: 'PARKING', color: '#059669', x: -12.5, z: -37.5, width: 22, depth: 22, desc: 'Solar-canopied parking structure reserved for physicians and surgeons.', isParking: true, evBays: 6 },
  { id: 3, name: 'Block B3: Ambulance Bay', type: 'PARKING', color: '#f43f5e', x: 12.5, z: -37.5, width: 22, depth: 22, desc: '6 rapid-access ambulance bays connected directly into Ground Emergency Triage.', isParking: true, evBays: 4 },
  { id: 4, name: 'Block B4: VIP Valet', type: 'PARKING', color: '#f59e0b', x: 37.5, z: -37.5, width: 22, depth: 22, desc: 'Sheltered glass pavilion and circular valet drop-off for hospital VIPs.', isParking: true, evBays: 4 },
  { id: 5, name: 'Block B5: Botanical Park', type: 'GARDEN', color: '#14b8a6', x: -37.5, z: -12.5, width: 22, depth: 22, desc: 'Landscaped courtyard with natural walking paths and serene water fountain.', isParking: false },
  { id: 6, name: 'Block B6: Tower Wing', type: 'TOWER', color: '#38bdf8', x: -12.5, z: -12.5, width: 22, depth: 22, desc: 'Clinical wing housing Upper MRI diagnostics, Surgery, and Inpatient Wards.', isParking: false },
  { id: 7, name: 'Block B7: Smart Lift Core', type: 'TOWER', color: '#6366f1', x: 12.5, z: -12.5, width: 22, depth: 22, desc: 'Single high-speed smart elevator connecting Ground Reception directly to Upper MRI and all hospital floors.', isParking: false },
  { id: 8, name: 'Block B8: Therapy Courtyard', type: 'GARDEN', color: '#10b981', x: 37.5, z: -12.5, width: 22, depth: 22, desc: 'Outdoor physical therapy circuit with varied terrain walking tracks.', isParking: false },
  { id: 9, name: 'Block B9: Solarium Flora', type: 'GARDEN', color: '#10b981', x: -37.5, z: 12.5, width: 22, depth: 22, desc: 'Glass enclosed solarium with tropical flora and relaxation benches.', isParking: false },
  { id: 10, name: 'Block B10: ER Clinical Wing', type: 'TOWER', color: '#38bdf8', x: -12.5, z: 12.5, width: 22, depth: 22, desc: 'Emergency Triage, Trauma Resuscitation, and Outpatient Consulting Rooms.', isParking: false },
  { id: 11, name: 'Block B11: Grand Reception Plaza', type: 'PLAZA', color: '#38bdf8', x: 12.5, z: 12.5, width: 22, depth: 22, desc: 'Main Grand Reception rotunda, registration desk, and outpatient promenade.', isParking: false },
  { id: 12, name: 'Block B12: Research Pavilion', type: 'FACILITY', color: '#a855f7', x: 37.5, z: 12.5, width: 22, depth: 22, desc: 'Specialized pathology lab, genomic diagnostic center, and clinical research.', isParking: false },
  { id: 13, name: 'Block B13: CSSD Supply Dock', type: 'FACILITY', color: '#64748b', x: -37.5, z: 37.5, width: 22, depth: 22, desc: 'Secure sterilization docks, laundry processing, and supply receiving dock.', isParking: false },
  { id: 14, name: 'Block B14: Cryogenic Oxygen Plant', type: 'FACILITY', color: '#64748b', x: -12.5, z: 37.5, width: 22, depth: 22, desc: 'Triple backup generator substation and liquid medical oxygen tanks.', isParking: false },
  { id: 15, name: 'Block B15: Cafeteria Terrace', type: 'FACILITY', color: '#f59e0b', x: 12.5, z: 37.5, width: 22, depth: 22, desc: 'Outdoor shaded dining terrace, coffee barista station, and visitor lounge.', isParking: false },
  { id: 16, name: 'Block B16: EV Transit Hub', type: 'PARKING', color: '#10b981', x: 37.5, z: 37.5, width: 22, depth: 22, desc: 'Secondary parking deck with 85 stalls and shuttle bus connection hub.', isParking: true, evBays: 6 },
];

const DIRECTORY_FACILITIES_DATA = [
  { id: 'G-RECEP', name: 'Designer Reception & Waiting Lounge', category: 'RECEPTION', type: 'Admission Lounge', floor: 'G', x: 0, z: 0, desc: 'Natural oak wood vertical slats, wave relief wall, reception counter, and smart elevator access.' },
  { id: 'F1-MRI', name: '3T High-Field MRI Scanner Suite', category: 'MRI', type: 'Radiology Imaging', floor: 'F1', x: -9, z: -7, desc: 'Upper Floor 1 3T MRI Scanner with cardiac and neuro diffusion protocols.' },
  { id: 'F2-ICU', name: 'Floor 2 Critical Intensive Care (ICU)', category: 'SURGERY', type: 'Critical Care', floor: 'F2', x: -9, z: 7, desc: '24-bed critical ICU with invasive monitoring and direct cath lab connectivity.' },
  { id: 'R-HELI', name: 'Roof Helipad Touchdown Deck', category: 'EMERGENCY', type: 'Aviation Emergency', floor: 'R', x: 0, z: 0, desc: 'FAA illuminated rooftop helicopter landing deck with emergency air evacuation.' },
  { id: 'B1-PARK', name: 'West Visitor Parking Plaza (B1)', category: 'PARKING', type: 'Campus Parking', floor: 'G', x: -37.5, z: -37.5, desc: '120 visitor stalls with 8 high-speed EV chargers.' },
  { id: 'LIFT-A', name: 'Smart Reception Elevator Shaft A', category: 'LIFT', type: 'Vertical Transport', floor: 'G', x: 6.8, z: -10.5, desc: 'Express cabin connecting Ground Reception Lounge directly to Upper MRI and all floors.' },
];

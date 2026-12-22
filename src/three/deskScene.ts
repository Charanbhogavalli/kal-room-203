import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PhoneStatus } from '../types/game';
import {
  createClockDialTexture,
  createContactShadowTexture,
  createCorkTexture,
  createDeskWoodTexture,
  createNotebookCoverTexture,
  createRupeeNoteTexture,
  createWallTexture,
  drawCalendarSlipCanvas,
  drawHallTicketCanvas,
  drawNotebookPageCanvas,
  drawPhoneScreenCanvas,
} from './textures';

export type RoomCameraPreset = 'title' | 'desk' | 'wallet' | 'phone' | 'door' | 'ending';
export type RoomPropAction = 'wallet' | 'phone' | 'lamp' | 'notebook' | 'door' | 'stamp';

export interface RoomSceneState {
  mode: 'title' | 'game' | 'ending';
  day: number;
  money: number;
  energy: number;
  energyMax: number;
  readiness: number;
  raviTrust: number;
  meeraTrust: number;
  phoneStatus: PhoneStatus;
  deferredCount: number;
  placedCellsCount: number;
  examFeePaid: boolean;
  examFeeAmount: number;
  hasRaviDoorPacket: boolean;
  sunlightEnabled: boolean;
  cameraPreset: RoomCameraPreset;
  threadPulseNonce?: number;
  stampPulseNonce?: number;
  hungry?: boolean;
  isRaining?: boolean;
  powerCut?: boolean;
  debt?: number;
  urgencyLevel?: number;
  hasDoorNote?: boolean;
}

interface CameraTarget {
  pos: THREE.Vector3;
  look: THREE.Vector3;
}

const CAMERA_PRESETS: Record<RoomCameraPreset, CameraTarget> = {
  title: { pos: new THREE.Vector3(0.35, 3.65, 5.15), look: new THREE.Vector3(0.0, 0.28, 0.05) },
  desk: { pos: new THREE.Vector3(0.0, 4.9, 4.45), look: new THREE.Vector3(0.0, 0.12, -0.1) },
  wallet: { pos: new THREE.Vector3(-2.35, 2.35, 2.65), look: new THREE.Vector3(-2.05, 0.15, 0.68) },
  phone: { pos: new THREE.Vector3(2.25, 2.25, 2.35), look: new THREE.Vector3(2.02, 0.08, 0.35) },
  door: { pos: new THREE.Vector3(2.45, 2.05, 3.55), look: new THREE.Vector3(3.15, 0.68, -1.65) },
  ending: { pos: new THREE.Vector3(0.0, 4.15, 5.45), look: new THREE.Vector3(0.0, 0.65, -0.2) },
};

/** Compute realistic folded Indian note denominations from remaining rupees */
function computeNoteStack(amount: number): Array<500 | 100 | 50 | 20 | 10> {
  const result: Array<500 | 100 | 50 | 20 | 10> = [];
  let rem = Math.max(0, Math.round(amount));
  const denoms: Array<500 | 100 | 50 | 20 | 10> = [500, 100, 50, 20, 10];
  for (const d of denoms) {
    while (rem >= d && result.length < 7) {
      result.push(d);
      rem -= d;
    }
  }
  return result;
}

/** Detect software WebGL rasterizer from GPU renderer string only */
function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class HostelDeskScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2(0, 0);
  private parallaxTarget = { x: 0, y: 0 };
  private parallaxCurrent = { x: 0, y: 0 };

  // Dynamic lights
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private lampLight!: THREE.PointLight;
  private lampBulbMat!: THREE.MeshStandardMaterial;

  // Dynamic props & references
  private notebookCoverPivot!: THREE.Group;
  private notebookPageStack!: THREE.Mesh;
  private pageCanvas!: HTMLCanvasElement;
  private pageTex!: THREE.CanvasTexture;

  private phoneGroup!: THREE.Group;
  private phoneCanvas!: HTMLCanvasElement;
  private phoneTex!: THREE.CanvasTexture;
  private phoneBuzzTimer = 0;

  private walletFlapPivot!: THREE.Group;
  private walletNotesGroup!: THREE.Group;
  private noteTextures: Record<number, THREE.CanvasTexture> = {};

  private clockHourHand!: THREE.Group;
  private clockMinHand!: THREE.Group;

  private hallCanvas!: HTMLCanvasElement;
  private hallTex!: THREE.CanvasTexture;
  private stampGroup!: THREE.Group;
  private stampAnim = 0;

  private calendarCanvas!: HTMLCanvasElement;
  private calendarTex!: THREE.CanvasTexture;
  private threadGroup!: THREE.Group;
  private threadTwang = 0;

  private doorPacketGroup!: THREE.Group;
  private ceilingFanPivot!: THREE.Group;
  private fanSpeed = 5.4;
  private rainGroup!: THREE.LineSegments;
  private rainPositions!: Float32Array;
  private debtTagMesh!: THREE.Mesh;
  private steamPoints!: THREE.Points;
  private dustPoints!: THREE.Points;
  private endingFanGroup!: THREE.Group;
  private contactTex!: THREE.CanvasTexture;

  // Clickable proxy list
  private clickables: THREE.Object3D[] = [];
  private onPropClick?: (action: RoomPropAction) => void;

  // Animation state
  private state: RoomSceneState;
  private camPos = new THREE.Vector3();
  private camLook = new THREE.Vector3();
  private lastTime = 0;
  private elapsed = 0;
  private frameId = 0;
  private disposed = false;
  private lastThreadNonce = 0;
  private lastStampNonce = 0;
  private lastPhoneState = '';
  private lastNotesKey = '';
  private lastPageDay = -1;
  private lastHallKey = '';
  private lastCalKey = '';
  private lastDeferred = -1;

  // Reusable math scratch (zero GC in loop)
  private readonly _tmpPos = new THREE.Vector3();
  private readonly _tmpLook = new THREE.Vector3();
  private readonly _tmpColor = new THREE.Color();
  private readonly _sunWarm = new THREE.Color('#FFF0CF');
  private readonly _sunGold = new THREE.Color('#F7A94B');
  private readonly _sunDusk = new THREE.Color('#CE6D48');
  private readonly _fogDay = new THREE.Color('#3D2B1F');
  private readonly _fogDusk = new THREE.Color('#271A15');
  private readonly _fogRain = new THREE.Color('#27323F');
  private readonly _lastRaycastMs = { v: 0 };

  constructor(
    container: HTMLElement,
    initialState: RoomSceneState,
    onPropClick?: (action: RoomPropAction) => void
  ) {
    this.container = container;
    this.state = initialState;
    this.onPropClick = onPropClick;
    this.isSoftwareGl = detectSoftwareGl();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#2C1E15');
    this.scene.fog = new THREE.FogExp2('#3D2B1F', 0.048);

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(240, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 45);
    const startPreset = CAMERA_PRESETS[initialState.cameraPreset] ?? CAMERA_PRESETS.title;
    this.camPos.copy(startPreset.pos);
    this.camLook.copy(startPreset.look);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5)
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    // Procedural studio environment for crisp brass, steel, and glass reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    pmrem.dispose();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.contactTex = createContactShadowTexture();

    this.setupLighting();
    this.buildRoomAndDesk(maxAniso);
    this.buildNotebook(maxAniso);
    this.buildWallet(maxAniso);
    this.buildPhone(maxAniso);
    this.buildClock(maxAniso);
    this.buildLamp();
    this.buildChaiTumbler();
    this.buildHallTicketAndStamp(maxAniso);
    this.buildCorkboardAndThreads(maxAniso);
    this.buildPencilAndDoorPacket();
    this.buildCeilingFan();
    this.buildWindowRain();
    this.buildDebtTag();
    this.buildDustMotes();
    this.buildEndingFan();

    this.applyStateTextures();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.lastTime = performance.now();
    this.tick();
  }

  private setupLighting(): void {
    this.hemiLight = new THREE.HemisphereLight('#FBE9CE', '#4D3220', 0.92);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#FFF0CF', 2.15);
    this.sunLight.position.set(-5.2, 6.2, 3.2);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 18;
    const d = 5.4;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);

    // Warm hostel desk lamp light (intensifies toward dusk/night; no extra shadow pass)
    this.lampLight = new THREE.PointLight('#FFC36E', 0.9, 9.5, 1.6);
    this.lampLight.position.set(-2.35, 1.9, -1.55);
    this.scene.add(this.lampLight);
  }

  private addContactShadow(x: number, z: number, sx: number, sz: number, opacity = 0.42): void {
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(sx, sz),
      new THREE.MeshBasicMaterial({
        map: this.contactTex,
        transparent: true,
        opacity,
        depthWrite: false,
      })
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(x, 0.004, z);
    this.scene.add(plane);
  }

  private registerClickable(obj: THREE.Object3D, action: RoomPropAction): void {
    obj.userData.propAction = action;
    obj.traverse((child) => {
      child.userData.propAction = action;
    });
    this.clickables.push(obj);
  }

  private buildRoomAndDesk(aniso: number): void {
    const { map: woodMap, bumpMap: woodBump } = createDeskWoodTexture(aniso);
    const deskMat = new THREE.MeshStandardMaterial({
      map: woodMap,
      bumpMap: woodBump,
      bumpScale: 0.025,
      roughness: 0.72,
      metalness: 0.04,
    });

    // Main hostel tabletop (flush top at y = 0)
    const tabletop = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.24, 5.4), deskMat);
    tabletop.position.set(0, -0.12, 0.2);
    tabletop.receiveShadow = true;
    tabletop.castShadow = true;
    this.scene.add(tabletop);

    // Front brass/wood trim lip
    const lipMat = new THREE.MeshStandardMaterial({ color: '#4B3220', roughness: 0.65, metalness: 0.06 });
    const frontLip = new THREE.Mesh(new THREE.BoxGeometry(9.66, 0.09, 0.14), lipMat);
    frontLip.position.set(0, -0.2, 2.9);
    this.scene.add(frontLip);

    // Back limewash hostel wall
    const wallTex = createWallTexture(aniso);
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.94, metalness: 0 });
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 7.2), wallMat);
    backWall.position.set(0, 3.0, -2.45);
    backWall.receiveShadow = true;
    this.scene.add(backWall);

    // Left wall + grilled hostel window opening
    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(9, 7.2), wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-4.8, 3.0, 1.0);
    leftWall.receiveShadow = true;
    this.scene.add(leftWall);

    // Window glowing afternoon sky pane
    const winSky = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 2.7),
      new THREE.MeshBasicMaterial({ color: '#FDE6BC' })
    );
    winSky.rotation.y = Math.PI / 2;
    winSky.position.set(-4.76, 2.25, -0.25);
    this.scene.add(winSky);

    // Window iron frame & bars
    const ironMat = new THREE.MeshStandardMaterial({ color: '#262930', roughness: 0.55, metalness: 0.65 });
    for (let i = -1; i <= 1; i++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.7, 8), ironMat);
      bar.position.set(-4.72, 2.25, -0.25 + i * 0.65);
      bar.castShadow = true;
      this.scene.add(bar);
    }
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 2.65), ironMat);
    crossBar.position.set(-4.72, 2.1, -0.25);
    this.scene.add(crossBar);

    // Right hallway door sliver (for Ravi's Friday note payoff)
    const doorFrameMat = new THREE.MeshStandardMaterial({ color: '#3F2819', roughness: 0.78 });
    const doorPanelMat = new THREE.MeshStandardMaterial({ color: '#61412A', roughness: 0.8 });
    const doorGroup = new THREE.Group();
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.55, 4.4, 0.08), doorPanelMat);
    door.position.set(3.85, 2.0, -2.38);
    door.receiveShadow = true;
    doorGroup.add(door);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.5, 0.14), doorFrameMat);
    frame.position.set(3.04, 2.0, -2.36);
    doorGroup.add(frame);
    // Warm corridor light strip peeking under door crack
    const crack = new THREE.Mesh(
      new THREE.PlaneGeometry(1.48, 0.06),
      new THREE.MeshBasicMaterial({ color: '#FCD58E' })
    );
    crack.position.set(3.85, 0.04, -2.32);
    doorGroup.add(crack);
    this.scene.add(doorGroup);
    this.registerClickable(doorGroup, 'door');
  }

  private buildNotebook(aniso: number): void {
    const group = new THREE.Group();
    group.position.set(-0.05, 0, 0.18);
    group.rotation.y = -0.025;
    this.addContactShadow(-0.05, 0.2, 2.95, 3.25, 0.45);

    // Cloth navy back board
    const spineMat = new THREE.MeshStandardMaterial({ color: '#1F3457', roughness: 0.82 });
    const backBoard = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.05, 2.75), spineMat);
    backBoard.position.set(0, 0.025, 0);
    backBoard.castShadow = true;
    backBoard.receiveShadow = true;
    group.add(backBoard);

    // Stacked ruled pages block (height shrinks Day 1 -> Day 7)
    const stackMat = new THREE.MeshStandardMaterial({ color: '#EDD8B2', roughness: 0.92 });
    this.notebookPageStack = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.15, 2.62), stackMat);
    this.notebookPageStack.position.set(0.03, 0.11, 0);
    this.notebookPageStack.castShadow = true;
    this.notebookPageStack.receiveShadow = true;
    group.add(this.notebookPageStack);

    // Active ruled page top canvas
    this.pageCanvas = document.createElement('canvas');
    this.pageCanvas.width = 512;
    this.pageCanvas.height = 600;
    drawNotebookPageCanvas(this.pageCanvas, this.state.day);
    this.pageTex = new THREE.CanvasTexture(this.pageCanvas);
    this.pageTex.colorSpace = THREE.SRGBColorSpace;
    this.pageTex.anisotropy = aniso;

    const topPage = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 2.6),
      new THREE.MeshStandardMaterial({
        map: this.pageTex,
        roughness: 0.94,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    topPage.rotation.x = -Math.PI / 2;
    topPage.position.set(0.03, 0.19, 0);
    topPage.receiveShadow = true;
    group.add(topPage);

    // 10 helical metal spiral rings along left edge
    const metalMat = new THREE.MeshStandardMaterial({
      color: '#BFC5D0',
      metalness: 0.88,
      roughness: 0.24,
    });
    const ringGeo = new THREE.TorusGeometry(0.11, 0.017, 8, 18, Math.PI * 1.45);
    for (let i = 0; i < 10; i++) {
      const z = -1.08 + i * 0.24;
      const ring = new THREE.Mesh(ringGeo, metalMat);
      ring.position.set(-1.12, 0.14, z);
      ring.rotation.y = Math.PI / 2;
      ring.rotation.z = -0.35;
      ring.castShadow = true;
      group.add(ring);
    }

    // Hinged front cream cover ("KAL") — closes on title, flips open during game!
    this.notebookCoverPivot = new THREE.Group();
    this.notebookCoverPivot.position.set(-1.14, 0.18, 0);

    const coverTex = createNotebookCoverTexture(aniso);
    const coverMat = new THREE.MeshStandardMaterial({ map: coverTex, roughness: 0.88 });
    const coverInnerMat = new THREE.MeshStandardMaterial({ color: '#E8CDA0', roughness: 0.94 });
    const coverMesh = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.032, 2.7), [
      coverInnerMat,
      coverInnerMat,
      coverMat,
      coverInnerMat,
      coverInnerMat,
      coverInnerMat,
    ]);
    coverMesh.position.set(1.15, 0.02, 0);
    coverMesh.castShadow = true;
    coverMesh.receiveShadow = true;
    this.notebookCoverPivot.add(coverMesh);
    group.add(this.notebookCoverPivot);

    // Small coral ribbon bookmark peeking bottom-right
    const ribbon = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.008, 0.34),
      new THREE.MeshStandardMaterial({ color: '#E65B62', roughness: 0.85 })
    );
    ribbon.position.set(0.75, 0.04, 1.42);
    ribbon.rotation.y = 0.06;
    group.add(ribbon);

    this.scene.add(group);
    this.registerClickable(group, 'notebook');
  }

  private buildWallet(aniso: number): void {
    const group = new THREE.Group();
    group.position.set(-2.22, 0, 0.72);
    group.rotation.y = 0.28;
    this.addContactShadow(-2.22, 0.72, 1.42, 1.0, 0.45);

    const leatherOuter = new THREE.MeshStandardMaterial({
      color: '#5A3620',
      roughness: 0.78,
      metalness: 0.04,
    });
    const leatherInner = new THREE.MeshStandardMaterial({
      color: '#3D2212',
      roughness: 0.86,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#D5AD5D',
      metalness: 0.88,
      roughness: 0.24,
    });

    // Wallet base pocket
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.09, 0.74), leatherOuter);
    base.position.set(0, 0.045, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    // Inner lining recess
    const lining = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.02, 0.64), leatherInner);
    lining.position.set(0, 0.095, 0);
    group.add(lining);

    // Pre-build note textures for Indian denominations
    ([500, 100, 50, 20, 10] as const).forEach((v) => {
      this.noteTextures[v] = createRupeeNoteTexture(v, aniso);
    });

    // Stacked rupee bills inside the wallet
    this.walletNotesGroup = new THREE.Group();
    this.walletNotesGroup.position.set(0, 0.11, -0.05);
    group.add(this.walletNotesGroup);

    // Hinged leather top flap (opens when inspecting wallet!)
    this.walletFlapPivot = new THREE.Group();
    this.walletFlapPivot.position.set(0, 0.11, -0.36);

    const flap = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.045, 0.72), leatherOuter);
    flap.position.set(0, 0.02, 0.36);
    flap.castShadow = true;
    this.walletFlapPivot.add(flap);

    const snap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 16), brassMat);
    snap.position.set(0.42, 0.048, 0.4);
    this.walletFlapPivot.add(snap);

    group.add(this.walletFlapPivot);
    this.scene.add(group);
    this.registerClickable(group, 'wallet');
  }

  private refreshWalletNotes(): void {
    const notes = computeNoteStack(this.state.money);
    const key = notes.join(',');
    if (key === this.lastNotesKey) return;
    this.lastNotesKey = key;

    // Dispose old meshes cleanly
    while (this.walletNotesGroup.children.length > 0) {
      const child = this.walletNotesGroup.children[0] as THREE.Mesh;
      child.geometry.dispose();
      (child.material as THREE.Material).dispose();
      this.walletNotesGroup.remove(child);
    }

    notes.forEach((val, i) => {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.94, 0.012, 0.48),
        new THREE.MeshStandardMaterial({
          map: this.noteTextures[val],
          roughness: 0.9,
        })
      );
      // Slight natural fanning & peeking out
      mesh.position.set((i - notes.length / 2) * 0.025, i * 0.015, -0.06 - i * 0.022);
      mesh.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.045;
      mesh.castShadow = true;
      this.walletNotesGroup.add(mesh);
    });
  }

  private buildPhone(aniso: number): void {
    this.phoneGroup = new THREE.Group();
    this.phoneGroup.position.set(2.05, 0, 0.38);
    this.phoneGroup.rotation.y = -0.24;
    this.addContactShadow(2.05, 0.38, 0.78, 1.32, 0.42);

    const frameMat = new THREE.MeshStandardMaterial({
      color: '#252830',
      metalness: 0.72,
      roughness: 0.32,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.055, 1.24), frameMat);
    body.position.set(0, 0.028, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    this.phoneGroup.add(body);

    // Glowing dynamic screen
    this.phoneCanvas = document.createElement('canvas');
    this.phoneCanvas.width = 256;
    this.phoneCanvas.height = 460;
    this.phoneTex = new THREE.CanvasTexture(this.phoneCanvas);
    this.phoneTex.colorSpace = THREE.SRGBColorSpace;
    this.phoneTex.anisotropy = aniso;

    const screenMat = new THREE.MeshStandardMaterial({
      map: this.phoneTex,
      emissive: '#FFFFFF',
      emissiveMap: this.phoneTex,
      emissiveIntensity: 0.45,
      roughness: 0.14,
      metalness: 0.1,
    });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 1.12), screenMat);
    screen.rotation.x = -Math.PI / 2;
    screen.position.set(0, 0.058, 0);
    this.phoneGroup.add(screen);

    this.scene.add(this.phoneGroup);
    this.registerClickable(this.phoneGroup, 'phone');
  }

  private buildClock(aniso: number): void {
    const group = new THREE.Group();
    group.position.set(-2.12, 0, -0.92);
    group.rotation.y = 0.42;
    this.addContactShadow(-2.12, -0.92, 0.92, 0.62, 0.4);

    const brassMat = new THREE.MeshStandardMaterial({
      color: '#C79B47',
      metalness: 0.88,
      roughness: 0.24,
    });
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.08, 10), brassMat);
    foot.position.set(-0.22, 0.04, 0);
    const footR = foot.clone();
    footR.position.x = 0.22;
    group.add(foot, footR);

    const caseBody = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.24, 24), brassMat);
    caseBody.rotation.x = Math.PI / 2;
    caseBody.position.set(0, 0.43, 0);
    caseBody.castShadow = true;
    group.add(caseBody);

    // Vintage twin alarm bells on top
    const bellGeo = new THREE.SphereGeometry(0.13, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62);
    const bellL = new THREE.Mesh(bellGeo, brassMat);
    bellL.position.set(-0.24, 0.78, 0);
    bellL.rotation.z = 0.42;
    const bellR = bellL.clone();
    bellR.position.x = 0.24;
    bellR.rotation.z = -0.42;
    group.add(bellL, bellR);

    const dial = new THREE.Mesh(
      new THREE.CircleGeometry(0.34, 24),
      new THREE.MeshStandardMaterial({ map: createClockDialTexture(aniso), roughness: 0.8 })
    );
    dial.position.set(0, 0.43, 0.125);
    group.add(dial);

    // Clock hands (hour + minute)
    const inkMat = new THREE.MeshStandardMaterial({ color: '#243B62', roughness: 0.5 });
    this.clockHourHand = new THREE.Group();
    this.clockHourHand.position.set(0, 0.43, 0.136);
    const hh = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.18, 0.01), inkMat);
    hh.position.set(0, 0.08, 0);
    this.clockHourHand.add(hh);
    group.add(this.clockHourHand);

    this.clockMinHand = new THREE.Group();
    this.clockMinHand.position.set(0, 0.43, 0.142);
    const mh = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.25, 0.01), inkMat);
    mh.position.set(0, 0.11, 0);
    this.clockMinHand.add(mh);
    group.add(this.clockMinHand);

    this.scene.add(group);
  }

  private buildLamp(): void {
    const group = new THREE.Group();
    group.position.set(-2.9, 0, -1.55);
    this.addContactShadow(-2.9, -1.55, 0.96, 0.96, 0.48);

    const ironMat = new THREE.MeshStandardMaterial({ color: '#2C313A', metalness: 0.72, roughness: 0.4 });
    const shadeMat = new THREE.MeshStandardMaterial({ color: '#4E6B47', roughness: 0.42, metalness: 0.18 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#CE9F4A', metalness: 0.88, roughness: 0.26 });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.1, 20), ironMat);
    base.position.y = 0.05;
    base.castShadow = true;
    group.add(base);

    const neckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.1, 0),
      new THREE.Vector3(-0.08, 1.05, -0.04),
      new THREE.Vector3(0.42, 1.85, 0.18),
    ]);
    const neck = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 18, 0.036, 8, false), brassMat);
    neck.castShadow = true;
    group.add(neck);

    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.42, 20, 1, true), shadeMat);
    shade.position.set(0.55, 1.72, 0.22);
    shade.rotation.z = -0.32;
    shade.material.side = THREE.DoubleSide;
    shade.castShadow = true;
    group.add(shade);

    this.lampBulbMat = new THREE.MeshStandardMaterial({
      color: '#FFF4DA',
      emissive: '#FFC96E',
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), this.lampBulbMat);
    bulb.position.set(0.54, 1.62, 0.22);
    group.add(bulb);

    // Clickable pull-cord chain (sleep / end day!)
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.45, 6), brassMat);
    cord.position.set(0.42, 1.38, 0.22);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), brassMat);
    bead.position.set(0.42, 1.15, 0.22);
    group.add(cord, bead);

    this.scene.add(group);
    this.registerClickable(group, 'lamp');
  }

  private buildChaiTumbler(): void {
    const group = new THREE.Group();
    group.position.set(2.38, 0, -1.05);
    this.addContactShadow(2.38, -1.05, 0.65, 0.65, 0.38);

    // Stainless steel cutting-chai glass profile via LatheGeometry
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.16, 0),
      new THREE.Vector2(0.22, 0.52),
      new THREE.Vector2(0.23, 0.54),
      new THREE.Vector2(0.21, 0.54),
      new THREE.Vector2(0.15, 0.04),
      new THREE.Vector2(0, 0.04),
    ];
    const steelMat = new THREE.MeshStandardMaterial({
      color: '#D5DAE0',
      metalness: 0.92,
      roughness: 0.18,
    });
    const glass = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), steelMat);
    glass.castShadow = true;
    group.add(glass);

    const chai = new THREE.Mesh(
      new THREE.CircleGeometry(0.185, 18),
      new THREE.MeshStandardMaterial({ color: '#7D4B28', roughness: 0.25 })
    );
    chai.rotation.x = -Math.PI / 2;
    chai.position.y = 0.42;
    group.add(chai);

    // Rising gentle steam wisps
    const steamCount = 12;
    const steamPos = new Float32Array(steamCount * 3);
    for (let i = 0; i < steamCount; i++) {
      steamPos[i * 3] = (Math.random() - 0.5) * 0.14;
      steamPos[i * 3 + 1] = 0.55 + Math.random() * 0.65;
      steamPos[i * 3 + 2] = (Math.random() - 0.5) * 0.14;
    }
    const steamGeo = new THREE.BufferGeometry();
    steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
    this.steamPoints = new THREE.Points(
      steamGeo,
      new THREE.PointsMaterial({
        color: '#FFF6E8',
        size: 0.09,
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
      })
    );
    group.add(this.steamPoints);
    this.scene.add(group);
  }

  private buildHallTicketAndStamp(aniso: number): void {
    this.hallCanvas = document.createElement('canvas');
    this.hallCanvas.width = 360;
    this.hallCanvas.height = 220;
    this.hallTex = new THREE.CanvasTexture(this.hallCanvas);
    this.hallTex.colorSpace = THREE.SRGBColorSpace;
    this.hallTex.anisotropy = aniso;

    const ticket = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 0.014, 0.84),
      new THREE.MeshStandardMaterial({ map: this.hallTex, roughness: 0.9 })
    );
    ticket.position.set(1.55, 0.008, -1.08);
    ticket.rotation.y = 0.14;
    ticket.receiveShadow = true;
    ticket.castShadow = true;
    this.scene.add(ticket);
    this.registerClickable(ticket, 'stamp');

    // Wooden rubber fee stamp
    this.stampGroup = new THREE.Group();
    this.stampGroup.position.set(1.62, 0.0, -0.45);
    const wood = new THREE.MeshStandardMaterial({ color: '#794626', roughness: 0.62 });
    const brass = new THREE.MeshStandardMaterial({ color: '#C6973F', metalness: 0.85, roughness: 0.28 });
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.18), new THREE.MeshStandardMaterial({ color: '#8C262C', roughness: 0.88 }));
    pad.position.y = 0.04;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.06, 12), brass);
    collar.position.y = 0.11;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), wood);
    knob.position.y = 0.22;
    this.stampGroup.add(pad, collar, knob);
    this.stampGroup.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) c.castShadow = true;
    });
    this.scene.add(this.stampGroup);
    this.registerClickable(this.stampGroup, 'stamp');
  }

  private buildCorkboardAndThreads(aniso: number): void {
    const group = new THREE.Group();
    group.position.set(0.35, 1.58, -2.35);

    const frameMat = new THREE.MeshStandardMaterial({ color: '#583A24', roughness: 0.78 });
    const corkMat = new THREE.MeshStandardMaterial({ map: createCorkTexture(aniso), roughness: 0.94 });

    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.38, 0.08), frameMat);
    frame.castShadow = true;
    group.add(frame);

    const cork = new THREE.Mesh(new THREE.PlaneGeometry(2.96, 1.16), corkMat);
    cork.position.z = 0.045;
    group.add(cork);

    // Pinned Tomorrow / Kal Calendar Card
    this.calendarCanvas = document.createElement('canvas');
    this.calendarCanvas.width = 320;
    this.calendarCanvas.height = 210;
    this.calendarTex = new THREE.CanvasTexture(this.calendarCanvas);
    this.calendarTex.colorSpace = THREE.SRGBColorSpace;
    this.calendarTex.anisotropy = aniso;

    const slip = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 0.92, 0.015),
      new THREE.MeshStandardMaterial({ map: this.calendarTex, roughness: 0.92 })
    );
    slip.position.set(0.62, 0.02, 0.065);
    slip.rotation.z = -0.04;
    slip.castShadow = true;
    group.add(slip);

    // Coral pushpin
    const pin = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 12, 10),
      new THREE.MeshStandardMaterial({ color: '#E65B62', roughness: 0.35, metalness: 0.25 })
    );
    pin.position.set(0.6, 0.42, 0.1);
    group.add(pin);

    this.scene.add(group);

    // Red braided catenary consequence threads connecting notebook -> corkboard
    this.threadGroup = new THREE.Group();
    this.scene.add(this.threadGroup);
  }

  private rebuildThreads(): void {
    const count = Math.min(4, Math.max(0, this.state.deferredCount));
    if (count === this.lastDeferred) return;
    this.lastDeferred = count;

    while (this.threadGroup.children.length > 0) {
      const ch = this.threadGroup.children[0] as THREE.Mesh;
      ch.geometry.dispose();
      (ch.material as THREE.Material).dispose();
      this.threadGroup.remove(ch);
    }

    if (count === 0) return;

    const threadMat = new THREE.MeshStandardMaterial({
      color: '#C93D45',
      roughness: 0.72,
      emissive: '#4D1014',
      emissiveIntensity: 0.18,
    });

    for (let i = 0; i < count; i++) {
      const start = new THREE.Vector3(1.06, 0.22, -0.4 + i * 0.36);
      const end = new THREE.Vector3(0.95 + (i - 1) * 0.14, 1.98, -2.25);
      const mid = new THREE.Vector3(
        (start.x + end.x) * 0.5 + 0.15,
        Math.min(start.y, end.y) + 0.24 - i * 0.08,
        (start.z + end.z) * 0.5
      );
      const curve = new THREE.CatmullRomCurve3([start, mid, end]);
      const geo = new THREE.TubeGeometry(curve, 22, 0.015, 6, false);
      const mesh = new THREE.Mesh(geo, threadMat.clone());
      mesh.castShadow = !this.isSoftwareGl;
      this.threadGroup.add(mesh);
    }
  }

  private buildPencilAndDoorPacket(): void {
    // Marigold hexagonal hostel pencil
    const pencil = new THREE.Group();
    pencil.position.set(-1.38, 0.04, 1.15);
    pencil.rotation.y = 0.62;
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 1.4, 6),
      new THREE.MeshStandardMaterial({ color: '#F4A51C', roughness: 0.5 })
    );
    body.rotation.z = Math.PI / 2;
    body.castShadow = true;
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.036, 0.18, 6),
      new THREE.MeshStandardMaterial({ color: '#E4C191', roughness: 0.85 })
    );
    tip.rotation.z = -Math.PI / 2;
    tip.position.x = 0.79;
    const eraser = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.038, 0.14, 8),
      new THREE.MeshStandardMaterial({ color: '#E39798', roughness: 0.9 })
    );
    eraser.rotation.z = Math.PI / 2;
    eraser.position.x = -0.76;
    pencil.add(body, tip, eraser);
    this.scene.add(pencil);

    // Friday solved PAST PAPERS + ₹50 payback slipped under doorway!
    this.doorPacketGroup = new THREE.Group();
    this.doorPacketGroup.position.set(3.25, 0.02, -1.75);
    const papers = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.03, 0.86),
      new THREE.MeshStandardMaterial({ color: '#FAF1DF', roughness: 0.92 })
    );
    papers.rotation.y = -0.22;
    papers.castShadow = true;
    const fifty = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.014, 0.16),
      new THREE.MeshStandardMaterial({ color: '#E8C57B', roughness: 0.88 })
    );
    fifty.position.set(-0.08, 0.025, 0.06);
    fifty.rotation.y = 0.18;
    this.doorPacketGroup.add(papers, fifty);
    this.doorPacketGroup.visible = false;
    this.scene.add(this.doorPacketGroup);
  }

  private buildDustMotes(): void {
    const count = 42;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = -4.2 + Math.random() * 6.5;
      pos[i * 3 + 1] = 0.4 + Math.random() * 3.1;
      pos[i * 3 + 2] = -1.6 + Math.random() * 3.2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.dustPoints = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: '#FFE9B8',
        size: 0.048,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    this.scene.add(this.dustPoints);
  }

  private buildEndingFan(): void {
    this.endingFanGroup = new THREE.Group();
    this.endingFanGroup.position.set(0, 1.05, 0);
    const pageMat = new THREE.MeshStandardMaterial({ color: '#FAF0DC', roughness: 0.9 });
    for (let i = 0; i < 7; i++) {
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.88, 0.015), pageMat);
      const t = i - 3;
      sheet.position.set(t * 0.72, Math.abs(t) * -0.05, -Math.abs(t) * 0.12);
      sheet.rotation.z = -t * 0.11;
      sheet.rotation.y = -t * 0.08;
      sheet.castShadow = true;
      this.endingFanGroup.add(sheet);
    }
    this.endingFanGroup.visible = false;
    this.scene.add(this.endingFanGroup);
  }

  private buildCeilingFan(): void {
    const downrodMat = new THREE.MeshStandardMaterial({ color: '#D8CFC0', roughness: 0.45, metalness: 0.35 });
    const bladeMat = new THREE.MeshStandardMaterial({ color: '#E2D8C7', roughness: 0.55, metalness: 0.25 });
    const fanRoot = new THREE.Group();
    fanRoot.position.set(0, 4.35, -0.35);

    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.85, 10), downrodMat);
    rod.position.y = 0.42;
    fanRoot.add(rod);

    this.ceilingFanPivot = new THREE.Group();
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.14, 18), downrodMat);
    this.ceilingFanPivot.add(hub);

    const bladeGeo = new THREE.BoxGeometry(1.45, 0.025, 0.22);
    for (let i = 0; i < 3; i++) {
      const arm = new THREE.Group();
      arm.rotation.y = (i * Math.PI * 2) / 3;
      const blade = new THREE.Mesh(bladeGeo, bladeMat);
      blade.position.set(0.86, 0, 0);
      blade.rotation.x = 0.08;
      arm.add(blade);
      this.ceilingFanPivot.add(arm);
    }

    fanRoot.add(this.ceilingFanPivot);
    this.scene.add(fanRoot);
  }

  private buildWindowRain(): void {
    const count = 90;
    this.rainPositions = new Float32Array(count * 6);
    for (let i = 0; i < count; i++) {
      const x = -4.65 - Math.random() * 0.5;
      const y = 0.8 + Math.random() * 3.8;
      const z = -2.2 + Math.random() * 3.6;
      const idx = i * 6;
      this.rainPositions[idx] = x;
      this.rainPositions[idx + 1] = y;
      this.rainPositions[idx + 2] = z;
      this.rainPositions[idx + 3] = x + 0.04;
      this.rainPositions[idx + 4] = y - 0.34;
      this.rainPositions[idx + 5] = z + 0.14;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: '#C7DCF0',
      transparent: true,
      opacity: 0.62,
    });
    this.rainGroup = new THREE.LineSegments(geo, mat);
    this.rainGroup.visible = false;
    this.scene.add(this.rainGroup);
  }

  private buildDebtTag(): void {
    const tagGeo = new THREE.BoxGeometry(0.46, 0.28, 0.018);
    const tagMat = new THREE.MeshStandardMaterial({
      color: '#B8323A',
      roughness: 0.82,
      emissive: '#3D090E',
      emissiveIntensity: 0.35,
    });
    this.debtTagMesh = new THREE.Mesh(tagGeo, tagMat);
    this.debtTagMesh.position.set(1.22, 1.56, -1.97);
    this.debtTagMesh.rotation.z = -0.14;
    this.debtTagMesh.visible = false;
    this.scene.add(this.debtTagMesh);
  }

  private applyStateTextures(): void {
    const s = this.state;

    // Notebook page & shrinking stack
    if (s.day !== this.lastPageDay) {
      this.lastPageDay = s.day;
      drawNotebookPageCanvas(this.pageCanvas, s.day);
      this.pageTex.needsUpdate = true;
      const ratio = 1 - ((s.day - 1) / 7) * 0.52;
      this.notebookPageStack.scale.y = ratio;
      this.notebookPageStack.position.y = 0.05 + 0.065 * ratio;
    }

    // Wallet rupee bills
    this.refreshWalletNotes();

    // Phone screen
    const phoneKey = `${s.day}|${s.phoneStatus}|${s.raviTrust}|${s.meeraTrust}|${s.money}`;
    if (phoneKey !== this.lastPhoneState) {
      this.lastPhoneState = phoneKey;
      drawPhoneScreenCanvas(this.phoneCanvas, {
        day: s.day,
        phoneStatus: s.phoneStatus,
        raviTrust: s.raviTrust,
        meeraTrust: s.meeraTrust,
        budget: s.money,
      });
      this.phoneTex.needsUpdate = true;
    }

    // Hall ticket
    const hallKey = `${s.readiness}|${s.examFeePaid}|${s.examFeeAmount}`;
    if (hallKey !== this.lastHallKey) {
      this.lastHallKey = hallKey;
      drawHallTicketCanvas(this.hallCanvas, {
        readiness: s.readiness,
        feePaid: s.examFeePaid,
        feeAmount: s.examFeeAmount,
      });
      this.hallTex.needsUpdate = true;
    }

    // Corkboard calendar slip
    const calKey = `${s.day}|${s.deferredCount}|${s.raviTrust}|${s.meeraTrust}`;
    if (calKey !== this.lastCalKey) {
      this.lastCalKey = calKey;
      drawCalendarSlipCanvas(this.calendarCanvas, {
        day: s.day,
        deferredCount: s.deferredCount,
        raviTrust: s.raviTrust,
        meeraTrust: s.meeraTrust,
      });
      this.calendarTex.needsUpdate = true;
    }

    // Red consequence threads
    this.rebuildThreads();

    // Ravi Friday packet or mysterious door note visibility
    this.doorPacketGroup.visible =
      Boolean(s.hasDoorNote) || s.hasRaviDoorPacket || (s.day >= 5 && s.raviTrust >= 2);
    this.rainGroup.visible = Boolean(s.isRaining);
    this.debtTagMesh.visible = (s.debt ?? 0) > 0;
    this.endingFanGroup.visible = s.mode === 'ending';

    // Pulse triggers
    if (s.threadPulseNonce && s.threadPulseNonce !== this.lastThreadNonce) {
      this.lastThreadNonce = s.threadPulseNonce;
      this.threadTwang = 1;
    }
    if (s.stampPulseNonce && s.stampPulseNonce !== this.lastStampNonce) {
      this.lastStampNonce = s.stampPulseNonce;
      this.stampAnim = 1;
    }
  }

  public updateState(next: RoomSceneState): void {
    this.state = next;
    this.applyStateTextures();
  }

  private onPointerMove = (e: PointerEvent): void => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.parallaxTarget.x = nx * 0.22;
    this.parallaxTarget.y = ny * 0.14;
    this.pointerNdc.set(nx, ny);

    const now = performance.now();
    if (now - this._lastRaycastMs.v > 75 && this.onPropClick) {
      this._lastRaycastMs.v = now;
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);
      const hits = this.raycaster.intersectObjects(this.clickables, true);
      this.renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'default';
    }
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (!this.onPropClick) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.clickables, true);
    if (hits.length > 0) {
      const action = hits[0].object.userData.propAction as RoomPropAction | undefined;
      if (action) {
        if (action === 'phone') this.phoneBuzzTimer = 0.45;
        this.onPropClick(action);
      }
    }
  };

  private onResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(320, this.container.clientWidth);
    const height = Math.max(240, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private bindEvents(): void {
    this.renderer.domElement.addEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('resize', this.onResize);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    const s = this.state;

    // 1. Smooth damped camera transition + subtle seated parallax
    this.parallaxCurrent.x = THREE.MathUtils.damp(this.parallaxCurrent.x, this.parallaxTarget.x, 4.2, dt);
    this.parallaxCurrent.y = THREE.MathUtils.damp(this.parallaxCurrent.y, this.parallaxTarget.y, 4.2, dt);

    const preset = CAMERA_PRESETS[s.cameraPreset] ?? CAMERA_PRESETS.desk;
    this._tmpPos.copy(preset.pos);
    this._tmpPos.x += this.parallaxCurrent.x;
    this._tmpPos.y += this.parallaxCurrent.y * 0.6;
    this._tmpLook.copy(preset.look);

    this.camPos.x = THREE.MathUtils.damp(this.camPos.x, this._tmpPos.x, 4.0, dt);
    this.camPos.y = THREE.MathUtils.damp(this.camPos.y, this._tmpPos.y, 4.0, dt);
    this.camPos.z = THREE.MathUtils.damp(this.camPos.z, this._tmpPos.z, 4.0, dt);

    this.camLook.x = THREE.MathUtils.damp(this.camLook.x, this._tmpLook.x, 4.5, dt);
    this.camLook.y = THREE.MathUtils.damp(this.camLook.y, this._tmpLook.y, 4.5, dt);
    this.camLook.z = THREE.MathUtils.damp(this.camLook.z, this._tmpLook.z, 4.5, dt);

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    // 2. Hinged notebook cover (closed on title, smoothly opens in gameplay)
    const targetCoverRot = s.mode === 'title' ? 0 : Math.PI * 0.94;
    this.notebookCoverPivot.rotation.z = THREE.MathUtils.damp(
      this.notebookCoverPivot.rotation.z,
      targetCoverRot,
      4.5,
      dt
    );

    // 3. Wallet leather flap opens when inspecting cash!
    const targetWalletRot = s.cameraPreset === 'wallet' ? -Math.PI * 0.68 : -0.14;
    this.walletFlapPivot.rotation.x = THREE.MathUtils.damp(
      this.walletFlapPivot.rotation.x,
      targetWalletRot,
      6.0,
      dt
    );

    // 4. Phone vibration jitter
    if (this.phoneBuzzTimer > 0) {
      this.phoneBuzzTimer = Math.max(0, this.phoneBuzzTimer - dt);
      this.phoneGroup.position.x = 2.05 + Math.sin(this.elapsed * 72) * 0.015;
    } else {
      this.phoneGroup.position.x = 2.05;
    }

    // 5. Clock hands tied to day fullness + stress tick urgency
    const progress = THREE.MathUtils.clamp(s.placedCellsCount / 8, 0, 1);
    const urgency = THREE.MathUtils.clamp(s.urgencyLevel ?? 0, 0, 1);
    const hourTarget = -(Math.PI * 2 * (8 + progress * 12)) / 12;
    this.clockHourHand.rotation.z = THREE.MathUtils.damp(this.clockHourHand.rotation.z, hourTarget, 3, dt);
    this.clockMinHand.rotation.z = THREE.MathUtils.damp(
      this.clockMinHand.rotation.z,
      -this.elapsed * (0.14 + urgency * 0.75) - progress * Math.PI * 4,
      2.6,
      dt
    );

    // 5b. Ceiling fan (spins normally, coasts down on power cut)
    const targetFanSpeed = s.powerCut ? 0.08 : 5.4;
    this.fanSpeed = THREE.MathUtils.damp(this.fanSpeed, targetFanSpeed, s.powerCut ? 0.8 : 2.0, dt);
    this.ceilingFanPivot.rotation.y += this.fanSpeed * dt;

    // 5c. Window monsoon rain animation
    if (this.rainGroup.visible) {
      const arr = this.rainPositions;
      for (let i = 0; i < arr.length; i += 6) {
        arr[i + 1] -= dt * 7.8;
        arr[i + 2] += dt * 1.4;
        if (arr[i + 1] < 0.75) {
          arr[i + 1] = 4.6;
          arr[i + 2] = -2.2 + Math.random() * 3.6;
        }
        arr[i + 3] = arr[i] + 0.04;
        arr[i + 4] = arr[i + 1] - 0.34;
        arr[i + 5] = arr[i + 2] + 0.14;
      }
      this.rainGroup.geometry.attributes.position.needsUpdate = true;
    }

    // 6. Living sunlight sweep, exhaustion/hunger mood, rain cool-down & power-cut blackout
    const exhaustedFactor =
      s.energy <= 1 || s.hungry ? 0.42 : s.energy <= 2 ? 0.18 : 0;
    const dayPhase = s.mode === 'ending' ? 0.82 : THREE.MathUtils.clamp(progress * 0.65 + exhaustedFactor * 0.4, 0, 1);
    const sunAngle = THREE.MathUtils.lerp(-5.2, -1.6, dayPhase);
    this.sunLight.position.x = sunAngle;
    this.sunLight.position.y = THREE.MathUtils.lerp(6.4, 3.2, dayPhase);

    this._tmpColor.copy(this._sunWarm);
    if (s.powerCut) {
      this._tmpColor.set('#5A7094');
    } else if (s.isRaining) {
      this._tmpColor.set('#A9BACB').lerp(this._sunGold, 0.25);
    } else if (dayPhase < 0.55) {
      this._tmpColor.lerp(this._sunGold, dayPhase / 0.55);
    } else {
      this._tmpColor.copy(this._sunGold).lerp(this._sunDusk, (dayPhase - 0.55) / 0.45);
    }
    this.sunLight.color.copy(this._tmpColor);

    const baseSun = s.powerCut
      ? 0.45
      : s.sunlightEnabled
      ? THREE.MathUtils.lerp(2.25, 1.3, dayPhase) * (s.isRaining ? 0.78 : 1) * (1 - exhaustedFactor * 0.35)
      : 1.55;
    this.sunLight.intensity = baseSun;

    this.hemiLight.intensity = s.powerCut ? 0.28 : s.isRaining ? 0.68 : 0.92 - exhaustedFactor * 0.22;

    const fanFlicker = s.powerCut ? 0 : Math.sin(this.ceilingFanPivot.rotation.y * 3) * 0.04;
    this.lampLight.intensity = s.powerCut
      ? 0.22
      : THREE.MathUtils.lerp(0.65, 2.35, dayPhase) + fanFlicker;
    this.lampBulbMat.emissiveIntensity = s.powerCut ? 0.12 : THREE.MathUtils.lerp(0.9, 2.2, dayPhase);

    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(this._fogDay).lerp(this._fogDusk, s.powerCut ? 0.95 : dayPhase);
      if (s.isRaining) this.scene.fog.color.lerp(this._fogRain, 0.42);
      this.scene.fog.density = s.powerCut ? 0.072 : s.isRaining ? 0.058 : 0.048 + exhaustedFactor * 0.015;
    }

    // 7. Red-thread twang oscillation (tighter jitter when debt active)
    if (this.threadTwang > 0) {
      this.threadTwang = Math.max(0, this.threadTwang - dt * 1.6);
      const vib = Math.sin(this.elapsed * 42) * this.threadTwang * 0.04;
      this.threadGroup.position.y = vib;
    } else {
      this.threadGroup.position.y = (s.debt ?? 0) > 0 ? Math.sin(this.elapsed * 9) * 0.004 : 0;
    }

    // 8. Rubber fee stamp slam
    if (this.stampAnim > 0) {
      this.stampAnim = Math.max(0, this.stampAnim - dt * 2.5);
      const lift = Math.sin(this.stampAnim * Math.PI) * 0.48;
      this.stampGroup.position.y = lift;
      this.stampGroup.position.z = -0.45 - Math.sin(this.stampAnim * Math.PI) * 0.52;
    } else {
      this.stampGroup.position.y = 0;
      this.stampGroup.position.z = -0.45;
    }

    // 9. Gentle rising chai steam & sunlit dust specks
    if (s.sunlightEnabled && !s.powerCut) {
      this.dustPoints.position.y = Math.sin(this.elapsed * 0.35) * 0.08;
      this.dustPoints.position.x = Math.cos(this.elapsed * 0.25) * 0.06;
    }
    const steamVis = s.energy >= 2 ? 0.28 : 0.06;
    (this.steamPoints.material as THREE.PointsMaterial).opacity = steamVis;
    this.steamPoints.position.y = Math.sin(this.elapsed * 1.2) * 0.05;

    if (this.endingFanGroup.visible) {
      this.endingFanGroup.position.y = 1.05 + Math.sin(this.elapsed * 1.1) * 0.04;
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    this.renderer.domElement.removeEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('resize', this.onResize);

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        mats.forEach((mat) => {
          if (!mat) return;
          mat.dispose();
        });
      }
    });

    Object.values(this.noteTextures).forEach((t) => t.dispose());
    this.pageTex.dispose();
    this.phoneTex.dispose();
    this.hallTex.dispose();
    this.calendarTex.dispose();
    this.contactTex.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

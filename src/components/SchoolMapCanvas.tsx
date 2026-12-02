import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CAMPUS_LOCATIONS,
  CampusLocation,
  OVERVIEW_CAMERA,
} from '../data/campusLocations';
import { buildCampusScene } from '../scene/buildCampusScene';
import { createCampusMaterials } from '../scene/materialsAndTextures';

interface CameraFlightTarget {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

interface SchoolMapCanvasProps {
  selectedId: string | null;
  timeOfDay: number;
  showLabels: boolean;
  cameraRequestTick: number;
  flightGoal: { position: [number, number, number]; target: [number, number, number] };
  onSelectLocation: (loc: CampusLocation | null) => void;
}

// Pre-allocated math helpers (zero GC in render loop)
const _projVec = new THREE.Vector3();
const _skyDay = new THREE.Color(0x7dd3fc);
const _skySunset = new THREE.Color(0xfb923c);
const _skyNight = new THREE.Color(0x0b132b);
const _skyCurrent = new THREE.Color();

const _sunDay = new THREE.Color(0xfff7e6);
const _sunSunset = new THREE.Color(0xff9e5e);
const _moonNight = new THREE.Color(0x93c5fd);

const _hemiSkyDay = new THREE.Color(0xbae6fd);
const _hemiSkyNight = new THREE.Color(0x1e293b);
const _hemiGroundDay = new THREE.Color(0x4d7c0f);
const _hemiGroundNight = new THREE.Color(0x090d16);

export const SchoolMapCanvas: React.FC<SchoolMapCanvasProps> = ({
  selectedId,
  timeOfDay,
  showLabels,
  cameraRequestTick,
  flightGoal,
  onSelectLocation,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [contextLost, setContextLost] = useState(false);

  const timeRef = useRef(timeOfDay);
  timeRef.current = timeOfDay;

  const showLabelsRef = useRef(showLabels);
  showLabelsRef.current = showLabels;

  const onSelectRef = useRef(onSelectLocation);
  onSelectRef.current = onSelectLocation;

  const flightRef = useRef<CameraFlightTarget | null>(null);

  useEffect(() => {
    if (cameraRequestTick === 0) return;
    flightRef.current = {
      position: new THREE.Vector3(...flightGoal.position),
      target: new THREE.Vector3(...flightGoal.target),
    };
  }, [cameraRequestTick, flightGoal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x7dd3fc);
    scene.fog = new THREE.FogExp2(0x7dd3fc, 0.0048);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.5, 360);
    camera.position.set(...OVERVIEW_CAMERA.position);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener(
      'webglcontextrestored',
      handleContextRestored,
    );

    // Studio Environment Map for crisp PBR reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    scene.environment = envTex;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 3-Point Warm/Cool Outdoor Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x4d7c0f, 0.72);
    hemiLight.position.set(0, 60, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7e6, 1.85);
    keyLight.position.set(36, 56, 42);
    keyLight.target.position.set(0, 0, -8);
    scene.add(keyLight.target);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 10;
    keyLight.shadow.camera.far = 165;
    keyLight.shadow.camera.left = -58;
    keyLight.shadow.camera.right = 58;
    keyLight.shadow.camera.top = 58;
    keyLight.shadow.camera.bottom = -58;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.45);
    rimLight.position.set(-40, 28, -45);
    scene.add(rimLight);

    // Build Materials & Campus Scene
    const mats = createCampusMaterials(renderer.capabilities.getMaxAnisotropy());
    const campus = buildCampusScene(mats, isSoftwareGl);
    scene.add(campus.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // OrbitControls (360 rotate, smooth zoom & pan)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...OVERVIEW_CAMERA.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.enablePan = true;
    controls.minDistance = 11;
    controls.maxDistance = 120;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.minPolarAngle = 0.12;
    controls.panSpeed = 0.9;
    controls.rotateSpeed = 0.85;
    controls.zoomSpeed = 1.0;

    // Cancel automatic camera flight immediately if user interacts
    const cancelFlight = () => {
      flightRef.current = null;
    };
    controls.addEventListener('start', cancelFlight);

    // Raycasting for clicking 3D buildings directly
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      // Ignore drags
      if (dx * dx + dy * dy > 36) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(campus.clickableObjects, true);
      if (hits.length > 0) {
        const locId = hits[0].object.userData.locationId as string | undefined;
        if (locId) {
          const found = CAMPUS_LOCATIONS.find((l) => l.id === locId);
          if (found) {
            onSelectRef.current(found);
          }
        }
      }
    };

    let lastHoverCheck = 0;
    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 55) return;
      lastHoverCheck = now;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(campus.clickableObjects, true);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Smooth day/night state
    let smoothedHour = timeRef.current;

    const applyDayNightAtmosphere = (hour: number) => {
      // Sun altitude: 06:00 sunrise, 12:00 zenith, 18:00 sunset
      const sunAngle = ((hour - 6) / 24) * Math.PI * 2;
      const elevation = Math.sin(sunAngle); // +1 noon, 0 horizon, -1 midnight
      const daylight = THREE.MathUtils.smoothstep(elevation, -0.18, 0.28);
      const sunsetGlow =
        Math.exp(-Math.pow((hour - 18.0) / 1.4, 2)) +
        Math.exp(-Math.pow((hour - 6.0) / 1.3, 2));
      const sunsetFactor = THREE.MathUtils.clamp(sunsetGlow, 0, 1);
      const nightFactor = 1 - daylight;

      // Sky & Fog Color
      _skyCurrent.copy(_skyNight).lerp(_skyDay, daylight);
      _skyCurrent.lerp(_skySunset, sunsetFactor * 0.65);
      (scene.background as THREE.Color).copy(_skyCurrent);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(_skyCurrent);
        scene.fog.density = THREE.MathUtils.lerp(0.0058, 0.0044, daylight);
      }

      // Sun / Moon Key Light position & color
      if (elevation >= -0.05) {
        const sunX = Math.cos(sunAngle) * 62;
        const sunY = Math.max(10, Math.sin(sunAngle) * 68);
        keyLight.position.set(sunX, sunY, 36);
        keyLight.color.copy(_sunDay).lerp(_sunSunset, sunsetFactor * 0.8);
        keyLight.intensity = 0.45 + daylight * 1.55;
      } else {
        // Moon light at night
        keyLight.position.set(-34, 48, -24);
        keyLight.color.copy(_moonNight);
        keyLight.intensity = 0.52;
      }

      // Hemisphere & Rim balance
      hemiLight.color.copy(_hemiSkyNight).lerp(_hemiSkyDay, daylight);
      hemiLight.groundColor.copy(_hemiGroundNight).lerp(_hemiGroundDay, daylight);
      hemiLight.intensity = 0.28 + daylight * 0.52;
      rimLight.intensity = 0.2 + daylight * 0.3;
      scene.environmentIntensity = 0.25 + daylight * 0.75;

      // Stars visibility
      const starMat = campus.starsPoints.material as THREE.PointsMaterial;
      starMat.opacity = THREE.MathUtils.clamp((nightFactor - 0.35) * 1.45, 0, 0.92);

      // Night Lights ON! (Buildings, Streetlamps, Stadium Floodlights, Vehicles)
      mats.windowDayNightMat.emissiveIntensity = 0.04 + nightFactor * 1.85;
      mats.warmInteriorMat.emissiveIntensity = 0.05 + nightFactor * 1.65;
      mats.lanternBulbMat.emissiveIntensity = 0.08 + nightFactor * 2.4;
      mats.headlightMat.emissiveIntensity = 0.1 + nightFactor * 2.6;
      mats.taillightMat.emissiveIntensity = 0.25 + nightFactor * 1.6;
      mats.signBoardMat.emissiveIntensity = 0.04 + nightFactor * 0.72;
      mats.gateArchSignMat.emissiveIntensity = 0.04 + nightFactor * 0.65;
      mats.building5SignMat.emissiveIntensity = 0.04 + nightFactor * 0.65;

      for (let i = 0; i < campus.nightPointLights.length; i++) {
        const pl = campus.nightPointLights[i];
        // Stadium floodlights slightly brighter
        const maxIntensity = i === 6 ? 26 : 16;
        pl.intensity = nightFactor * maxIntensity;
      }
    };

    // Project 3D label anchors onto screen coordinates directly via DOM transforms
    const updateFloatingLabels = () => {
      const visible = showLabelsRef.current;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;

      for (let i = 0; i < CAMPUS_LOCATIONS.length; i++) {
        const loc = CAMPUS_LOCATIONS[i];
        const el = labelRefs.current.get(loc.id);
        if (!el) continue;

        if (!visible) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        _projVec.set(loc.position[0], loc.labelHeight, loc.position[2]);
        _projVec.project(camera);

        // Behind camera check
        if (_projVec.z > 1 || _projVec.z < -1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        const sx = (_projVec.x * 0.5 + 0.5) * w;
        const sy = (-_projVec.y * 0.5 + 0.5) * h;

        // Margin clip check
        if (sx < -60 || sx > w + 60 || sy < -30 || sy > h + 30) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      }
    };

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;

      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.elapsedTime;

      // Smooth time-of-day transition
      smoothedHour = THREE.MathUtils.damp(smoothedHour, timeRef.current, 6.0, delta);
      applyDayNightAtmosphere(smoothedHour);

      // Smooth camera flight when a building or overview is selected
      if (flightRef.current) {
        const goal = flightRef.current;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, goal.position.x, 5.2, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, goal.position.y, 5.2, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, goal.position.z, 5.2, delta);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, goal.target.x, 5.8, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, goal.target.y, 5.8, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, goal.target.z, 5.8, delta);

        const distPos = camera.position.distanceTo(goal.position);
        const distTarget = controls.target.distanceTo(goal.target);
        if (distPos < 0.08 && distTarget < 0.08) {
          flightRef.current = null;
        }
      }

      controls.update();
      campus.updateAnimations(elapsed, delta);
      renderer.render(scene, camera);
      updateFloatingLabels();

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    // Initial atmosphere + first frame
    applyDayNightAtmosphere(smoothedHour);
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', cancelFlight);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        handleContextRestored,
      );
      controls.dispose();
      campus.dispose();
      for (const item of mats.disposables) {
        item.dispose();
      }
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const isNightUi = timeOfDay < 6.2 || timeOfDay >= 18.2;

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Isolated WebGL Canvas Container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Floating Interactive Thai Building Labels */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
        {CAMPUS_LOCATIONS.map((loc) => {
          const isSelected = selectedId === loc.id;
          return (
            <button
              key={loc.id}
              type="button"
              ref={(node) => {
                if (node) labelRefs.current.set(loc.id, node);
                else labelRefs.current.delete(loc.id);
              }}
              onClick={() => onSelectLocation(loc)}
              style={{ opacity: 0 }}
              className={`group absolute left-0 top-0 pointer-events-auto cursor-pointer select-none transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                isSelected ? 'z-30' : 'z-10 hover:z-20'
              }`}
              title={`คลิกเพื่อซูมดู ${loc.name}`}
            >
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap shadow-md border transition-transform duration-150 group-hover:scale-105 ${
                  isSelected
                    ? 'bg-amber-500 text-slate-950 border-amber-300 shadow-amber-500/30 scale-105'
                    : isNightUi
                      ? 'bg-slate-900/92 text-slate-100 border-slate-700 hover:border-amber-400'
                      : 'bg-white/95 text-slate-800 border-slate-200 hover:border-sky-500'
                }`}
              >
                {loc.mapNumber && (
                  <span
                    className={`inline-flex items-center justify-center w-4 h-4 rounded text-[10px] font-bold tabular-nums ${
                      isSelected
                        ? 'bg-slate-900 text-amber-300'
                        : 'bg-sky-600 text-white'
                    }`}
                  >
                    {loc.mapNumber}
                  </span>
                )}
                <span>{loc.shortName}</span>
              </span>
              {/* Subtle pointer stem */}
              <span
                className={`block mx-auto w-0.5 h-2.5 ${
                  isSelected
                    ? 'bg-amber-400'
                    : isNightUi
                      ? 'bg-slate-500/80'
                      : 'bg-slate-700/60'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/90 text-white p-6">
          <div className="max-w-md rounded-xl bg-slate-800 border border-slate-700 p-6 text-center">
            <h2 className="font-display text-lg font-semibold mb-2">
              กำลังกู้คืนการแสดงผล 3 มิติ
            </h2>
            <p className="text-sm text-slate-300">
              กรุณารอสักครู่ ระบบกำลังรีเฟรชตัวเรนเดอร์แผนที่วิทยาลัยเทคโนโลยีดรุณาโปลีเทคนิค
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

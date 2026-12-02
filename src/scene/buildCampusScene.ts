import * as THREE from 'three';
import { CampusMaterialLibrary } from './materialsAndTextures';

export interface AnimatedVehicle {
  group: THREE.Group;
  laneZ: number;
  dir: 1 | -1;
  speed: number;
  limitX: number;
}

export interface BuiltCampusScene {
  root: THREE.Group;
  clickableObjects: THREE.Object3D[];
  nightPointLights: THREE.PointLight[];
  starsPoints: THREE.Points;
  updateAnimations: (elapsed: number, delta: number) => void;
  dispose: () => void;
}

export function buildCampusScene(
  mats: CampusMaterialLibrary,
  isSoftwareGl: boolean,
): BuiltCampusScene {
  const root = new THREE.Group();
  const clickableObjects: THREE.Object3D[] = [];
  const nightPointLights: THREE.PointLight[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const trackGeo = <T extends THREE.BufferGeometry>(geo: T): T => {
    disposables.push(geo);
    return geo;
  };
  const trackMat = <T extends THREE.Material>(mat: T): T => {
    disposables.push(mat);
    return mat;
  };

  const registerBuilding = (group: THREE.Group, locationId: string) => {
    group.userData.locationId = locationId;
    group.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.userData.locationId = locationId;
      }
    });
    clickableObjects.push(group);
    root.add(group);
  };

  const makeBox = (
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    castShadow = true,
    receiveShadow = true,
  ) => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.castShadow = castShadow && !isSoftwareGl;
    mesh.receiveShadow = receiveShadow;
    return mesh;
  };

  // =========================================================================
  // 1. ROLLING MEADOW GROUND & PERIMETER HILLS (No floating box!)
  // =========================================================================
  const meadowGeo = trackGeo(new THREE.PlaneGeometry(380, 380, 28, 28));
  meadowGeo.rotateX(-Math.PI / 2);
  const posAttr = meadowGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const insideCampus = vx > -48 && vx < 36 && vz > -64 && vz < 38;
    if (!insideCampus) {
      const distOut = Math.max(
        0,
        vx < -48 ? -48 - vx : 0,
        vx > 36 ? vx - 36 : 0,
        vz < -64 ? -64 - vz : 0,
        vz > 38 ? vz - 38 : 0,
      );
      const wave =
        Math.sin(vx * 0.05) * Math.cos(vz * 0.05) * Math.min(4.5, distOut * 0.06);
      posAttr.setY(i, Math.max(-0.2, wave));
    }
  }
  meadowGeo.computeVertexNormals();
  const meadowMesh = new THREE.Mesh(meadowGeo, mats.meadowMat);
  meadowMesh.position.y = -0.05;
  meadowMesh.receiveShadow = true;
  root.add(meadowMesh);

  // Snug flat campus lawn pads matching the compacted fenced campus footprint
  for (const [px, pz, pw, pd] of [
    [-7.3, 12.3, 66.0, 20.2], // Front campus zone (Left Parking -> Automotive)
    [-23.9, -0.4, 9.4, 5.6], // Lawn pad under Teacher House Carport across Front Cross Road
    [3.3, -6.5, 45.0, 18.2], // Mid campus (Sitting Garden / Discipline -> 5-Story / Moto)
    [6.7, -27.1, 38.2, 23.4], // Rear academic zone (Canteen / Electrical / Construction -> Restrooms)
    [9.2, -49.0, 33.2, 20.6], // Football Field zone
  ] as Array<[number, number, number, number]>) {
    const pad = makeBox(pw, 0.08, pd, mats.campusBaseMat, false, true);
    pad.position.set(px, -0.02, pz);
    root.add(pad);
  }

  // Distant low-poly perimeter hills along east/north-east horizon
  const hillMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6ab85e,
      roughness: 0.94,
      flatShading: true,
    }),
  );
  const hillConfigs: Array<[number, number, number, number, number]> = [
    [-95, -85, 22, 11, 6],
    [-40, -105, 28, 14, 7],
    [35, -102, 26, 12, 6],
    [92, -78, 24, 13, 6],
    [102, -10, 20, 9, 5],
    [-100, -15, 21, 10, 5],
  ];
  for (const [hx, hz, hr, hh, segs] of hillConfigs) {
    const hill = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(hr, hh, segs)),
      hillMat,
    );
    hill.position.set(hx, hh * 0.42, hz);
    hill.rotation.y = hx * 0.1;
    hill.receiveShadow = true;
    root.add(hill);
  }

  // =========================================================================
  // 2. PHETKASEM HIGHWAY (ถนนใหญ่ - ด้านหน้า ทิศตะวันตก)
  // =========================================================================
  const roadGroup = new THREE.Group();
  const highwayAsphalt = makeBox(340, 0.1, 8.6, mats.asphaltMat, false, true);
  highwayAsphalt.position.set(0, 0.03, 29);
  roadGroup.add(highwayAsphalt);

  // Sidewalk / Shoulder strips (split cleanly at Main Gate entrance x: 0.2..2.8 so black driveway connects flush)
  const northSidewalkW = makeBox(170.2, 0.14, 1.3, mats.sidewalkMat, false, true);
  northSidewalkW.position.set(-84.9, 0.05, 24.1);
  roadGroup.add(northSidewalkW);

  const northSidewalkE = makeBox(167.2, 0.14, 1.3, mats.sidewalkMat, false, true);
  northSidewalkE.position.set(86.4, 0.05, 24.1);
  roadGroup.add(northSidewalkE);

  const southSidewalk = makeBox(340, 0.14, 1.3, mats.sidewalkMat, false, true);
  southSidewalk.position.set(0, 0.05, 33.9);
  roadGroup.add(southSidewalk);

  // Yellow double center line
  const yellowLineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.7 }),
  );
  for (const dz of [-0.14, 0.14]) {
    const centerStripe = makeBox(320, 0.02, 0.12, yellowLineMat, false, false);
    centerStripe.position.set(0, 0.09, 29 + dz);
    roadGroup.add(centerStripe);
  }

  // White dashed lane dividers (InstancedMesh)
  const dashGeo = trackGeo(new THREE.BoxGeometry(2.6, 0.02, 0.14));
  const whitePaintMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 }),
  );
  const dashCount = 72;
  const dashInst = new THREE.InstancedMesh(dashGeo, whitePaintMat, dashCount);
  const dummy = new THREE.Object3D();
  let dashIdx = 0;
  for (let i = 0; i < 36; i++) {
    const xPos = -140 + i * 8;
    dummy.position.set(xPos, 0.09, 27.0);
    dummy.updateMatrix();
    dashInst.setMatrixAt(dashIdx++, dummy.matrix);

    dummy.position.set(xPos, 0.09, 31.0);
    dummy.updateMatrix();
    dashInst.setMatrixAt(dashIdx++, dummy.matrix);
  }
  dashInst.instanceMatrix.needsUpdate = true;
  dashInst.computeBoundingSphere();
  roadGroup.add(dashInst);
  registerBuilding(roadGroup, 'phetkasem-road');

  // =========================================================================
  // 2B. INTERNAL CAMPUS ROADS & COMPLETE PEDESTRIAN WALKWAY NETWORK (COMPACT & BALANCED)
  // =========================================================================
  const internalRoadPieces: Array<[number, number, number, number]> = [
    [1.5, 13.65, 2.6, 19.7], // Main entrance avenue (z: 3.8 to 23.5)
    [-6.3, 3.8, 59.0, 2.2], // Front cross road spanning Left (-35.8) -> Center -> Right (+23.2)
    [-33.8, 5.6, 4.0, 2.2], // Driveway apron directly into Student Parking (-33.8, 12.2)
    [-17.65, 9.8, 1.5, 12.0], // Left access road down to Teacher Houses (-22.8, 12.2)
    [4.2, -11.2, 2.2, 31.2], // Central spine road from Cross Road (+3.8) to Rear Cross Road (-27.8)
    [-3.8, -17.6, 16.0, 2.0], // Mid cross road behind Dome, in front of Canteen
    [6.8, -27.8, 33.6, 1.8], // Rear cross road behind Canteen & 5-Story, in front of Electrical & Construction
    [23.2, -7.0, 1.8, 42.0], // Right side lane connecting Automotive (+12.6), Front Road, Moto, Restrooms & Rear Road
    [13.2, 12.6, 20.6, 1.8], // Service lane through Automotive halls connecting Main Avenue <-> Right Side Lane
  ];
  for (const [rx, rz, rw, rd] of internalRoadPieces) {
    const roadMesh = makeBox(rw, 0.06, rd, mats.asphaltMat, false, true);
    roadMesh.position.set(rx, 0.03, rz);
    root.add(roadMesh);
  }

  // Zebra Crosswalks at key campus road intersections
  const crosswalkCenters: Array<[number, number, boolean]> = [
    [1.5, 24.1, false], // Main gate entrance crossing Phetkasem sidewalk line
    [1.5, 6.4, false], // Entrance avenue before Front Cross Road
    [-19.8, 3.8, true], // Cross road between Teacher Houses & Teacher House Carport
    [-3.2, 3.8, true], // Cross road near Flagpole / Basketball
    [7.2, 3.8, true], // Cross road near 5-Story / Automotive
    [4.2, -15.6, false], // Central spine before Mid Cross Road
    [4.2, -25.8, false], // Central spine before Rear Cross Road
    [2.05, -27.8, true], // Rear cross road linking to Electrical-Construction Football footpath
  ];

  // Subtle dashed center lines on main internal drives (cleanly skipping intersections & crosswalks)
  const rawInternalDashes: Array<[number, number, boolean]> = [];
  for (let z = 8.5; z <= 21.5; z += 3.0) rawInternalDashes.push([1.5, z, false]);
  for (let x = -31.5; x <= 21.5; x += 3.5) {
    if (Math.abs(x - 1.5) > 2.2 && Math.abs(x - 4.2) > 2.0) {
      rawInternalDashes.push([x, 3.8, true]);
    }
  }
  for (let z = -24.5; z <= 1.5; z += 3.2) {
    if (Math.abs(z + 17.6) > 1.8) rawInternalDashes.push([4.2, z, false]);
  }
  const internalDashes = rawInternalDashes.filter(
    ([dx, dz]) =>
      !crosswalkCenters.some(([cx, cz]) => Math.hypot(dx - cx, dz - cz) < 1.9),
  );
  const innerDashGeo = trackGeo(new THREE.BoxGeometry(1.3, 0.016, 0.1));
  const innerDashInst = new THREE.InstancedMesh(
    innerDashGeo,
    whitePaintMat,
    internalDashes.length,
  );
  internalDashes.forEach(([dx, dz, horiz], idx) => {
    dummy.position.set(dx, 0.072, dz);
    dummy.rotation.set(0, horiz ? 0 : Math.PI / 2, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    innerDashInst.setMatrixAt(idx, dummy.matrix);
  });
  innerDashInst.instanceMatrix.needsUpdate = true;
  innerDashInst.computeBoundingSphere();
  root.add(innerDashInst);

  // Seamless black asphalt gate threshold sitting cleanly in the northSidewalk gap (x: 0.2..2.8)
  const gateThreshold = makeBox(2.6, 0.075, 1.3, mats.asphaltMat, false, true);
  gateThreshold.position.set(1.5, 0.0375, 24.1);
  root.add(gateThreshold);

  // Trim, neatly proportioned connected footpaths flush to road edges (zero road overlap!)
  const walkwayPieces: Array<[number, number, number, number]> = [
    // Dedicated pedestrian walkway entering through the left bay of Main Gate (clear of road x >= 0.2 & pillar x <= -1.25)
    [-0.55, 22.25, 1.0, 3.7], // Runs from Phetkasem sidewalk (24.1) cleanly into campus (20.4)
    [-4.3, 20.6, 7.5, 1.1], // Connects gate pedestrian path <-> behind School Sign (-7.5)
    [-7.5, 21.3, 1.2, 1.4], // Connects pedestrian path cleanly to School Sign plinth

    // Flagpole Plaza & Sports Dome front connectors
    [-3.2, -0.35, 4.0, 6.1], // Central walkway from Front Cross Road (2.7) <-> Flagpole <-> Sports Dome (-3.4)
    [-3.5, 0.2, 13.2, 1.2], // Cross path linking Dome shaded walkway (-10.1) <-> Flagpole <-> Central Spine Road (3.1)

    // Basketball Court & Teacher Carport walkways
    [-6.6, 5.5, 1.8, 1.2], // Path from Front Cross Road (4.9) to Basketball Court (6.1)
    [-12.3, 12.6, 1.0, 13.0], // Slim path between Basketball Court & Teacher Carport
    [-14.8, 5.5, 2.2, 1.2], // Path from Front Cross Road (4.9) to Teacher Carport #3 (6.1)

    // Left Zone walkways (Student Parking <-> Teacher Houses <-> Discipline Office <-> Sitting Garden)
    [-22.8, 5.7, 2.4, 1.6], // Path from Front Cross Road (4.9) <-> Teacher Houses north side (6.5)
    [-22.8, 2.2, 2.4, 1.0], // Sleek driveway/path from Front Cross Road (2.7) <-> Teacher House Carport (1.7)
    [-17.6, -0.2, 2.4, 1.2], // Path connecting Teacher House Carport <-> Discipline Office
    [-27.95, 11.8, 1.2, 12.6], // Slim path between Teacher Houses (-22.8) and Student Parking (-33.8)
    [-27.95, 5.25, 2.2, 0.7], // Link from Student/Teacher path to Front Cross Road (4.9)
    [-14.0, 2.05, 2.4, 1.3], // Discipline Office front entry path (1.4) to Cross Road (2.7)
    [-14.1, -4.9, 1.4, 1.4], // Path connecting Discipline Office <-> Sitting Garden
    [-11.0, -1.5, 2.0, 1.2], // Path linking Discipline Office East side <-> Dome shaded path
    [-11.2, -11.1, 2.0, 1.2], // Side gate path connecting Sitting Garden <-> Sports Dome shaded path
    [-10.1, -6.95, 1.2, 19.3], // Shaded walkway from Front Cross Road (2.7) beside Dome -> Mid Cross Road (-16.6)
    [-10.1, -22.75, 1.2, 8.3], // Shaded walkway from Mid Cross Road (-18.6) beside Canteen -> Rear Cross Road (-26.9)
    [-9.2, -9.8, 1.6, 2.0], // Link from Sports Dome West side <-> shaded walkway
    [-9.4, -22.8, 1.6, 2.0], // Canteen West side entry path to shaded walkway

    // Center Zone walkways (Sports Dome, Canteen, Electrical, Construction, Football Field)
    [-3.2, -16.35, 2.2, 0.5], // Rear exit path from Sports Dome (-16.1) to Mid Cross Road (-16.6)
    [-4.8, -18.9, 2.6, 0.6], // Canteen front entrance path (-19.2) from Mid Cross Road (-18.6)
    [1.25, -22.8, 3.7, 1.3], // Link from Canteen East side (-0.6) <-> Central Spine Road (3.1)
    [-4.8, -26.65, 2.6, 0.5], // Canteen rear apron (-26.4) to Rear Cross Road (-26.9)
    [-4.8, -28.95, 2.6, 0.5], // Electrical front apron (-29.2) to Rear Cross Road (-28.7)
    [8.8, -29.05, 2.6, 0.7], // Construction Dept front entry path (-29.4) to Rear Cross Road (-28.7)
    [2.05, -33.95, 1.3, 10.5], // Sleek footpath from Rear Cross Road (-28.7) between Electrical & Construction -> Football Field (-39.2)
    [0.8, -33.2, 2.2, 1.4], // Side link from Electrical Dept <-> Central Football Field footpath
    [3.4, -33.2, 2.2, 1.4], // Side link from Construction Dept <-> Central Football Field footpath
    [8.2, -39.2, 26.8, 1.15], // Trim spectator walkway along front edge of Football Field
    [-5.4, -48.0, 1.15, 17.6], // Football Field West spectator path
    [21.8, -48.0, 1.15, 17.6], // Football Field East spectator path
    [23.2, -34.15, 1.4, 10.9], // Connector path from Rear Cross Road (-28.7) <-> Football Field East path (-39.6)
    [22.5, -39.2, 2.2, 1.2], // Corner turn into Football Field East spectator path

    // Right Zone walkways (Automotive, 5-Story, Moto Parking, Restrooms)
    [11.8, 5.8, 2.4, 1.8], // Automotive Dept front entry path (6.7) to Cross Road (4.9)
    [7.5, -13.2, 1.2, 26.2], // Slim walkway along West facade of 5-Story Building
    [6.1, -13.2, 1.6, 2.0], // Central portico entry bridge from Central Spine Road (5.3) <-> 5-Story West walkway (6.9)
    [16.9, -13.2, 1.2, 26.2], // Slim walkway along East rear side of 5-Story Building
    [12.2, 1.35, 2.2, 2.7], // South end path connecting 5-Story Building (0.0) to Front Cross Road (2.7)
    [12.2, -26.65, 2.2, 0.5], // North end path connecting 5-Story Building (-26.4) to Rear Cross Road (-26.9)
    [17.8, -7.8, 1.8, 2.0], // Path from 5-Story East walkway <-> Teacher Moto Parking
    [21.5, -7.8, 1.6, 2.0], // Driveway apron from Right Side Lane (22.3) <-> Teacher Moto Parking (20.7)
    [19.9, -20.2, 4.8, 1.4], // Slim path linking 5-Story East walkway (17.5) <-> Restrooms <-> Right Side Lane (22.3)
  ];
  for (const [wx, wz, ww, wd] of walkwayPieces) {
    const walkMesh = makeBox(ww, 0.064, wd, mats.asphaltMat, false, true);
    walkMesh.position.set(wx, 0.032, wz);
    root.add(walkMesh);
  }

  for (const [cx, cz, vertical] of crosswalkCenters) {
    for (let s = -0.9; s <= 0.9; s += 0.45) {
      const stripe = makeBox(
        vertical ? 0.24 : 1.25,
        0.02,
        vertical ? 1.25 : 0.24,
        whitePaintMat,
        false,
        false,
      );
      stripe.position.set(
        cx + (vertical ? s : 0),
        cz > 23 ? 0.088 : 0.085,
        cz + (vertical ? 0 : s),
      );
      root.add(stripe);
    }
  }

  // Campus White Perimeter Fence enclosing all 4 sides of the college
  const whiteFenceMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0.02,
    }),
  );
  const whiteFenceTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.65,
      metalness: 0.04,
    }),
  );

  // Segments: [x1, z1, x2, z2, isOpenFront] snugly enclosing the balanced compact campus
  const fenceSegments: Array<[number, number, number, number, boolean]> = [
    [-40.4, 22.4, -10.9, 22.4, true], // Front Left (up to School Sign West edge)
    [-4.1, 22.2, -1.8, 22.2, true], // Front Link (School Sign East edge -> Main Gate West pillar)
    [4.8, 22.2, 25.8, 22.2, true], // Front Right (Main Gate East pillar -> East corner)
    [25.8, 22.2, 25.8, -59.2, false], // East Perimeter (solid white wall)
    [25.8, -59.2, -7.4, -59.2, false], // Back Perimeter behind Football Field (solid white wall)
    [-7.4, -59.2, -7.4, -38.8, false], // Step along West side of Football Field (solid white wall)
    [-7.4, -38.8, -12.4, -38.8, false], // Step behind Electrical Dept (solid white wall)
    [-12.4, -38.8, -12.4, -15.6, false], // Step along West side of Electrical, Canteen & Dome path (solid white wall)
    [-12.4, -15.6, -19.2, -15.6, false], // Step behind Sitting Garden (solid white wall)
    [-19.2, -15.6, -19.2, -3.4, false], // Step along West side of Sitting Garden & Discipline Office (solid white wall)
    [-19.2, -3.4, -28.6, -3.4, false], // Step behind Teacher House Carport (solid white wall)
    [-28.6, -3.4, -28.6, 2.2, false], // Step along West side of Teacher House Carport (solid white wall)
    [-28.6, 2.2, -40.4, 2.2, false], // Step behind Left Cross Road / Student Parking (solid white wall)
    [-40.4, 2.2, -40.4, 22.4, false], // West Perimeter snug along Student Parking (solid white wall)
  ];

  const pillarCoords: Array<[number, number]> = [];
  const picketCoords: Array<[number, number, number]> = [];

  for (const [x1, z1, x2, z2, isOpenFront] of fenceSegments) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const segLen = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const midX = (x1 + x2) * 0.5;
    const midZ = (z1 + z2) * 0.5;
    const isHorizontal = Math.abs(dx) >= Math.abs(dz);
    const wallAngle = isHorizontal ? 0 : Math.PI / 2;

    if (isOpenFront) {
      // Open picket style along front of college
      const curb = makeBox(segLen, 0.56, 0.28, whiteFenceMat);
      curb.position.set(midX, 0.28, midZ);
      curb.rotation.y = wallAngle;
      root.add(curb);

      const midRail = makeBox(segLen, 0.08, 0.14, whiteFenceMat);
      midRail.position.set(midX, 0.88, midZ);
      midRail.rotation.y = wallAngle;
      root.add(midRail);

      const topRail = makeBox(segLen, 0.12, 0.18, whiteFenceMat);
      topRail.position.set(midX, 1.44, midZ);
      topRail.rotation.y = wallAngle;
      root.add(topRail);
    } else {
      // Full-height solid white masonry wall on sides & rear
      const solidWall = makeBox(segLen, 1.48, 0.28, whiteFenceMat);
      solidWall.position.set(midX, 0.74, midZ);
      solidWall.rotation.y = wallAngle;
      root.add(solidWall);

      const wallCoping = makeBox(segLen, 0.1, 0.36, whiteFenceTrimMat);
      wallCoping.position.set(midX, 1.52, midZ);
      wallCoping.rotation.y = wallAngle;
      root.add(wallCoping);
    }

    // Pillars spaced evenly along segment
    const pillarCount = Math.max(2, Math.round(segLen / 4.2) + 1);
    for (let i = 0; i < pillarCount; i++) {
      const t = i / (pillarCount - 1);
      pillarCoords.push([x1 + dx * t, z1 + dz * t]);
    }

    // Vertical white pickets only on the front open fence
    if (isOpenFront) {
      const picketSpacing = 0.65;
      const picketCount = Math.max(1, Math.floor(segLen / picketSpacing));
      for (let i = 1; i < picketCount; i++) {
        const t = i / picketCount;
        const distToNearestPillar = Math.min(
          ...Array.from({ length: pillarCount }, (_, pIdx) =>
            Math.abs(t - pIdx / (pillarCount - 1)) * segLen,
          ),
        );
        if (distToNearestPillar < 0.34) continue;
        picketCoords.push([x1 + dx * t, z1 + dz * t, angle]);
      }
    }
  }

  // Deduplicate shared corner pillars
  const uniquePillars: Array<[number, number]> = [];
  for (const [px, pz] of pillarCoords) {
    const exists = uniquePillars.some(
      ([ux, uz]) => Math.hypot(ux - px, uz - pz) < 0.25,
    );
    if (!exists) uniquePillars.push([px, pz]);
  }

  const pillarGeo = trackGeo(new THREE.BoxGeometry(0.36, 1.66, 0.36));
  const pillarCapGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.14, 0.46));
  const picketGeo = trackGeo(new THREE.BoxGeometry(0.09, 0.9, 0.09));

  const pillarInst = new THREE.InstancedMesh(
    pillarGeo,
    whiteFenceMat,
    uniquePillars.length,
  );
  const pillarCapInst = new THREE.InstancedMesh(
    pillarCapGeo,
    whiteFenceTrimMat,
    uniquePillars.length,
  );
  pillarInst.castShadow = !isSoftwareGl;
  pillarInst.receiveShadow = true;
  pillarCapInst.castShadow = !isSoftwareGl;

  uniquePillars.forEach(([px, pz], idx) => {
    dummy.position.set(px, 0.83, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pillarInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(px, 1.72, pz);
    dummy.updateMatrix();
    pillarCapInst.setMatrixAt(idx, dummy.matrix);
  });
  pillarInst.instanceMatrix.needsUpdate = true;
  pillarCapInst.instanceMatrix.needsUpdate = true;
  pillarInst.computeBoundingSphere();
  pillarCapInst.computeBoundingSphere();
  root.add(pillarInst, pillarCapInst);

  const picketInst = new THREE.InstancedMesh(
    picketGeo,
    whiteFenceMat,
    picketCoords.length,
  );
  picketInst.castShadow = !isSoftwareGl;
  picketCoords.forEach(([px, pz, rotY], idx) => {
    dummy.position.set(px, 1.0, pz);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    picketInst.setMatrixAt(idx, dummy.matrix);
  });
  picketInst.instanceMatrix.needsUpdate = true;
  picketInst.computeBoundingSphere();
  root.add(picketInst);

  // =========================================================================
  // 3. ป้ายชื่อโรงเรียน (Front Monument Sign)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(-7.5, 0, 22.8);

    const plinth = makeBox(6.8, 0.45, 1.8, mats.concreteMat);
    plinth.position.y = 0.225;
    g.add(plinth);

    const planter = makeBox(6.2, 0.4, 1.3, mats.brownRoofMat);
    planter.position.y = 0.62;
    g.add(planter);

    // Pillars
    for (const px of [-2.85, 2.85]) {
      const col = makeBox(0.45, 2.8, 0.55, mats.creamWallMat);
      col.position.set(px, 1.8, 0);
      g.add(col);
      const colCap = makeBox(0.6, 0.22, 0.7, mats.goldMat);
      colCap.position.set(px, 3.25, 0);
      g.add(colCap);
    }

    // Sign frame & crisp Thai sign board
    const frame = makeBox(5.4, 1.8, 0.35, mats.slateRoofMat);
    frame.position.set(0, 2.15, 0);
    g.add(frame);

    const boardFront = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(5.1, 1.56)),
      mats.signBoardMat,
    );
    boardFront.position.set(0, 2.15, 0.19);
    g.add(boardFront);

    const boardBack = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(5.1, 1.56)),
      mats.signBoardMat,
    );
    boardBack.rotation.y = Math.PI;
    boardBack.position.set(0, 2.15, -0.19);
    g.add(boardBack);

    // Cute low-poly flowers in planter
    const flowerMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.8 }),
    );
    for (let fx = -2.2; fx <= 2.2; fx += 0.75) {
      const bush = new THREE.Mesh(
        trackGeo(new THREE.DodecahedronGeometry(0.28, 0)),
        flowerMat,
      );
      bush.position.set(fx, 0.92, 0.42);
      g.add(bush);
    }

    registerBuilding(g, 'school-sign');
  }

  // =========================================================================
  // 4. ประตูทางเข้า (Main Entrance Arch & Guardhouse)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(1.5, 0, 22.0);

    // Left & Right arch pillars
    for (const px of [-3.3, 3.3]) {
      const base = makeBox(1.1, 0.5, 1.1, mats.concreteMat);
      base.position.set(px, 0.25, 0);
      g.add(base);

      const pillar = makeBox(0.85, 4.4, 0.85, mats.creamWallMat);
      pillar.position.set(px, 2.7, 0);
      g.add(pillar);

      const trim = makeBox(1.0, 0.3, 1.0, mats.goldMat);
      trim.position.set(px, 4.95, 0);
      g.add(trim);
    }

    // Overhead Arch Beam
    const beam = makeBox(7.8, 1.35, 0.9, mats.tealRoofMat);
    beam.position.set(0, 4.45, 0);
    g.add(beam);

    const archCap = makeBox(8.2, 0.28, 1.15, mats.goldMat);
    archCap.position.set(0, 5.2, 0);
    g.add(archCap);

    // Gate Banner Front & Back
    const bannerFront = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(6.2, 1.1)),
      mats.gateArchSignMat,
    );
    bannerFront.position.set(0, 4.45, 0.47);
    g.add(bannerFront);

    const bannerBack = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(6.2, 1.1)),
      mats.gateArchSignMat,
    );
    bannerBack.rotation.y = Math.PI;
    bannerBack.position.set(0, 4.45, -0.47);
    g.add(bannerBack);

    // Guardhouse (ป้อมยาม) on right side of entrance
    const guardHouse = makeBox(2.2, 2.3, 2.0, mats.softYellowWallMat);
    guardHouse.position.set(4.5, 1.15, -1.2);
    g.add(guardHouse);

    const guardRoof = makeBox(2.7, 0.32, 2.5, mats.redRoofMat);
    guardRoof.position.set(4.5, 2.45, -1.2);
    g.add(guardRoof);

    const guardWin = makeBox(1.4, 0.85, 2.06, mats.windowDayNightMat);
    guardWin.position.set(4.5, 1.4, -1.2);
    g.add(guardWin);

    // Striped barrier arm
    const barrierPost = makeBox(0.28, 1.0, 0.28, mats.goldMat);
    barrierPost.position.set(2.5, 0.5, -1.2);
    g.add(barrierPost);

    const barrierArm = makeBox(3.4, 0.12, 0.12, mats.redRoofMat);
    barrierArm.position.set(0.8, 0.95, -1.2);
    g.add(barrierArm);

    registerBuilding(g, 'main-gate');
  }

  // =========================================================================
  // 5. สนามบาส (Basketball Court #2)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(-6.6, 0, 12.6);

    const baseSlab = makeBox(10.4, 0.14, 13.0, mats.concreteMat, false, true);
    baseSlab.position.y = 0.07;
    g.add(baseSlab);

    const courtPlane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(10.0, 12.6)),
      mats.basketballCourtMat,
    );
    courtPlane.rotation.x = -Math.PI / 2;
    courtPlane.position.y = 0.16;
    courtPlane.receiveShadow = true;
    g.add(courtPlane);

    // Two Basketball Hoops
    for (const hz of [-5.2, 5.2]) {
      const dir = hz < 0 ? 1 : -1;
      const pole = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 3.2, 8)),
        mats.steelMat,
      );
      pole.position.set(0, 1.65, hz);
      pole.castShadow = !isSoftwareGl;
      g.add(pole);

      const arm = makeBox(0.14, 0.14, 0.9, mats.steelMat);
      arm.position.set(0, 3.1, hz + dir * 0.42);
      g.add(arm);

      const backboard = makeBox(1.6, 1.05, 0.08, mats.whiteCanopyMat);
      backboard.position.set(0, 3.15, hz + dir * 0.88);
      g.add(backboard);

      const rim = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.24, 0.035, 6, 14)),
        mats.redRoofMat,
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.set(0, 2.85, hz + dir * 1.15);
      g.add(rim);
    }

    // Side benches
    for (const bz of [-3.2, 3.2]) {
      const bench = makeBox(0.55, 0.45, 2.4, mats.woodMat);
      bench.position.set(4.65, 0.28, bz);
      g.add(bench);
    }

    registerBuilding(g, 'basketball-court');
  }

  // Helper to create cute low-poly cars & motorbikes
  const createCuteCar = (colorHex: number) => {
    const car = new THREE.Group();
    const bodyMat = trackMat(
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.4, metalness: 0.2 }),
    );
    const body = makeBox(1.5, 0.65, 3.0, bodyMat);
    body.position.y = 0.55;
    car.add(body);

    const cabin = makeBox(1.28, 0.55, 1.55, mats.windowDayNightMat);
    cabin.position.set(0, 1.08, -0.1);
    car.add(cabin);

    const roof = makeBox(1.24, 0.1, 1.45, bodyMat);
    roof.position.set(0, 1.38, -0.1);
    car.add(roof);

    const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 10));
    wheelGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [
      [-0.76, 0.9],
      [0.76, 0.9],
      [-0.76, -0.9],
      [0.76, -0.9],
    ]) {
      const wheel = new THREE.Mesh(wheelGeo, mats.slateRoofMat);
      wheel.position.set(wx, 0.28, wz);
      car.add(wheel);
    }
    return car;
  };

  const createCuteMotorbike = (colorHex: number) => {
    const bike = new THREE.Group();
    const bodyMat = trackMat(
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.45, metalness: 0.25 }),
    );
    const frame = makeBox(0.36, 0.42, 1.15, bodyMat);
    frame.position.y = 0.48;
    bike.add(frame);

    const seat = makeBox(0.32, 0.14, 0.65, mats.slateRoofMat);
    seat.position.set(0, 0.72, -0.1);
    bike.add(seat);

    const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 8));
    wheelGeo.rotateZ(Math.PI / 2);
    for (const wz of [-0.42, 0.42]) {
      const w = new THREE.Mesh(wheelGeo, mats.slateRoofMat);
      w.position.set(0, 0.22, wz);
      bike.add(w);
    }
    return bike;
  };

  // =========================================================================
  // 6. โรงจอดรถครู (Teacher Carport #3)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(-14.8, 0, 12.6);

    const pad = makeBox(4.0, 0.14, 13.0, mats.concreteMat, false, true);
    pad.position.y = 0.07;
    g.add(pad);

    // Steel pillars
    for (const pz of [-5.8, -2.0, 2.0, 5.8]) {
      for (const px of [-1.65, 1.65]) {
        const post = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 2.7, 6)),
          mats.steelMat,
        );
        post.position.set(px, 1.4, pz);
        g.add(post);
      }
    }

    // Dark pitched metal roof
    const roof = makeBox(4.4, 0.2, 13.4, mats.slateRoofMat);
    roof.position.set(0, 2.85, 0);
    roof.rotation.z = 0.06;
    g.add(roof);

    // Parked teacher cars
    const carColors = [0x38bdf8, 0xf87171, 0xfbbf24, 0xa78bfa];
    [-4.5, -1.5, 1.5, 4.5].forEach((cz, idx) => {
      const car = createCuteCar(carColors[idx % carColors.length]);
      car.rotation.y = Math.PI / 2;
      car.position.set(0, 0.14, cz);
      car.scale.setScalar(0.82);
      g.add(car);
    });

    registerBuilding(g, 'teacher-carport');
  }

  // =========================================================================
  // 7. บ้านพักครู (Teacher Houses #11 - โซนซ้าย)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(-22.8, 0, 12.2);

    const porch = makeBox(8.6, 0.22, 11.4, mats.concreteMat, false, true);
    porch.position.y = 0.11;
    g.add(porch);

    // 2-story charming house body
    const houseBody = makeBox(6.8, 4.4, 9.8, mats.creamWallMat);
    houseBody.position.set(0, 2.4, 0);
    g.add(houseBody);

    // Pitched brown gable roof
    const roofPrismGeo = trackGeo(new THREE.ConeGeometry(6.4, 2.3, 4));
    roofPrismGeo.rotateY(Math.PI / 4);
    const gableRoof = new THREE.Mesh(roofPrismGeo, mats.brownRoofMat);
    gableRoof.scale.set(0.88, 1, 1.24);
    gableRoof.position.set(0, 5.7, 0);
    gableRoof.castShadow = !isSoftwareGl;
    g.add(gableRoof);

    // Cute front awning
    const awning = makeBox(1.3, 0.18, 9.0, mats.brownRoofMat);
    awning.position.set(3.85, 2.6, 0);
    awning.rotation.z = -0.22;
    g.add(awning);

    // Grid windows on both floors (glowing at night!)
    for (const wy of [1.5, 3.45]) {
      for (const wz of [-3.2, -1.05, 1.05, 3.2]) {
        const winR = makeBox(0.14, 1.0, 1.05, mats.windowDayNightMat, false, false);
        winR.position.set(3.42, wy, wz);
        g.add(winR);

        const winL = makeBox(0.14, 1.0, 1.05, mats.windowDayNightMat, false, false);
        winL.position.set(-3.42, wy, wz);
        g.add(winL);
      }
    }

    registerBuilding(g, 'teacher-houses');
  }

  // =========================================================================
  // 7B. โรงจอดรถครู ฝั่งตรงข้ามหน้าบ้านพักครู (Teacher House Carport - โซนซ้าย)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(-22.8, 0, -0.1);

    const pad = makeBox(8.6, 0.14, 3.6, mats.concreteMat, false, true);
    pad.position.y = 0.07;
    g.add(pad);

    for (const px of [-3.8, -1.25, 1.25, 3.8]) {
      for (const pz of [-1.45, 1.45]) {
        const post = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 2.55, 6)),
          mats.steelMat,
        );
        post.position.set(px, 1.34, pz);
        g.add(post);
      }
    }

    const roof = makeBox(9.0, 0.18, 4.0, mats.slateRoofMat);
    roof.position.set(0, 2.72, 0);
    roof.rotation.x = -0.06;
    g.add(roof);

    // Subtle warm fascia beam & night light strip
    const fascia = makeBox(9.04, 0.14, 0.12, mats.brownRoofMat);
    fascia.position.set(0, 2.56, 1.96);
    g.add(fascia);

    const underLamp = makeBox(5.2, 0.08, 0.35, mats.lanternBulbMat, false, false);
    underLamp.position.set(0, 2.58, 0);
    g.add(underLamp);

    // 3 Cute teacher cars parked cleanly inside
    const carColors = [0x10b981, 0x3b82f6, 0xf97316];
    [-2.55, 0, 2.55].forEach((cx, idx) => {
      const car = createCuteCar(carColors[idx]);
      car.rotation.y = 0;
      car.position.set(cx, 0.14, 0);
      car.scale.setScalar(0.82);
      g.add(car);
    });

    registerBuilding(g, 'teacher-house-carport');
  }

  // =========================================================================
  // 8. โรงจอดรถนักเรียน (Student Motorcycle Parking #10 - ข้างบ้านพักครู โซนซ้าย)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(-33.8, 0, 12.2);

    const floor = makeBox(10.0, 0.16, 11.8, mats.concreteMat, false, true);
    floor.position.y = 0.08;
    g.add(floor);

    // Red-accented steel posts
    for (const px of [-4.4, 0, 4.4]) {
      for (const pz of [-5.2, -1.7, 1.7, 5.2]) {
        const post = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 2.8, 6)),
          mats.redRoofMat,
        );
        post.position.set(px, 1.48, pz);
        g.add(post);
      }
    }

    // Wide dark shed roof
    const roof1 = makeBox(5.5, 0.18, 12.4, mats.slateRoofMat);
    roof1.position.set(-2.5, 3.15, 0);
    roof1.rotation.z = 0.16;
    g.add(roof1);

    const roof2 = makeBox(5.5, 0.18, 12.4, mats.slateRoofMat);
    roof2.position.set(2.5, 3.15, 0);
    roof2.rotation.z = -0.16;
    g.add(roof2);

    // Rows of cute colorful student motorbikes
    const bikeColors = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0xec4899, 0x6366f1];
    let bIdx = 0;
    for (const bx of [-2.8, 2.2]) {
      for (let bz = -4.2; bz <= 4.2; bz += 1.4) {
        const bike = createCuteMotorbike(bikeColors[bIdx++ % bikeColors.length]);
        bike.rotation.y = bx < 0 ? Math.PI / 2 : -Math.PI / 2;
        bike.position.set(bx, 0.16, bz);
        g.add(bike);
      }
    }

    registerBuilding(g, 'student-parking');
  }

  // =========================================================================
  // 9. ห้องปกครอง (Discipline Office #9 - โซนซ้าย)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(-14.0, 0, -1.5);

    const base = makeBox(6.0, 0.24, 5.8, mats.concreteMat, false, true);
    base.position.y = 0.12;
    g.add(base);

    const walls = makeBox(5.0, 2.8, 4.7, mats.warmWallMat);
    walls.position.set(0, 1.6, 0);
    g.add(walls);

    // Cute dark-blue hip roof
    const hipRoofGeo = trackGeo(new THREE.ConeGeometry(4.3, 1.85, 4));
    hipRoofGeo.rotateY(Math.PI / 4);
    const hipRoof = new THREE.Mesh(hipRoofGeo, mats.slateRoofMat);
    hipRoof.position.set(0, 3.88, 0);
    hipRoof.castShadow = !isSoftwareGl;
    g.add(hipRoof);

    // Front card-scanner porch awning & glowing windows
    const porchRoof = makeBox(5.2, 0.16, 1.4, mats.tealRoofMat);
    porchRoof.position.set(0, 2.5, 2.95);
    porchRoof.rotation.x = 0.18;
    g.add(porchRoof);

    const frontWin = makeBox(3.4, 1.2, 0.16, mats.windowDayNightMat, false, false);
    frontWin.position.set(0, 1.7, 2.38);
    g.add(frontWin);

    const sideWin = makeBox(0.16, 1.1, 2.6, mats.windowDayNightMat, false, false);
    sideWin.position.set(2.52, 1.7, 0);
    g.add(sideWin);

    registerBuilding(g, 'discipline-office');
  }

  // =========================================================================
  // 9B. สวนนั่งเล่น (Sitting Garden & Pergola - ตรงแนวต้นไม้ข้างโดมพละ ติดห้องปกครอง)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(-14.3, 0, -9.8);

    // Stone border patio & inner lawn carpet
    const patio = makeBox(6.0, 0.14, 8.8, mats.concreteMat, false, true);
    patio.position.y = 0.07;
    g.add(patio);

    const lawnPad = makeBox(5.4, 0.06, 8.2, mats.meadowMat, false, true);
    lawnPad.position.y = 0.15;
    g.add(lawnPad);

    // North-South & East-West garden paths meeting at the central mini-pond plaza
    const pathNS = makeBox(1.2, 0.08, 8.8, mats.sidewalkMat, false, true);
    pathNS.position.y = 0.18;
    g.add(pathNS);

    const pathEW = makeBox(6.0, 0.08, 1.2, mats.sidewalkMat, false, true);
    pathEW.position.set(0, 0.18, -1.2);
    g.add(pathEW);

    // Central round stone plaza & cute decorative mini-pond
    const centerPlaza = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.3, 1.4, 0.1, 16)),
      mats.sidewalkMat,
    );
    centerPlaza.position.set(0, 0.21, -1.2);
    centerPlaza.receiveShadow = true;
    g.add(centerPlaza);

    const pondRim = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.7, 0.8, 0.24, 14)),
      mats.concreteMat,
    );
    pondRim.position.set(0, 0.3, -1.2);
    g.add(pondRim);

    const waterMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        roughness: 0.18,
        metalness: 0.15,
      }),
    );
    const pondWater = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.58, 0.58, 0.26, 14)),
      waterMat,
    );
    pondWater.position.set(0, 0.31, -1.2);
    g.add(pondWater);

    // Wooden pergola gazebo on the South-West lawn near Discipline Office
    const pergolaDeck = makeBox(2.2, 0.12, 2.6, mats.woodMat, false, true);
    pergolaDeck.position.set(-1.55, 0.22, 1.7);
    g.add(pergolaDeck);

    for (const px of [-2.5, -0.6]) {
      for (const pz of [0.55, 2.85]) {
        const post = makeBox(0.16, 2.5, 0.16, mats.woodMat);
        post.position.set(px, 1.5, pz);
        g.add(post);
      }
    }
    for (let bz = 0.55; bz <= 2.85; bz += 0.575) {
      const slat = makeBox(2.2, 0.12, 0.14, mats.woodMat);
      slat.position.set(-1.55, 2.78, bz);
      g.add(slat);
    }
    const pergolaCanopy = makeBox(2.3, 0.08, 2.7, mats.tealRoofMat);
    pergolaCanopy.position.set(-1.55, 2.88, 1.7);
    g.add(pergolaCanopy);

    // 4 Cozy park benches around the garden
    const benchSpots: Array<[number, number, number]> = [
      [-1.55, 1.7, Math.PI], // Under pergola
      [1.55, 1.7, Math.PI], // South-East lawn
      [-1.55, -2.95, 0], // North-West lawn
      [1.55, -2.95, 0], // North-East lawn
    ];
    for (const [bx, bz, rotY] of benchSpots) {
      const bench = new THREE.Group();
      bench.position.set(bx, bx < 0 && bz > 0 ? 0.28 : 0.18, bz);
      bench.rotation.y = rotY;

      const seat = makeBox(1.4, 0.12, 0.52, mats.woodMat);
      seat.position.set(0, 0.44, 0);
      bench.add(seat);

      const back = makeBox(1.4, 0.42, 0.1, mats.woodMat);
      back.position.set(0, 0.72, -0.21);
      bench.add(back);

      for (const lx of [-0.52, 0.52]) {
        const leg = makeBox(0.12, 0.44, 0.44, mats.steelMat);
        leg.position.set(lx, 0.22, 0);
        bench.add(leg);
      }
      g.add(bench);
    }

    // Colorful low-poly flower shrubs & warm garden bollards
    const flowerPalette = [0xf472b6, 0xfbbf24, 0xfb7185, 0xa78bfa];
    const flowerSpots: Array<[number, number]> = [
      [-2.15, -3.65],
      [2.15, -3.65],
      [-2.15, 3.65],
      [2.15, 3.65],
      [2.15, 0.2],
      [-2.15, 0.0],
    ];
    flowerSpots.forEach(([fx, fz], idx) => {
      const bush = new THREE.Mesh(
        trackGeo(new THREE.DodecahedronGeometry(0.3, 0)),
        mats.meadowMat,
      );
      bush.position.set(fx, 0.32, fz);
      g.add(bush);

      const bloomMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: flowerPalette[idx % flowerPalette.length],
          roughness: 0.7,
          flatShading: true,
        }),
      );
      const bloom = new THREE.Mesh(
        trackGeo(new THREE.DodecahedronGeometry(0.17, 0)),
        bloomMat,
      );
      bloom.position.set(fx, 0.54, fz);
      g.add(bloom);
    });

    for (const [gx, gz] of [
      [-0.8, 3.9],
      [0.8, 3.9],
      [2.45, -0.35],
    ] as Array<[number, number]>) {
      const bollard = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 0.75, 6)),
        mats.steelMat,
      );
      bollard.position.set(gx, 0.52, gz);
      g.add(bollard);

      const globe = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.14, 8, 8)),
        mats.lanternBulbMat,
      );
      globe.position.set(gx, 0.94, gz);
      g.add(globe);
    }

    registerBuilding(g, 'sitting-garden');
  }

  // =========================================================================
  // 10. เสาธงชาติ (Flagpole Plaza - หน้าโดมพละ โซนกลาง)
  // =========================================================================
  let flagMesh: THREE.Mesh;
  let flagBaseX: Float32Array;
  {
    const g = new THREE.Group();
    g.position.set(-3.2, 0, 0.2);

    const tier1 = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.0, 2.25, 0.35, 8)),
      mats.sidewalkMat,
    );
    tier1.position.y = 0.175;
    tier1.receiveShadow = true;
    g.add(tier1);

    const tier2 = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.35, 1.55, 0.35, 8)),
      mats.concreteMat,
    );
    tier2.position.y = 0.52;
    tier2.receiveShadow = true;
    g.add(tier2);

    const pole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.08, 0.13, 9.2, 10)),
      mats.steelMat,
    );
    pole.position.y = 5.1;
    pole.castShadow = !isSoftwareGl;
    g.add(pole);

    const finial = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.18, 10, 10)),
      mats.goldMat,
    );
    finial.position.y = 9.75;
    g.add(finial);

    // Waving Thai Flag (subdivided plane for vertex wave!)
    const flagGeo = trackGeo(new THREE.PlaneGeometry(2.4, 1.5, 12, 4));
    const flagPos = flagGeo.attributes.position;
    flagBaseX = new Float32Array(flagPos.count);
    for (let i = 0; i < flagPos.count; i++) {
      flagBaseX[i] = flagPos.getX(i) + 1.2;
      flagPos.setX(i, flagBaseX[i]);
    }
    flagMesh = new THREE.Mesh(flagGeo, mats.thaiFlagMat);
    flagMesh.position.set(0.08, 8.75, 0);
    flagMesh.castShadow = !isSoftwareGl;
    g.add(flagMesh);

    registerBuilding(g, 'flagpole');
  }

  // =========================================================================
  // 11. โดมพละ (Multipurpose Sports Dome #5 - โซนกลาง)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(-3.2, 0, -9.8);

    const floor = makeBox(11.4, 0.2, 12.6, mats.concreteMat, false, true);
    floor.position.y = 0.1;
    g.add(floor);

    // Teal inner court line accent
    const innerCourt = makeBox(9.4, 0.04, 10.4, mats.tealRoofMat, false, true);
    innerCourt.position.y = 0.21;
    g.add(innerCourt);

    // Steel columns along both sides
    for (const px of [-5.4, 5.4]) {
      for (const pz of [-5.5, -1.8, 1.8, 5.5]) {
        const col = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.15, 0.17, 5.2, 8)),
          mats.steelMat,
        );
        col.position.set(px, 2.7, pz);
        col.castShadow = !isSoftwareGl;
        g.add(col);
      }
    }

    // Upright Curved Barrel-Arch Canopy (ExtrudeGeometry arcing UPWARD!)
    const archSegments = 24;
    const outerRx = 6.1;
    const outerRy = 3.05;
    const innerRx = 5.8;
    const innerRy = 2.78;

    const archShape = new THREE.Shape();
    for (let i = 0; i <= archSegments; i++) {
      const theta = Math.PI * (1 - i / archSegments); // PI -> 0 (left to right)
      const ax = Math.cos(theta) * outerRx;
      const ay = Math.sin(theta) * outerRy;
      if (i === 0) archShape.moveTo(ax, ay);
      else archShape.lineTo(ax, ay);
    }
    for (let i = archSegments; i >= 0; i--) {
      const theta = Math.PI * (1 - i / archSegments);
      const ax = Math.cos(theta) * innerRx;
      const ay = Math.sin(theta) * innerRy;
      archShape.lineTo(ax, ay);
    }
    archShape.closePath();

    const canopyGeo = trackGeo(
      new THREE.ExtrudeGeometry(archShape, {
        depth: 13.0,
        bevelEnabled: false,
        curveSegments: 24,
      }),
    );
    canopyGeo.translate(0, 0, -6.5);
    const canopy = new THREE.Mesh(canopyGeo, mats.whiteCanopyMat);
    canopy.position.set(0, 4.95, 0);
    canopy.castShadow = !isSoftwareGl;
    canopy.receiveShadow = true;
    g.add(canopy);

    // 4 Curved Steel Arch Trusses / Ribs for distinct vaulted dome silhouette
    const ribShape = new THREE.Shape();
    for (let i = 0; i <= archSegments; i++) {
      const theta = Math.PI * (1 - i / archSegments);
      const ax = Math.cos(theta) * 6.2;
      const ay = Math.sin(theta) * 3.12;
      if (i === 0) ribShape.moveTo(ax, ay);
      else ribShape.lineTo(ax, ay);
    }
    for (let i = archSegments; i >= 0; i--) {
      const theta = Math.PI * (1 - i / archSegments);
      const ax = Math.cos(theta) * 5.55;
      const ay = Math.sin(theta) * 2.48;
      ribShape.lineTo(ax, ay);
    }
    ribShape.closePath();

    const ribGeo = trackGeo(
      new THREE.ExtrudeGeometry(ribShape, {
        depth: 0.24,
        bevelEnabled: false,
        curveSegments: 24,
      }),
    );
    ribGeo.translate(0, 0, -0.12);
    for (const rz of [-5.5, -1.8, 1.8, 5.5]) {
      const rib = new THREE.Mesh(ribGeo, mats.tealRoofMat);
      rib.position.set(0, 4.95, rz);
      rib.castShadow = !isSoftwareGl;
      g.add(rib);
    }

    // Translucent sky-teal ridge cap along top of the arch
    const ridgeCap = makeBox(1.3, 0.14, 13.2, mats.tealRoofMat);
    ridgeCap.position.set(0, 8.02, 0);
    g.add(ridgeCap);

    // Glowing overhead dome lamps suspended inside the vault
    for (const lz of [-3.4, 0, 3.4]) {
      const lamp = makeBox(2.2, 0.14, 0.55, mats.lanternBulbMat, false, false);
      lamp.position.set(0, 7.15, lz);
      g.add(lamp);
    }

    registerBuilding(g, 'sports-dome');
  }

  // =========================================================================
  // 12. โรงอาหาร (Canteen Pavilion - หน้าแผนกช่างไฟ โซนกลาง)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(-4.8, 0, -22.8);

    const floor = makeBox(8.4, 0.2, 7.2, mats.sidewalkMat, false, true);
    floor.position.y = 0.1;
    g.add(floor);

    // Food vendor stalls along left/west wing so front & rear are open walk-through!
    const stallBlock = makeBox(2.0, 2.6, 6.4, mats.warmWallMat);
    stallBlock.position.set(-2.9, 1.4, 0);
    g.add(stallBlock);

    const counterGlow = makeBox(0.2, 0.9, 5.6, mats.warmInteriorMat, false, false);
    counterGlow.position.set(-1.85, 1.5, 0);
    g.add(counterGlow);

    // Cute pavilion pillars & warm roof
    for (const px of [-3.75, 3.75]) {
      for (const pz of [-3.1, 0, 3.1]) {
        const post = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 3.4, 6)),
          mats.steelMat,
        );
        post.position.set(px, 1.8, pz);
        g.add(post);
      }
    }

    const roof = makeBox(8.8, 0.25, 7.6, mats.brownRoofMat);
    roof.position.set(0, 3.6, 0);
    g.add(roof);

    // Cute canteen tables & colorful benches
    const benchColors = [0x38bdf8, 0xfb7185, 0x34d399, 0xfbbf24];
    let tIdx = 0;
    for (const tx of [0.2, 2.4]) {
      for (const tz of [-1.7, 1.5]) {
        const tableMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: benchColors[tIdx++ % benchColors.length],
            roughness: 0.65,
          }),
        );
        const table = makeBox(1.7, 0.12, 1.05, tableMat);
        table.position.set(tx, 0.72, tz);
        g.add(table);

        const leg = makeBox(1.3, 0.55, 0.3, mats.steelMat);
        leg.position.set(tx, 0.42, tz);
        g.add(leg);
      }
    }

    registerBuilding(g, 'canteen');
  }

  // =========================================================================
  // 13. แผนกช่างไฟ (Electrical Dept #7 - 3-story building สีส้มขาว, โซนกลาง)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(-4.8, 0, -33.2);

    const elecWhiteMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75, metalness: 0.02 }),
    );
    const elecOrangeMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55, metalness: 0.08 }),
    );

    const base = makeBox(10.8, 0.3, 8.0, mats.concreteMat, false, true);
    base.position.y = 0.15;
    g.add(base);

    const body = makeBox(10.0, 8.8, 7.2, elecWhiteMat);
    body.position.set(0, 4.7, 0);
    g.add(body);

    // Orange roof parapet & floor accent trims
    const parapet = makeBox(10.5, 0.65, 7.7, elecOrangeMat);
    parapet.position.set(0, 9.38, 0);
    g.add(parapet);

    for (const ty of [3.2, 5.9]) {
      const band = makeBox(10.16, 0.24, 7.36, elecOrangeMat);
      band.position.set(0, ty, 0);
      g.add(band);
    }

    // Orange front portico accent frame
    const entryFrame = makeBox(2.6, 2.4, 0.24, elecOrangeMat);
    entryFrame.position.set(0, 1.5, 3.64);
    g.add(entryFrame);

    // 3 floors of window bands (front & back & sides)
    for (let fl = 0; fl < 3; fl++) {
      const wy = 1.85 + fl * 2.7;
      for (let wx = -3.4; wx <= 3.4; wx += 1.7) {
        const winF = makeBox(1.2, 1.35, 7.32, mats.windowDayNightMat, false, false);
        winF.position.set(wx, wy, 0);
        g.add(winF);
      }
    }

    // Electrical transformer accent unit outside
    const xfmr = makeBox(1.3, 1.8, 1.1, mats.slateRoofMat);
    xfmr.position.set(-5.8, 0.9, 1.4);
    g.add(xfmr);

    registerBuilding(g, 'electrical-dept');
  }

  // =========================================================================
  // 14. แผนกช่างก่อสร้าง (Construction Dept #6 - สีเขียวอ่อน, โซนกลาง)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(8.8, 0, -33.2);

    const constLightGreenMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.72, metalness: 0.02 }),
    );
    const constRoofGreenMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.56, metalness: 0.08 }),
    );

    const base = makeBox(10.6, 0.28, 7.6, mats.concreteMat, false, true);
    base.position.y = 0.14;
    g.add(base);

    const body = makeBox(9.8, 5.6, 6.6, constLightGreenMat);
    body.position.set(0, 3.08, 0);
    g.add(body);

    const roof = makeBox(10.4, 0.48, 7.2, constRoofGreenMat);
    roof.position.set(0, 6.08, 0);
    g.add(roof);

    // 2 floors of workshop & classroom windows
    for (const wy of [1.8, 4.3]) {
      for (let wx = -3.4; wx <= 3.4; wx += 1.7) {
        const win = makeBox(1.15, 1.25, 6.72, mats.windowDayNightMat, false, false);
        win.position.set(wx, wy, 0);
        g.add(win);
      }
    }

    // Cute workshop brick pallet props in front
    const brickStack = makeBox(1.5, 0.9, 1.0, mats.brownRoofMat);
    brickStack.position.set(-3.9, 0.65, 3.85);
    g.add(brickStack);

    registerBuilding(g, 'construction-dept');
  }

  // =========================================================================
  // 15. สนามฟุตบอล (Football Field #8 - โซนกลางด้านหลัง)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(8.2, 0, -48.0);

    const trackBorder = makeBox(26.0, 0.12, 16.4, mats.brownRoofMat, false, true);
    trackBorder.position.y = 0.06;
    g.add(trackBorder);

    const pitch = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(24.0, 14.4)),
      mats.footballPitchMat,
    );
    pitch.rotation.x = -Math.PI / 2;
    pitch.position.y = 0.14;
    pitch.receiveShadow = true;
    g.add(pitch);

    // Two 3D Goalposts
    for (const gx of [-11.0, 11.0]) {
      const dir = gx < 0 ? -1 : 1;
      for (const gz of [-1.7, 1.7]) {
        const post = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 1.6, 8)),
          mats.whiteCanopyMat,
        );
        post.position.set(gx, 0.92, gz);
        g.add(post);
      }
      const crossbar = makeBox(0.14, 0.14, 3.54, mats.whiteCanopyMat);
      crossbar.position.set(gx, 1.72, 0);
      g.add(crossbar);

      const net = makeBox(0.85, 1.5, 3.3, mats.whiteCanopyMat, false, false);
      net.position.set(gx + dir * 0.42, 0.88, 0);
      g.add(net);
    }

    // 4 Stadium Floodlight Towers (light up field at night!)
    for (const [fx, fz] of [
      [-12.2, -7.6],
      [12.2, -7.6],
      [-12.2, 7.6],
      [12.2, 7.6],
    ]) {
      const tower = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.14, 0.24, 7.6, 6)),
        mats.steelMat,
      );
      tower.position.set(fx, 3.8, fz);
      tower.castShadow = !isSoftwareGl;
      g.add(tower);

      const head = makeBox(1.3, 0.55, 0.45, mats.lanternBulbMat, false, false);
      head.position.set(fx, 7.7, fz);
      head.lookAt(8.2 + fx * 0.1, 0, -48.0);
      g.add(head);
    }

    registerBuilding(g, 'football-field');
  }

  // =========================================================================
  // 16. แผนกช่างยนต์ (Automotive Dept #1 - โซนขวา, สีขาวแดง 2 parallel halls)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(11.8, 0, 12.6);

    const autoWhiteMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75, metalness: 0.02 }),
    );

    const apron = makeBox(14.2, 0.18, 11.8, mats.concreteMat, false, true);
    apron.position.y = 0.09;
    g.add(apron);

    // Front & Back Parallel Workshop Buildings (White walls + Crimson Red roofs & trims)
    for (const bz of [-3.1, 3.1]) {
      const hall = makeBox(13.2, 4.0, 4.4, autoWhiteMat);
      hall.position.set(0, 2.18, bz);
      g.add(hall);

      const roof = makeBox(13.8, 0.4, 4.9, mats.redRoofMat);
      roof.position.set(0, 4.38, bz);
      g.add(roof);

      const midRedTrim = makeBox(13.34, 0.22, 4.54, mats.redRoofMat);
      midRedTrim.position.set(0, 2.75, bz);
      g.add(midRedTrim);

      // Garage bays & upper clerestory windows
      for (let bx = -4.5; bx <= 4.5; bx += 3.0) {
        const bayDoor = makeBox(2.05, 2.3, 0.18, mats.warmInteriorMat, false, false);
        bayDoor.position.set(bx, 1.35, bz + (bz > 0 ? 2.22 : -2.22));
        g.add(bayDoor);

        const upperWin = makeBox(2.05, 0.7, 4.52, mats.windowDayNightMat, false, false);
        upperWin.position.set(bx, 3.4, bz);
        g.add(upperWin);
      }
    }

    // Cute service car parked between bays
    const serviceCar = createCuteCar(0xf59e0b);
    serviceCar.rotation.y = Math.PI / 2;
    serviceCar.position.set(-2.2, 0.18, 0);
    serviceCar.scale.setScalar(0.85);
    g.add(serviceCar);

    registerBuilding(g, 'automotive-dept');
  }

  // =========================================================================
  // 17. อาคารเรียนหลัก 5 ชั้น (Main 5-Story Building #4 - ขนานโดมพละถึงโรงอาหาร โซนขวา)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(12.2, 0, -13.2);
    g.rotation.y = -Math.PI / 2;

    const plinth = makeBox(26.4, 0.36, 8.2, mats.concreteMat, false, true);
    plinth.position.y = 0.18;
    g.add(plinth);

    // 5-story grand main block (aligned evenly with Canteen rear edge at z = -26.4)
    const mainBlock = makeBox(25.4, 13.6, 7.4, mats.creamWallMat);
    mainBlock.position.set(0, 7.16, 0);
    g.add(mainBlock);

    // Central staircase & entrance portico projecting slightly front (+Z)
    const portico = makeBox(3.6, 14.4, 8.1, mats.warmWallMat);
    portico.position.set(0, 7.56, 0.1);
    g.add(portico);

    // Teal architectural cornice / roof band
    const cornice = makeBox(26.0, 0.6, 8.1, mats.tealRoofMat);
    cornice.position.set(0, 14.25, 0);
    g.add(cornice);

    // Rooftop solar panel arrays
    const solarMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e3a8a,
        roughness: 0.2,
        metalness: 0.75,
      }),
    );
    for (const sx of [-9.6, -6.4, -3.4, 3.4, 6.4, 9.6]) {
      const solar = makeBox(2.1, 0.12, 3.2, solarMat);
      solar.position.set(sx, 14.78, 0);
      solar.rotation.x = 0.22;
      g.add(solar);
    }

    // 5 Stories of crisp teal/glowing windows!
    for (let floor = 0; floor < 5; floor++) {
      const wy = 1.65 + floor * 2.55;
      // Floor divider ledge
      const ledge = makeBox(25.6, 0.14, 7.65, mats.sidewalkMat, false, true);
      ledge.position.set(0, wy - 1.0, 0);
      g.add(ledge);

      for (const wx of [-10.8, -8.4, -6.0, -3.6, 3.6, 6.0, 8.4, 10.8]) {
        const win = makeBox(1.45, 1.3, 7.54, mats.windowDayNightMat, false, false);
        win.position.set(wx, wy, 0);
        g.add(win);
      }

      // Central portico window
      const midWin = makeBox(1.9, 1.3, 8.22, mats.windowDayNightMat, false, false);
      midWin.position.set(0, wy, 0.1);
      g.add(midWin);
    }

    // Front building nameplate plaque
    const plaque = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(5.2, 1.0)),
      mats.building5SignMat,
    );
    plaque.position.set(0, 14.25, 4.1);
    g.add(plaque);

    registerBuilding(g, 'main-5story-building');
  }

  // =========================================================================
  // 18. ที่จอดรถมอเตอร์ไซค์ครู (Teacher Moto Parking #12 - ข้างห้องน้ำ หลังอาคาร 5 ชั้น)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(19.2, 0, -7.8);
    g.rotation.y = Math.PI / 2;

    const floor = makeBox(12.6, 0.14, 3.0, mats.concreteMat, false, true);
    floor.position.y = 0.07;
    g.add(floor);

    for (const px of [-5.7, -1.9, 1.9, 5.7]) {
      for (const pz of [-1.15, 1.15]) {
        const post = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 2.35, 6)),
          mats.steelMat,
        );
        post.position.set(px, 1.24, pz);
        g.add(post);
      }
    }

    const roof = makeBox(13.0, 0.18, 3.4, mats.slateRoofMat);
    roof.position.set(0, 2.48, 0);
    roof.rotation.x = 0.1;
    g.add(roof);

    const motoColors = [0x0ea5e9, 0x334155, 0xe11d48, 0x10b981, 0xf59e0b];
    for (let i = 0; i < 8; i++) {
      const bike = createCuteMotorbike(motoColors[i % motoColors.length]);
      bike.position.set(-4.9 + i * 1.4, 0.14, 0);
      g.add(bike);
    }

    registerBuilding(g, 'teacher-moto-parking');
  }

  // =========================================================================
  // 19. ห้องน้ำครูนักเรียน (Restrooms - ด้านหลังอาคารเรียนหลัก 5 ชั้น ข้างที่จอดรถมอเตอร์ไซค์ครู)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.position.set(19.6, 0, -20.2);
    g.rotation.y = -Math.PI / 2;

    const base = makeBox(5.6, 0.2, 4.4, mats.concreteMat, false, true);
    base.position.y = 0.1;
    g.add(base);

    const body = makeBox(4.8, 2.7, 3.6, mats.mintWallMat);
    body.position.set(0, 1.55, 0);
    g.add(body);

    const roof = makeBox(5.4, 0.3, 4.2, mats.tealRoofMat);
    roof.position.set(0, 3.05, 0);
    g.add(roof);

    // Cute Male / Female wing sign panels
    const malePanel = makeBox(0.85, 1.5, 0.14, mats.tealRoofMat, false, false);
    malePanel.position.set(-1.2, 1.35, 1.84);
    g.add(malePanel);

    const femalePanel = makeBox(0.85, 1.5, 0.14, mats.redRoofMat, false, false);
    femalePanel.position.set(1.2, 1.35, 1.84);
    g.add(femalePanel);

    const vent = makeBox(3.4, 0.45, 3.72, mats.windowDayNightMat, false, false);
    vent.position.set(0, 2.45, 0);
    g.add(vent);

    registerBuilding(g, 'restrooms');
  }

  // =========================================================================
  // 20. INSTANCED LOW-POLY TREES (Perimeter, Highway, Central Boulevards, Football Field)
  // =========================================================================
  const treeCoords: Array<[number, number]> = [];
  // Trees along Phetkasem Road front lawn (with entrance gap, matching compact front fence)
  for (let tx = -38.5; tx <= -12.0; tx += 3.5) treeCoords.push([tx, 23.2]);
  for (let tx = 7.2; tx <= 24.8; tx += 3.5) treeCoords.push([tx, 23.2]);
  // Trees framing Football Field (#8)
  for (let tx = -4.0; tx <= 20.5; tx += 4.0) treeCoords.push([tx, -57.6]);
  for (let tz = -55.0; tz <= -41.0; tz += 4.5) {
    treeCoords.push([-6.5, tz]);
    treeCoords.push([24.2, tz]);
  }
  // Trees along shaded walkway beside Canteen & Rear Road
  treeCoords.push(
    [-11.3, -19.8],
    [-11.3, -23.0],
    [-11.3, -26.2],
    [-11.3, -31.2],
    [1.1, -20.6],
    [1.1, -24.8],
  );
  // Central zone boulevard & walkway trees (Main Entrance Ave, Flagpole, Central Spine Road, Electrical-Construction path, Football approach)
  treeCoords.push(
    // Main Entrance Avenue (West & East sides, leaving gate pedestrian turn at z=20.6 clear)
    [-0.6, 6.8],
    [-0.6, 10.6],
    [-0.6, 14.4],
    [-0.6, 18.2],
    [3.8, 6.4],
    [3.8, 10.4],
    [3.8, 19.2],
    // Flagpole Plaza & Front Cross Road central greenery
    [-7.4, 1.9],
    [0.7, 2.0],
    [6.1, 1.8],
    // Central Spine Road green strip facing 5-Story Building
    [6.1, -2.0],
    [6.1, -5.8],
    [6.1, -9.6],
    [6.1, -16.6],
    [6.1, -20.4],
    [6.1, -24.2],
    [6.1, -26.5],
    // Central footpath between Electrical & Construction Depts
    [0.9, -30.6],
    [0.9, -36.2],
    [3.2, -30.6],
    [3.2, -36.2],
    // Walkway behind Electrical & Construction leading to Football Field
    [0.5, -38.0],
    [4.2, -38.0],
    [8.0, -38.0],
    [11.8, -38.0],
    [15.6, -38.0],
    [19.4, -38.0],
    [16.6, -30.8],
    [20.6, -30.8],
    [21.2, -34.6],
  );
  // Trees around Left zone, Sitting Garden, Discipline Office & Student Parking
  treeCoords.push(
    [-18.2, -1.5],
    [-18.2, -5.0],
    [-18.2, -8.5],
    [-18.2, -12.0],
    [-18.2, -14.6],
    [-39.2, 4.0],
    [-39.2, 20.4],
    [-27.5, 20.4],
    [-20.5, 20.4],
  );
  // Trees around Right zone inside tightened perimeter
  treeCoords.push(
    [24.6, 11.5],
    [24.2, 18.8],
    [24.6, 7.2],
    [24.6, -5.0],
    [24.6, -13.0],
    [24.6, -21.0],
  );

  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.26, 1.5, 6));
  const crownGeo = trackGeo(new THREE.DodecahedronGeometry(1.15, 0));
  const crownMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.85,
      flatShading: true,
    }),
  );

  const treeCount = treeCoords.length;
  const trunkInst = new THREE.InstancedMesh(trunkGeo, mats.woodMat, treeCount);
  const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
  trunkInst.castShadow = !isSoftwareGl;
  crownInst.castShadow = !isSoftwareGl;
  crownInst.receiveShadow = true;

  const treeColorPalette = [
    new THREE.Color(0x22c55e),
    new THREE.Color(0x16a34a),
    new THREE.Color(0x4ade80),
    new THREE.Color(0x15803d),
  ];

  treeCoords.forEach(([tx, tz], i) => {
    const scale = 0.85 + ((i * 37) % 30) / 100; // ±15% natural variation
    dummy.position.set(tx, 0.75 * scale, tz);
    dummy.rotation.set(0, i * 0.9, 0);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 2.15 * scale, tz);
    dummy.scale.set(scale * 1.05, scale * 1.25, scale * 1.05);
    dummy.updateMatrix();
    crownInst.setMatrixAt(i, dummy.matrix);
    crownInst.setColorAt(i, treeColorPalette[i % treeColorPalette.length]);
  });

  trunkInst.instanceMatrix.needsUpdate = true;
  crownInst.instanceMatrix.needsUpdate = true;
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  crownInst.computeBoundingSphere();
  root.add(trunkInst, crownInst);

  // =========================================================================
  // 21. STREETLAMPS & NIGHT LIGHT POOLS
  // =========================================================================
  const lampPositions: Array<[number, number]> = [
    [-34, 24.4],
    [-22, 24.4],
    [-11, 24.4],
    [-2, 24.4],
    [7, 24.4],
    [17, 24.4],
    [27, 24.4],
    [3.8, 16.5],
    [3.8, 8.6],
    [-27.9, 5.1],
    [-19.5, 5.1],
    [-9.2, 2.1],
    [9.8, 2.1],
    [-9.5, -17.1],
    [5.4, -18.2],
    [17.4, -15.6],
    [17.4, -24.4],
  ];

  for (const [lx, lz] of lampPositions) {
    const pole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.06, 0.09, 3.6, 6)),
      mats.steelMat,
    );
    pole.position.set(lx, 1.8, lz);
    root.add(pole);

    const bulb = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.22, 8, 8)),
      mats.lanternBulbMat,
    );
    bulb.position.set(lx, 3.7, lz);
    root.add(bulb);
  }

  // Strategic warm PointLight pools for night illumination (road, gate, plaza, sports, buildings)
  const nightLightAnchors: Array<[number, number, number, number, number]> = [
    [-15, 5.2, 24.5, 0xfde68a, 32], // Phetkasem West road & sign
    [2, 5.5, 22.8, 0xfef08a, 30], // Main gate & road
    [18, 5.2, 24.5, 0xfde68a, 30], // Phetkasem East/South
    [-6.6, 6.0, 12.6, 0xfbbf24, 28], // Basketball court & carport
    [12.2, 7.5, -13.2, 0xfde68a, 38], // 5-story building, moto parking & restrooms
    [-3.2, 6.5, -9.2, 0xfef08a, 28], // Sports dome & flagpole
    [8.2, 10.0, -48.0, 0xe0f2fe, 40], // Football field floodlights
    [2.0, 6.0, -30.5, 0xfde68a, 34], // Canteen, Electrical & Construction depts
  ];

  for (const [px, py, pz, colorHex, dist] of nightLightAnchors) {
    const pl = new THREE.PointLight(colorHex, 0, dist, 1.6);
    pl.position.set(px, py, pz);
    root.add(pl);
    nightPointLights.push(pl);
  }

  // =========================================================================
  // 22. ANIMATED HIGHWAY TRAFFIC (Cute low-poly vehicles on Phetkasem Rd)
  // =========================================================================
  const vehicles: AnimatedVehicle[] = [];
  const vehicleSpecs: Array<[number, number, 1 | -1, number, number]> = [
    [-30, 27.0, 1, 7.5, 0x3b82f6],
    [18, 27.0, 1, 6.2, 0xf97316],
    [35, 31.0, -1, 8.0, 0x10b981],
    [-22, 31.0, -1, 6.8, 0xef4444],
  ];
  for (const [vx, vz, dir, speed, colorHex] of vehicleSpecs) {
    const car = createCuteCar(colorHex);
    car.rotation.y = dir === 1 ? Math.PI / 2 : -Math.PI / 2;
    car.position.set(vx, 0.08, vz);

    // Headlights & taillights
    for (const hx of [-0.45, 0.45]) {
      const hl = makeBox(0.24, 0.14, 0.08, mats.headlightMat, false, false);
      hl.position.set(hx, 0.52, 1.52);
      car.add(hl);

      const tl = makeBox(0.24, 0.14, 0.08, mats.taillightMat, false, false);
      tl.position.set(hx, 0.52, -1.52);
      car.add(tl);
    }

    root.add(car);
    vehicles.push({ group: car, laneZ: vz, dir, speed, limitX: 90 });
  }

  // =========================================================================
  // 23. NIGHT SKY STARS
  // =========================================================================
  const starCount = 320;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42;
    const r = 165;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = Math.max(18, r * Math.cos(phi));
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = trackGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xfef9c3,
      size: 1.35,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false,
    }),
  );
  const starsPoints = new THREE.Points(starGeo, starMat);
  root.add(starsPoints);

  // Per-frame zero-GC animation updater
  const updateAnimations = (elapsed: number, delta: number) => {
    // Gentle waving Thai flag
    const pos = flagMesh.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const bx = flagBaseX[i];
      const wave = Math.sin(elapsed * 4.2 - bx * 2.1) * 0.14 * (bx / 2.4);
      pos.setZ(i, wave);
    }
    pos.needsUpdate = true;

    // Highway vehicles
    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles[i];
      v.group.position.x += v.dir * v.speed * delta;
      if (v.dir === 1 && v.group.position.x > v.limitX) {
        v.group.position.x = -v.limitX;
      } else if (v.dir === -1 && v.group.position.x < -v.limitX) {
        v.group.position.x = v.limitX;
      }
    }
  };

  const dispose = () => {
    for (const item of disposables) {
      item.dispose();
    }
  };

  return {
    root,
    clickableObjects,
    nightPointLights,
    starsPoints,
    updateAnimations,
    dispose,
  };
}

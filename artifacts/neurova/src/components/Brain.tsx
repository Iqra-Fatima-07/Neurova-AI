import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface BrainProps {
  thinking: boolean;
  theme: 'dark' | 'light' | 'neon';
  visible: boolean;
}

const THEME_COLORS = {
  dark:  { node: 0x00c8ff, line: 0x0077aa, pulse: 0x00eeff, glow: 0x001833 },
  light: { node: 0x4f46e5, line: 0x8b5cf6, pulse: 0x818cf8, glow: 0x1e1b4b },
  neon:  { node: 0x00ff88, line: 0x00cc66, pulse: 0x00ffcc, glow: 0x002211 },
};

function buildBrainNodes(): THREE.Vector3[] {
  // IcosahedronGeometry(1, 4) has 2562 vertices - plenty to sample from
  const geo = new THREE.IcosahedronGeometry(1, 4);
  const pos = geo.attributes.position;

  // Distort every vertex to create the brain shape
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const r = Math.sqrt(x * x + y * y + z * z) || 1;
    const nx = x / r, ny = y / r, nz = z / r;

    // Spherical coords (theta = azimuth around Y, phi = polar from top)
    const theta = Math.atan2(nx, nz); // -π to π
    const phi   = Math.acos(Math.max(-1, Math.min(1, ny))); // 0 (top) → π (bottom)

    let s = 1.5; // base radius

    // Gyri & sulci — multiple frequency sine folds
    s += 0.09 * Math.sin(7  * theta)        * Math.sin(5  * phi);
    s += 0.06 * Math.sin(11 * theta + 1.3)  * Math.sin(8  * phi);
    s += 0.04 * Math.sin(17 * theta + 2.7)  * Math.cos(3  * phi + 1.0);
    s += 0.025 * Math.sin(23 * theta)        * Math.sin(13 * phi + 0.7);
    s += 0.015 * Math.sin(31 * theta + 0.5) * Math.cos(7  * phi + 2.0);

    // Longitudinal fissure — midline groove separating hemispheres
    s -= Math.exp(-nx * nx * 22) * 0.20;

    // Flatten top (cerebral cortex is not perfectly round)
    if (ny > 0) s -= ny * 0.14;

    // Cerebellum bulge at lower-back
    if (ny < -0.35 && nz < -0.2) {
      s += 0.18 * Math.exp(-((ny + 0.6) ** 2 + (nz + 0.5) ** 2) / 0.08);
    }

    // Taper brain stem at very bottom
    if (ny < -0.6) s *= 0.65 + 0.55 * (ny + 1);

    // Frontal lobe slight protrusion
    s += 0.07 * Math.max(0, nz - 0.3) * Math.max(0, ny + 0.2);

    pos.setXYZ(i,
      nx * s * 1.08,  // slightly wider left-right
      ny * s * 0.82,  // flatten top-to-bottom
      nz * s          // natural front-back
    );
  }
  geo.computeVertexNormals();

  // Sample every 9th vertex → ~284 well-distributed surface nodes
  const nodes: THREE.Vector3[] = [];
  for (let i = 0; i < pos.count; i += 9) {
    nodes.push(new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)));
  }
  geo.dispose();
  return nodes;
}

function buildConnections(nodes: THREE.Vector3[]) {
  const conns: [number, number][] = [];
  const verts: number[] = [];
  const LIMIT = 600;
  const SHORT = 0.72;  // local connections (within same hemisphere)
  const LONG  = 2.4;   // inter-hemispheric (corpus callosum style)

  for (let i = 0; i < nodes.length && conns.length < LIMIT; i++) {
    for (let j = i + 1; j < nodes.length && conns.length < LIMIT; j++) {
      const d = nodes[i].distanceTo(nodes[j]);
      // Local connections OR occasional long inter-hemispheric ones
      const isLocal = d < SHORT;
      const isCross = d < LONG && nodes[i].x * nodes[j].x < -0.3 && Math.random() < 0.04;
      if (isLocal || isCross) {
        conns.push([i, j]);
        verts.push(nodes[i].x, nodes[i].y, nodes[i].z, nodes[j].x, nodes[j].y, nodes[j].z);
      }
    }
  }
  return { conns, verts };
}

export function Brain({ thinking, theme, visible }: BrainProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stateRef     = useRef<{
    isThinking: boolean;
    pointMat:  THREE.PointsMaterial;
    lineMat:   THREE.LineBasicMaterial;
    pulseMat:  THREE.PointsMaterial;
    glowMat:   THREE.MeshBasicMaterial;
  } | null>(null);

  useEffect(() => {
    if (!containerRef.current || !visible) return;
    const container = containerRef.current;
    const W = container.clientWidth, H = container.clientHeight;

    // Scene / camera
    const scene  = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, W / H, 0.1, 100);
    camera.position.set(0, 0.25, 4.8);

    // Renderer
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch { return; }
    renderer.setSize(W, H);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    // Build geometry
    const nodes = buildBrainNodes();
    const { conns, verts } = buildConnections(nodes);
    const colors = THEME_COLORS[theme];

    // --- Node points ---
    const pointArr = new Float32Array(nodes.length * 3);
    nodes.forEach((v, i) => { pointArr[i*3]=v.x; pointArr[i*3+1]=v.y; pointArr[i*3+2]=v.z; });
    const pointGeo = new THREE.BufferGeometry();
    pointGeo.setAttribute('position', new THREE.BufferAttribute(pointArr, 3));
    const pointMat = new THREE.PointsMaterial({
      size: 0.035, color: colors.node,
      transparent: true, opacity: 0.82,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const pointMesh = new THREE.Points(pointGeo, pointMat);

    // --- Connection lines ---
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    const lineMat = new THREE.LineBasicMaterial({
      color: colors.line,
      transparent: true, opacity: 0.13,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const lineMesh = new THREE.LineSegments(lineGeo, lineMat);

    // --- Pulse particles ---
    const PULSES = 14;
    const pulseArr = new Float32Array(PULSES * 3);
    const pulseGeo = new THREE.BufferGeometry();
    pulseGeo.setAttribute('position', new THREE.BufferAttribute(pulseArr, 3));
    const pulseMat = new THREE.PointsMaterial({
      size: 0.07, color: colors.pulse,
      transparent: true, opacity: 0.0,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const pulseMesh = new THREE.Points(pulseGeo, pulseMat);

    const pulseState = Array.from({ length: PULSES }, () => ({
      edge: Math.floor(Math.random() * conns.length),
      t:    Math.random(),
      spd:  0.008 + Math.random() * 0.014,
    }));

    // --- Ambient glow shell ---
    const glowGeo = new THREE.SphereGeometry(2.1, 16, 16);
    const glowMat = new THREE.MeshBasicMaterial({
      color: colors.glow, transparent: true, opacity: 0.06,
      side: THREE.BackSide,
    });
    const glowMesh = new THREE.Mesh(glowGeo, glowMat);

    // Group all brain parts
    const brain = new THREE.Group();
    brain.add(pointMesh, lineMesh, pulseMesh);
    scene.add(brain, glowMesh);

    // Store mutable state for the update effect
    stateRef.current = { isThinking: thinking, pointMat, lineMat, pulseMat, glowMat };

    // Mouse-driven parallax rotation
    let targetRX = 0, targetRY = 0;
    const onMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      targetRX = ((e.clientY - rect.top)  / rect.height - 0.5) * -0.4;
      targetRY = ((e.clientX - rect.left) / rect.width  - 0.5) *  0.6;
    };
    window.addEventListener('mousemove', onMouseMove);

    let animId: number;
    let time = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      time += 0.01;

      const think = stateRef.current?.isThinking ?? false;
      const baseSpd = think ? 0.005 : 0.0018;

      // Auto-rotate + mouse influence
      brain.rotation.y += baseSpd + (targetRY - brain.rotation.y) * 0.004;
      brain.rotation.x += baseSpd * 0.35 + (targetRX - brain.rotation.x) * 0.003;

      // Pulse movement
      const pulseOpacity = think ? 0.95 : 0.55;
      pulseMat.opacity = pulseOpacity;

      pulseState.forEach((p, i) => {
        p.t += p.spd * (think ? 2.8 : 1);
        if (p.t >= 1) {
          p.t = 0;
          p.edge = Math.floor(Math.random() * conns.length);
        }
        const [a, b] = conns[p.edge];
        pulseArr[i*3]   = nodes[a].x + (nodes[b].x - nodes[a].x) * p.t;
        pulseArr[i*3+1] = nodes[a].y + (nodes[b].y - nodes[a].y) * p.t;
        pulseArr[i*3+2] = nodes[a].z + (nodes[b].z - nodes[a].z) * p.t;
      });
      pulseGeo.attributes.position.needsUpdate = true;

      // Breathing pulse on materials
      if (think) {
        const pk = (Math.sin(time * 7) + 1) * 0.5;
        pointMat.size    = 0.035 + pk * 0.04;
        pointMat.opacity = 0.82  + pk * 0.18;
        lineMat.opacity  = 0.13  + pk * 0.35;
        pulseMat.size    = 0.07  + pk * 0.06;
      } else {
        const pk = (Math.sin(time * 1.8) + 1) * 0.5;
        pointMat.size    = 0.030 + pk * 0.010;
        pointMat.opacity = 0.72  + pk * 0.10;
        lineMat.opacity  = 0.10  + pk * 0.06;
        pulseMat.size    = 0.06;
      }

      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      const w = container.clientWidth, h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('mousemove', onMouseMove);
      if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement);
      renderer.dispose();
      pointGeo.dispose(); pointMat.dispose();
      lineGeo.dispose();  lineMat.dispose();
      pulseGeo.dispose(); pulseMat.dispose();
      glowGeo.dispose();  glowMat.dispose();
    };
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  // Live-update thinking state and colors without recreating scene
  useEffect(() => {
    if (!stateRef.current) return;
    stateRef.current.isThinking = thinking;
    const c = THEME_COLORS[theme];
    stateRef.current.pointMat.color.setHex(c.node);
    stateRef.current.lineMat.color.setHex(c.line);
    stateRef.current.pulseMat.color.setHex(c.pulse);
    stateRef.current.glowMat.color.setHex(c.glow);
  }, [thinking, theme]);

  if (!visible) return null;

  return (
    <div
      ref={containerRef}
      className="w-full h-72 md:h-96 lg:h-[28rem]"
      style={{ pointerEvents: 'none' }}
    />
  );
}

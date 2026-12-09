import { useMemo } from 'react';
import { getPolygonBounds } from '../geometry/roomGeometry';
import type { RoomGeometry } from '../types';

interface ParkingEnvironmentProps {
  roomGeometry: Pick<RoomGeometry, 'vertices' | 'wallSegments' | 'floorLevelM'>;
}

function Tree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      {/* Main trunk */}
      <mesh position={[0, 2.2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.24, 4.4, 8]} />
        <meshStandardMaterial color="#5c4632" roughness={0.92} />
      </mesh>
      {/* Secondary branch */}
      <mesh position={[0.45, 3.2, 0.15]} rotation={[0.2, 0, -0.55]} castShadow>
        <cylinderGeometry args={[0.06, 0.1, 1.6, 6]} />
        <meshStandardMaterial color="#5c4632" roughness={0.92} />
      </mesh>
      {/* Foliage clusters */}
      <mesh position={[0, 4.8, 0]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.65, 1]} />
        <meshStandardMaterial color="#4f6d2f" roughness={0.88} />
      </mesh>
      <mesh position={[-0.95, 4.1, 0.55]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.15, 1]} />
        <meshStandardMaterial color="#5b7a35" roughness={0.88} />
      </mesh>
      <mesh position={[1.05, 4.2, -0.45]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.2, 1]} />
        <meshStandardMaterial color="#466329" roughness={0.88} />
      </mesh>
      <mesh position={[0.2, 5.9, 0.25]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.1, 1]} />
        <meshStandardMaterial color="#62833a" roughness={0.88} />
      </mesh>
    </group>
  );
}

function Shrub({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.42, 1]} />
        <meshStandardMaterial color="#4b6b2b" roughness={0.9} />
      </mesh>
      <mesh position={[0.28, 0.24, 0.18]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.3, 1]} />
        <meshStandardMaterial color="#587b33" roughness={0.9} />
      </mesh>
      <mesh position={[-0.24, 0.22, -0.14]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.28, 1]} />
        <meshStandardMaterial color="#3f5c23" roughness={0.9} />
      </mesh>
    </group>
  );
}

function WroughtIronGate({
  position,
  width,
  height,
}: {
  position: [number, number, number];
  width: number;
  height: number;
}) {
  const halfW = width / 2;
  const picketCount = 12;
  const pickets = useMemo(() => {
    const arr: number[] = [];
    for (let i = 1; i < picketCount; i++) {
      arr.push(-halfW + (width * i) / picketCount);
    }
    return arr;
  }, [halfW, width]);

  return (
    <group position={position}>
      {/* Left & Right stone/concrete gate pillars */}
      {[-halfW - 0.14, halfW + 0.14].map((px, idx) => (
        <group key={idx} position={[px, 0, 0]}>
          <mesh position={[0, height * 0.56, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.28, height * 1.12, 0.28]} />
            <meshStandardMaterial color="#c9c3b8" roughness={0.82} />
          </mesh>
          <mesh position={[0, height * 1.14, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.34, 0.08, 0.34]} />
            <meshStandardMaterial color="#2c3036" roughness={0.6} metalness={0.2} />
          </mesh>
        </group>
      ))}

      {/* Gate bottom, middle, and top horizontal rails */}
      {[0.12, height * 0.48, height * 0.92].map((ry, idx) => (
        <mesh key={idx} position={[0, ry, 0]} castShadow>
          <boxGeometry args={[width, 0.045, 0.045]} />
          <meshStandardMaterial color="#1f2328" roughness={0.45} metalness={0.65} />
        </mesh>
      ))}

      {/* Center meeting stile */}
      <mesh position={[0, height * 0.5, 0]} castShadow>
        <boxGeometry args={[0.05, height * 0.96, 0.05]} />
        <meshStandardMaterial color="#1f2328" roughness={0.45} metalness={0.65} />
      </mesh>

      {/* Vertical iron pickets */}
      {pickets.map((px, idx) => (
        <mesh key={idx} position={[px, height * 0.5, 0]} castShadow>
          <cylinderGeometry args={[0.015, 0.015, height * 0.92, 6]} />
          <meshStandardMaterial color="#23272d" roughness={0.45} metalness={0.65} />
        </mesh>
      ))}
    </group>
  );
}

export function ParkingEnvironment({ roomGeometry }: ParkingEnvironmentProps) {
  const bounds = useMemo(
    () => getPolygonBounds(roomGeometry.vertices),
    [roomGeometry.vertices]
  );

  const cx = (bounds.minX + bounds.maxX) / 2;
  const wallH = roomGeometry.wallSegments[0]?.heightM ?? 1.35;
  const gateWidth = Math.min(2.6, bounds.width * 0.32);
  const gateCenterX = bounds.minX + bounds.width * 0.28;
  const gateLeftEdge = gateCenterX - gateWidth / 2 - 0.28;
  const gateRightEdge = gateCenterX + gateWidth / 2 + 0.28;
  const leftWallLen = Math.max(0.2, gateLeftEdge - bounds.minX);
  const rightWallLen = Math.max(0.2, bounds.maxX - gateRightEdge);

  const houseZ = bounds.minZ - 0.15;

  return (
    <group name="parking-exterior-environment" position={[0, roomGeometry.floorLevelM, 0]}>
      {/* Expansive green lawn */}
      <mesh position={[cx, -0.095, bounds.minZ + bounds.depth / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[90, 90]} />
        <meshStandardMaterial color="#4b6b2d" roughness={0.95} metalness={0} />
      </mesh>

      {/* Dark coping trim along left, right, and back boundary walls */}
      <mesh position={[bounds.minX, wallH + 0.025, (bounds.minZ + bounds.maxZ) / 2]} castShadow receiveShadow>
        <boxGeometry args={[0.2, 0.05, bounds.depth + 0.2]} />
        <meshStandardMaterial color="#26292e" roughness={0.65} />
      </mesh>
      <mesh position={[bounds.maxX, wallH + 0.025, (bounds.minZ + bounds.maxZ) / 2]} castShadow receiveShadow>
        <boxGeometry args={[0.2, 0.05, bounds.depth + 0.2]} />
        <meshStandardMaterial color="#26292e" roughness={0.65} />
      </mesh>
      <mesh position={[cx, wallH + 0.025, bounds.minZ]} castShadow receiveShadow>
        <boxGeometry args={[bounds.width + 0.2, 0.05, 0.2]} />
        <meshStandardMaterial color="#26292e" roughness={0.65} />
      </mesh>

      {/* Front boundary wall segments flanking the wrought-iron gate */}
      <mesh position={[bounds.minX + leftWallLen / 2, wallH / 2, bounds.maxZ]} castShadow receiveShadow>
        <boxGeometry args={[leftWallLen, wallH, 0.16]} />
        <meshStandardMaterial color="#9aa0a6" roughness={0.85} />
      </mesh>
      <mesh position={[bounds.minX + leftWallLen / 2, wallH + 0.025, bounds.maxZ]} castShadow receiveShadow>
        <boxGeometry args={[leftWallLen + 0.04, 0.05, 0.2]} />
        <meshStandardMaterial color="#26292e" roughness={0.65} />
      </mesh>

      <mesh position={[gateRightEdge + rightWallLen / 2, wallH / 2, bounds.maxZ]} castShadow receiveShadow>
        <boxGeometry args={[rightWallLen, wallH, 0.16]} />
        <meshStandardMaterial color="#9aa0a6" roughness={0.85} />
      </mesh>
      <mesh position={[gateRightEdge + rightWallLen / 2, wallH + 0.025, bounds.maxZ]} castShadow receiveShadow>
        <boxGeometry args={[rightWallLen + 0.04, 0.05, 0.2]} />
        <meshStandardMaterial color="#26292e" roughness={0.65} />
      </mesh>

      {/* Wrought-iron double gate */}
      <WroughtIronGate
        position={[gateCenterX, 0, bounds.maxZ]}
        width={gateWidth}
        height={wallH * 0.92}
      />

      {/* Modern 2-Story House Facade behind the courtyard */}
      <group position={[cx, 0, houseZ]}>
        {/* Entrance steps leading up to porch */}
        {[0, 1, 2, 3, 4].map((step) => (
          <mesh
            key={step}
            position={[0, 0.1 + step * 0.18, 0.35 - step * 0.28]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[2.1, 0.18, 0.32]} />
            <meshStandardMaterial color="#7b8086" roughness={0.85} />
          </mesh>
        ))}

        {/* Wooden porch deck */}
        <mesh position={[0, 0.96, -1.2]} castShadow receiveShadow>
          <boxGeometry args={[2.6, 0.12, 1.4]} />
          <meshStandardMaterial color="#8c5a32" roughness={0.72} />
        </mesh>

        {/* Porch canopy */}
        <mesh position={[0, 3.05, -1.0]} castShadow receiveShadow>
          <boxGeometry args={[2.8, 0.14, 1.5]} />
          <meshStandardMaterial color="#2c3036" roughness={0.55} />
        </mesh>

        {/* Main entry double door */}
        <mesh position={[0, 2.0, -1.78]} castShadow receiveShadow>
          <boxGeometry args={[1.6, 2.0, 0.12]} />
          <meshStandardMaterial color="#422618" roughness={0.6} />
        </mesh>
        {/* Warm entry sconces */}
        {[-1.05, 1.05].map((sx, idx) => (
          <mesh key={idx} position={[sx, 2.1, -1.72]}>
            <boxGeometry args={[0.1, 0.32, 0.08]} />
            <meshStandardMaterial
              color="#fff4d6"
              emissive="#ffcf70"
              emissiveIntensity={1.4}
              roughness={0.3}
            />
          </mesh>
        ))}

        {/* Left 2-story wing */}
        <mesh position={[-2.55, 1.4, -3.2]} castShadow receiveShadow>
          <boxGeometry args={[3.4, 2.8, 3.8]} />
          <meshStandardMaterial color="#7d8288" roughness={0.85} />
        </mesh>
        <mesh position={[-2.55, 4.1, -3.3]} castShadow receiveShadow>
          <boxGeometry args={[3.5, 2.6, 3.6]} />
          <meshStandardMaterial color="#dfd8c8" roughness={0.78} />
        </mesh>
        {/* Left wing windows */}
        <mesh position={[-2.55, 4.1, -1.48]}>
          <boxGeometry args={[1.6, 1.35, 0.08]} />
          <meshStandardMaterial color="#182026" roughness={0.2} metalness={0.6} />
        </mesh>
        <mesh position={[-2.55, 1.5, -1.28]}>
          <boxGeometry args={[1.4, 1.1, 0.08]} />
          <meshStandardMaterial color="#182026" roughness={0.2} metalness={0.6} />
        </mesh>
        {/* Left wing roof slab */}
        <mesh position={[-2.55, 5.48, -3.3]} castShadow receiveShadow>
          <boxGeometry args={[3.7, 0.18, 3.8]} />
          <meshStandardMaterial color="#6e7378" roughness={0.8} />
        </mesh>

        {/* Center upper volume */}
        <mesh position={[0, 3.9, -3.4]} castShadow receiveShadow>
          <boxGeometry args={[2.6, 2.5, 3.4]} />
          <meshStandardMaterial color="#dfd8c8" roughness={0.78} />
        </mesh>
        <mesh position={[0, 4.0, -1.68]}>
          <boxGeometry args={[1.25, 0.9, 0.08]} />
          <meshStandardMaterial color="#182026" roughness={0.2} metalness={0.6} />
        </mesh>

        {/* Right 2.5-story architectural tower */}
        <mesh position={[2.45, 3.25, -3.0]} castShadow receiveShadow>
          <boxGeometry args={[2.5, 6.5, 3.8]} />
          <meshStandardMaterial color="#e3dccb" roughness={0.76} />
        </mesh>
        {/* Tower roof cap */}
        <mesh position={[2.45, 6.58, -3.0]} castShadow receiveShadow>
          <boxGeometry args={[2.65, 0.18, 3.95]} />
          <meshStandardMaterial color="#6e7378" roughness={0.8} />
        </mesh>
        {/* Tall vertical slit window on tower */}
        <mesh position={[2.75, 4.1, -1.08]}>
          <boxGeometry args={[0.55, 3.6, 0.08]} />
          <meshStandardMaterial color="#142224" roughness={0.18} metalness={0.7} />
        </mesh>
        {/* Vertical dark louver fins */}
        {[3.2, 3.35, 3.5].map((fx, idx) => (
          <mesh key={idx} position={[fx, 4.1, -1.06]} castShadow>
            <boxGeometry args={[0.05, 3.6, 0.1]} />
            <meshStandardMaterial color="#2b241d" roughness={0.6} />
          </mesh>
        ))}
        {/* Smaller square window on tower */}
        <mesh position={[1.85, 3.6, -1.08]}>
          <boxGeometry args={[0.75, 0.75, 0.08]} />
          <meshStandardMaterial color="#182026" roughness={0.2} metalness={0.6} />
        </mesh>

        {/* Shrubs along house base */}
        <Shrub position={[-1.4, 0, -0.3]} scale={0.9} />
        <Shrub position={[1.4, 0, -0.3]} scale={0.95} />
        <Shrub position={[2.6, 0, -0.4]} scale={1.1} />
      </group>

      {/* Surrounding trees framing the property */}
      <Tree position={[bounds.minX - 2.6, -0.09, bounds.minZ - 1.5]} scale={1.15} />
      <Tree position={[bounds.minX - 3.2, -0.09, bounds.maxZ - 2.0]} scale={0.95} />
      <Tree position={[bounds.maxX + 2.8, -0.09, bounds.minZ - 0.8]} scale={1.2} />
      <Tree position={[bounds.maxX + 3.4, -0.09, bounds.maxZ - 1.5]} scale={1.0} />
      <Tree position={[cx - 4.5, -0.09, bounds.minZ - 8.5]} scale={1.3} />
      <Tree position={[cx + 4.8, -0.09, bounds.minZ - 9.0]} scale={1.25} />
    </group>
  );
}

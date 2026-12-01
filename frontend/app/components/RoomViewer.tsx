'use client';

import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, Html, OrbitControls, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import { Space } from '../../lib/api';

type Point = [number, number, number];
type RoomKind = 'boardroom' | 'studio' | 'pods' | 'atlas';
type SeatProps = { position: Point; label: string; selected: boolean; onSelect: () => void; rotation?: number };

function Seat({ position, label, selected, onSelect, rotation = 0 }: SeatProps) {
  const [hovered, setHovered] = useState(false);
  const chairColor = selected ? '#73d8d1' : hovered ? '#ead9ad' : '#d5cec2';
  return <group position={position} rotation={[0, rotation, 0]} onClick={(event) => { event.stopPropagation(); onSelect(); }} onPointerOver={() => setHovered(true)} onPointerOut={() => setHovered(false)}>
    <RoundedBox castShadow position={[0, .53, 0]} args={[.82, .16, .78]} radius={.08} smoothness={4}><meshStandardMaterial color={chairColor} roughness={.72} /></RoundedBox>
    <RoundedBox castShadow position={[0, .98, -.3]} args={[.78, .86, .14]} radius={.08} smoothness={4}><meshStandardMaterial color={chairColor} roughness={.72} /></RoundedBox>
    {([[-.27, .25, -.25], [.27, .25, -.25], [-.27, .25, .25], [.27, .25, .25]] as Point[]).map((leg, index) => <mesh key={index} castShadow position={leg}><boxGeometry args={[.055, .5, .055]} /><meshStandardMaterial color="#5b4638" metalness={.25} roughness={.55} /></mesh>)}
    {([-1, 1] as const).map((side) => <group key={side} position={[side * .42, .78, -.02]}>
      <mesh position={[0, .12, 0]}><boxGeometry args={[.055, .32, .055]} /><meshStandardMaterial color="#5b4638" metalness={.25} roughness={.55} /></mesh>
      <RoundedBox position={[0, .29, 0]} args={[.12, .055, .5]} radius={.025} smoothness={3}><meshStandardMaterial color="#765a45" /></RoundedBox>
    </group>)}
    {(hovered || selected) && <Html position={[0, 1.3, 0]} center><div className="scene-label">{label}<small>{selected ? 'Selected' : 'Available'}</small></div></Html>}
  </group>;
}

function RoomShell({ floor = '#10283c', wall = '#173a52' }: { floor?: string; wall?: string }) {
  return <>
    <ambientLight intensity={1.4} />
    <directionalLight position={[3, 7, 4]} intensity={3} castShadow color="#fff0d4" />
    <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[12, 9]} /><meshStandardMaterial color={floor} /></mesh>
    <mesh position={[0, 2.5, -3]}><boxGeometry args={[10, 5, .15]} /><meshStandardMaterial color={wall} /></mesh>
  </>;
}

function WallScreen({ position = [0, 1.8, -2.9] as Point, color = '#235b68', width = 4.6 }: { position?: Point; color?: string; width?: number }) {
  return <mesh position={position}><boxGeometry args={[width, 2.2, .05]} /><meshStandardMaterial color={color} metalness={.2} roughness={.3} /></mesh>;
}

function Table({ position = [0, .95, 0] as Point, size = [5, .22, 2.4] as Point, color = '#31556a', round = false }: { position?: Point; size?: Point; color?: string; round?: boolean }) {
  return <mesh position={position} castShadow>
    {round ? <cylinderGeometry args={[size[0] / 2, size[0] / 2, size[1], 32]} /> : <boxGeometry args={size} />}
    <meshStandardMaterial color={color} />
  </mesh>;
}

function Plant({ position = [-4, 0, -2.7] as Point, scale = 1 }: { position?: Point; scale?: number }) {
  return <group position={position} scale={scale}>
    <mesh castShadow position={[0, .35, 0]}><cylinderGeometry args={[.42, .52, .7, 12]} /><meshStandardMaterial color="#a56f4d" roughness={.8} /></mesh>
    <mesh castShadow position={[0, 1.2, 0]}><cylinderGeometry args={[.13, .2, 1.2, 8]} /><meshStandardMaterial color="#5a422f" /></mesh>
    <mesh castShadow position={[0, 2.05, 0]}><icosahedronGeometry args={[.72, 1]} /><meshStandardMaterial color="#3f7048" roughness={.9} /></mesh>
    <mesh castShadow position={[-.45, 1.85, .08]}><icosahedronGeometry args={[.46, 1]} /><meshStandardMaterial color="#56865a" roughness={.9} /></mesh>
    <mesh castShadow position={[.42, 1.86, -.08]}><icosahedronGeometry args={[.48, 1]} /><meshStandardMaterial color="#315d3d" roughness={.9} /></mesh>
  </group>;
}

function Laptop({ position, rotation = 0 }: { position: Point; rotation?: number }) {
  return <group position={position} rotation={[0, rotation, 0]}>
    <mesh castShadow position={[0, .04, 0]}><boxGeometry args={[.82, .07, .58]} /><meshStandardMaterial color="#202b37" metalness={.65} roughness={.3} /></mesh>
    <mesh castShadow position={[0, .32, -.25]} rotation={[-.16, 0, 0]}><boxGeometry args={[.82, .55, .06]} /><meshStandardMaterial color="#182432" metalness={.5} roughness={.25} /></mesh>
    <mesh position={[0, .32, -.285]} rotation={[-.16, 0, 0]}><planeGeometry args={[.64, .38]} /><meshStandardMaterial color="#55cbd0" emissive="#164b55" emissiveIntensity={.4} /></mesh>
  </group>;
}

function Mug({ position }: { position: Point }) {
  return <group position={position}>
    <mesh castShadow><cylinderGeometry args={[.12, .1, .18, 16]} /><meshStandardMaterial color="#e7d5bc" /></mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]} position={[.12, 0, 0]}><torusGeometry args={[.07, .025, 8, 16]} /><meshStandardMaterial color="#e7d5bc" /></mesh>
  </group>;
}

function Whiteboard({ position = [3.45, 1.75, -2.86] as Point }: { position?: Point }) {
  return <group position={position}>
    <mesh castShadow><boxGeometry args={[1.65, 1.35, .08]} /><meshStandardMaterial color="#eef5f2" roughness={.65} /></mesh>
    <mesh position={[0, 0, .05]}><boxGeometry args={[1.45, 1.15, .02]} /><meshStandardMaterial color="#d8eee9" /></mesh>
    <mesh position={[-.35, .25, .07]}><boxGeometry args={[.5, .035, .02]} /><meshStandardMaterial color="#4caab0" /></mesh>
    <mesh position={[.15, 0, .07]} rotation={[0, 0, -.3]}><boxGeometry args={[.65, .035, .02]} /><meshStandardMaterial color="#a994ff" /></mesh>
    <mesh position={[.25, -.3, .07]} rotation={[0, 0, .2]}><boxGeometry args={[.35, .035, .02]} /><meshStandardMaterial color="#df8e83" /></mesh>
    <mesh position={[0, -.76, .02]}><boxGeometry args={[1.2, .06, .12]} /><meshStandardMaterial color="#657b87" /></mesh>
  </group>;
}

function Door({ position = [4.82, 1.5, -1.25] as Point }: { position?: Point }) {
  return <group position={position} rotation={[0, Math.PI / 2, 0]}>
    <mesh castShadow><boxGeometry args={[1.65, 3, .12]} /><meshStandardMaterial color="#704f4b" /></mesh>
    <mesh position={[0, .25, .08]}><boxGeometry args={[1.05, 1.55, .03]} /><meshStandardMaterial color="#315d6d" transparent opacity={.8} /></mesh>
    <mesh position={[.55, 0, .12]}><sphereGeometry args={[.07, 12, 12]} /><meshStandardMaterial color="#dfc78b" metalness={.7} /></mesh>
  </group>;
}

function Window({ position = [-3.6, 2.1, -2.88] as Point }: { position?: Point }) {
  return <group position={position}>
    <mesh><boxGeometry args={[1.8, 1.55, .05]} /><meshStandardMaterial color="#9de0e4" transparent opacity={.72} /></mesh>
    <mesh position={[0, 0, .04]}><boxGeometry args={[.08, 1.55, .08]} /><meshStandardMaterial color="#30495a" /></mesh>
    <mesh position={[0, 0, .04]}><boxGeometry args={[1.8, .08, .08]} /><meshStandardMaterial color="#30495a" /></mesh>
  </group>;
}

function CeilingLight({ position }: { position: Point }) {
  return <group position={position}>
    <mesh><boxGeometry args={[1.3, .08, .35]} /><meshStandardMaterial color="#fff1cf" emissive="#ffd889" emissiveIntensity={.7} /></mesh>
    <pointLight color="#ffd8a1" intensity={1.2} distance={5} />
  </group>;
}

type SceneSeat = { label: string; position: Point; rotation: number };
type SceneProps = { seats: SceneSeat[]; selectedSeat: string | null; onSelectSeat: (label: string) => void };

function SceneSeats({ positions, seats, selectedSeat, onSelectSeat }: { positions: Point[]; seats: SceneSeat[]; selectedSeat: string | null; onSelectSeat: (label: string) => void }) {
  return <>{positions.map((position, index) => { const seat = seats[index]; return seat ? <Seat key={seat.label} position={position} rotation={seat.rotation} label={seat.label} selected={selectedSeat === seat.label} onSelect={() => onSelectSeat(seat.label)} /> : null; })}</>;
}

function chairRotation([x, , z]: Point) {
  if (Math.abs(z) >= Math.abs(x)) return z < 0 ? 0 : Math.PI;
  return x < 0 ? Math.PI / 2 : -Math.PI / 2;
}

function BoardroomScene({ seats, selectedSeat, onSelectSeat }: SceneProps) {
  const positions: Point[] = [[-2.4, 0, -1.5], [-.8, 0, -1.5], [.8, 0, -1.5], [2.4, 0, -1.5], [-2.4, 0, 1.5], [-.8, 0, 1.5], [.8, 0, 1.5], [2.4, 0, 1.5]];
  return <>
    <RoomShell floor="#765b4a" wall="#c9bdab" />
    <mesh position={[-4.95, 2.5, 0]}><boxGeometry args={[.12, 5, 6]} /><meshStandardMaterial color="#b9aa96" /></mesh>
    <mesh position={[0, .18, -2.9]}><boxGeometry args={[9.7, .12, .08]} /><meshStandardMaterial color="#806e5b" /></mesh>
    <mesh receiveShadow position={[0, .025, .15]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[7.6, 4.7]} /><meshStandardMaterial color="#a67d68" roughness={1} /></mesh>
    <WallScreen position={[0, 2.05, -2.88]} color="#173743" width={3.3} />
    <mesh position={[0, 2.05, -2.84]}><boxGeometry args={[3.05, 1.75, .05]} /><meshStandardMaterial color="#1e6570" emissive="#0c2930" emissiveIntensity={.25} /></mesh>
    <Whiteboard />
    <Window position={[-3.35, 2.15, -2.87]} />
    <Door position={[-4.87, 1.5, 1.25]} />
    <Table position={[0, .98, .1]} size={[5.7, .24, 2.25]} color="#76503b" />
    {([[-2.15, .45, -.65], [2.15, .45, -.65], [-2.15, .45, .85], [2.15, .45, .85]] as Point[]).map((position, index) => <mesh key={index} position={position} castShadow><boxGeometry args={[.18, .9, .18]} /><meshStandardMaterial color="#213747" /></mesh>)}
    <Laptop position={[-1.3, 1.13, -.35]} rotation={-.18} />
    <Laptop position={[1.25, 1.13, .45]} rotation={Math.PI - .18} />
    <Mug position={[2.05, 1.15, -.35]} />
    <Mug position={[-2.05, 1.15, .45]} />
    <mesh position={[0, 1.14, .1]}><cylinderGeometry args={[.28, .28, .08, 24]} /><meshStandardMaterial color="#273643" /></mesh>
    <mesh position={[0, 1.2, .1]}><cylinderGeometry args={[.15, .15, .12, 24]} /><meshStandardMaterial color="#7be4e0" emissive="#194e53" emissiveIntensity={.5} /></mesh>
    <SceneSeats positions={positions} seats={seats} selectedSeat={selectedSeat} onSelectSeat={onSelectSeat} />
    <Plant position={[-4.1, 0, 1.9]} scale={.75} />
    <CeilingLight position={[-1.7, 4.25, -.2]} />
    <CeilingLight position={[1.7, 4.25, -.2]} />
    <pointLight position={[0, 3.8, 2.5]} color="#ffd6a1" intensity={2.2} distance={8} />
  </>;
}

function StudioScene({ seats, selectedSeat, onSelectSeat }: SceneProps) {
  const positions: Point[] = [[-2.25, 0, -1.3], [-2.25, 0, 1.3], [2.25, 0, -1.3], [2.25, 0, 1.3], [0, 0, -2.35], [0, 0, 2.35]];
  return <>
    <RoomShell floor="#153044" wall="#1d4151" />
    <WallScreen position={[0, 1.8, -2.9]} color="#267381" width={3.6} />
    <mesh position={[3.4, 1.55, -2.8]}><boxGeometry args={[1.1, 2.1, .08]} /><meshStandardMaterial color="#c76c9b" /></mesh>
    <Table position={[0, .9, .1]} size={[3.2, .2, 4.3]} color="#3d6575" />
    <mesh position={[0, 2.15, .1]}><boxGeometry args={[2.4, .08, .08]} /><meshStandardMaterial color="#b8ee9e" /></mesh>
    <SceneSeats positions={positions} seats={seats} selectedSeat={selectedSeat} onSelectSeat={onSelectSeat} />
    <Plant position={[-4, 0, -2.6]} scale={.75} />
  </>;
}

function PodsScene({ seats, selectedSeat, onSelectSeat }: SceneProps) {
  const positions: Point[] = [[0, 0, 1.7]];
  return <>
    <RoomShell floor="#102d39" wall="#164556" />
    <mesh position={[0, .9, 0]} castShadow><boxGeometry args={[2.8, .18, 2]} /><meshStandardMaterial color="#4f7a82" /></mesh>
    <mesh position={[0, 1.8, -1]}><boxGeometry args={[2.3, 1.45, .12]} /><meshStandardMaterial color="#2a6674" /></mesh>
    <mesh position={[0, 1.9, -.9]}><boxGeometry args={[1.25, .75, .06]} /><meshStandardMaterial color="#9bd8d1" /></mesh>
    <mesh position={[-1.7, 1.1, 0]}><cylinderGeometry args={[.12, .16, 1.5, 12]} /><meshStandardMaterial color="#e0b278" /></mesh>
    <mesh position={[-1.7, 1.9, 0]}><sphereGeometry args={[.45, 10, 10]} /><meshStandardMaterial color="#8fc999" /></mesh>
    <SceneSeats positions={positions} seats={seats} selectedSeat={selectedSeat} onSelectSeat={onSelectSeat} />
    <mesh position={[2.7, 1.2, -1.4]}><boxGeometry args={[.08, 2.2, 2.8]} /><meshStandardMaterial color="#315b6e" transparent opacity={.72} /></mesh>
  </>;
}

function AtlasScene({ seats, selectedSeat, onSelectSeat }: SceneProps) {
  const positions: Point[] = [[0, 0, -2.5], [2.1, 0, -1.2], [2.1, 0, 1.2], [0, 0, 2.5], [-2.1, 0, 1.2], [-2.1, 0, -1.2]];
  return <>
    <RoomShell floor="#1c2d42" wall="#273a55" />
    <WallScreen position={[0, 1.8, -2.9]} color="#4c558b" width={3.8} />
    <Table position={[0, .95, 0]} size={[4.2, .22, 4.2]} color="#59617d" round />
    <mesh position={[0, 1.18, 0]}><cylinderGeometry args={[.42, .42, .18, 24]} /><meshStandardMaterial color="#7be4e0" /></mesh>
    <SceneSeats positions={positions} seats={seats} selectedSeat={selectedSeat} onSelectSeat={onSelectSeat} />
    <Plant position={[3.7, 0, -2.6]} scale={.7} />
  </>;
}

function sceneKind(space: Space): RoomKind {
  const value = `${space.layout?.type || ''} ${space.name} ${space.type}`.toLowerCase();
  if (value.includes('studio') || value.includes('creative')) return 'studio';
  if (value.includes('pod') || value.includes('focus') || value.includes('cowork')) return 'pods';
  if (value.includes('atlas')) return 'atlas';
  return 'boardroom';
}

function Scene({ space, selectedSeat, onSelectSeat }: { space: Space; selectedSeat: string | null; onSelectSeat: (label: string) => void }) {
  const kind = sceneKind(space);
  const positionsByKind: Record<RoomKind, Point[]> = {
    boardroom: [[-2.4, 0, -1.5], [-.8, 0, -1.5], [.8, 0, -1.5], [2.4, 0, -1.5], [-2.4, 0, 1.5], [-.8, 0, 1.5], [.8, 0, 1.5], [2.4, 0, 1.5]],
    studio: [[-2.25, 0, -1.3], [-2.25, 0, 1.3], [2.25, 0, -1.3], [2.25, 0, 1.3], [0, 0, -2.35], [0, 0, 2.35]],
    pods: [[0, 0, 1.7]],
    atlas: [[0, 0, -2.5], [2.1, 0, -1.2], [2.1, 0, 1.2], [0, 0, 2.5], [-2.1, 0, 1.2], [-2.1, 0, -1.2]],
  };
  const labels = space.seats?.map((seat) => seat.label) || [];
  const count = Math.max(labels.length, kind === 'pods' ? 1 : Math.min(space.capacity, positionsByKind[kind].length));
  const prefix = kind === 'pods' ? 'P' : 'A';
  const seats = positionsByKind[kind].slice(0, count).map((position, index) => ({ label: labels[index] || `${prefix}-${String(index + 1).padStart(2, '0')}`, position, rotation: chairRotation(position) }));
  if (kind === 'studio') return <StudioScene seats={seats} selectedSeat={selectedSeat} onSelectSeat={onSelectSeat} />;
  if (kind === 'pods') return <PodsScene seats={seats} selectedSeat={selectedSeat} onSelectSeat={onSelectSeat} />;
  if (kind === 'atlas') return <AtlasScene seats={seats} selectedSeat={selectedSeat} onSelectSeat={onSelectSeat} />;
  return <BoardroomScene seats={seats} selectedSeat={selectedSeat} onSelectSeat={onSelectSeat} />;
}

export default function RoomViewer({ space, selectedSeat, onSelectSeat }: { space: Space; selectedSeat: string | null; onSelectSeat: (label: string) => void }) {
  return <div className="viewer"><Canvas key={space.id} shadows camera={{ position: [8, 7, 10], fov: 38 }}><Scene space={space} selectedSeat={selectedSeat} onSelectSeat={onSelectSeat} /><OrbitControls enablePan={false} minDistance={6} maxDistance={18} target={[0, .8, 0]} /><Environment preset="city" /><ContactShadows position={[0, .01, 0]} opacity={.42} scale={12} blur={2.5} far={4} /></Canvas><div className="viewer-hint">Drag to rotate · Scroll to zoom</div></div>;
}

'use client';

import React, { useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid, Line, Html } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { V3, v3 } from '@/lib/math3d';
import { DualWheelResult, Hardpoints, KinematicsResult } from '@/lib/solver';
import { ContactPatchMarker, DetailedWheel } from './WheelMesh';

type Triple = [number, number, number];
const t3 = (x: number, y: number, z: number): Triple => Array.of(x, y, z) as Triple;
const toThree = (p: V3): Triple => t3(p.y / 100, p.z / 100, p.x / 100);

function LinkLine({
  start,
  end,
  color,
  width = 5,
  dashed = false,
}: {
  start: V3;
  end: V3;
  color: string;
  width?: number;
  dashed?: boolean;
}) {
  return (
    <Line
      points={Array.of(toThree(start), toThree(end))}
      color={color}
      lineWidth={width}
      dashed={dashed}
      dashSize={0.2}
      gapSize={0.15}
    />
  );
}

function JointDot({
  pos,
  color,
  label,
  showLabel = true,
  size = 0.13,
}: {
  pos: V3;
  color: string;
  label: string;
  showLabel?: boolean;
  size?: number;
}) {
  return (
    <group position={toThree(pos)}>
      <mesh>
        <sphereGeometry args={t3(size, 14, 14)} />
        <meshStandardMaterial color={color} />
      </mesh>
      {showLabel && (
        <Html distanceFactor={11} position={t3(0, 0.22, 0)}>
          <span className="px-1.5 py-0.5 text-[10px] font-mono bg-black/80 text-white rounded whitespace-nowrap pointer-events-none">
            {label}
          </span>
        </Html>
      )}
    </group>
  );
}

function SideAssembly({
  pts,
  res,
  sideSign,
  showLabels,
}: {
  pts: Hardpoints;
  res: KinematicsResult | null;
  sideSign: 1 | -1;
  showLabels: boolean;
}) {
  return (
    <group>
      {/* ロアアーム */}
      <LinkLine start={pts.L_F} end={pts.LBJ} color="#10b981" />
      <LinkLine start={pts.L_R} end={pts.LBJ} color="#10b981" />
      <LinkLine start={pts.L_F} end={pts.L_R} color="#065f46" width={3} />

      {/* アッパーアーム */}
      <LinkLine start={pts.U_F} end={pts.UBJ} color="#f59e0b" />
      <LinkLine start={pts.U_R} end={pts.UBJ} color="#f59e0b" />
      <LinkLine start={pts.U_F} end={pts.U_R} color="#78350f" width={3} />

      {/* キングピン & アップライト */}
      <LinkLine start={pts.LBJ} end={pts.UBJ} color="#ef4444" />
      <LinkLine start={pts.LBJ} end={pts.WC} color="#a855f7" width={3} />
      <LinkLine start={pts.UBJ} end={pts.WC} color="#a855f7" width={3} />
      <LinkLine start={pts.TR_Out} end={pts.LBJ} color="#a855f7" width={3} />

      {/* タイロッド */}
      <LinkLine start={pts.TR_In} end={pts.TR_Out} color="#38bdf8" width={4} />

      {/* ダンパー / プッシュロッド */}
      <LinkLine start={pts.D_Lower} end={pts.D_Upper} color="#e879f9" width={6} />

      {/* ピボット球体 */}
      <JointDot pos={pts.L_F} color="#10b981" label="L_F" showLabel={showLabels} />
      <JointDot pos={pts.L_R} color="#10b981" label="L_R" showLabel={showLabels} />
      <JointDot pos={pts.LBJ} color="#34d399" label="LBJ" showLabel={showLabels} />
      <JointDot pos={pts.U_F} color="#f59e0b" label="U_F" showLabel={showLabels} />
      <JointDot pos={pts.U_R} color="#f59e0b" label="U_R" showLabel={showLabels} />
      <JointDot pos={pts.UBJ} color="#fbbf24" label="UBJ" showLabel={showLabels} />
      <JointDot pos={pts.TR_In} color="#38bdf8" label="TR_In" showLabel={showLabels} />
      <JointDot pos={pts.TR_Out} color="#7dd3fc" label="TR_Out" showLabel={showLabels} />
      <JointDot pos={pts.D_Lower} color="#e879f9" label="D_Low" showLabel={showLabels} />
      <JointDot pos={pts.D_Upper} color="#d946ef" label="D_Up" showLabel={showLabels} />
      <JointDot pos={pts.WC} color="#f43f5e" label="WC" showLabel={showLabels} />

      {/* タイヤ接地点マーカー＆立体ホイール */}
      {res && (
        <>
          <JointDot
            pos={res.contactPatch}
            color="#fb923c"
            label={`CP (Z:${res.contactPatch.z.toFixed(0)}mm)`}
            showLabel={showLabels}
            size={0.11}
          />
          <ContactPatchMarker cp={res.contactPatch} toeDeg={res.toeDeg} sideSign={sideSign} />
          <DetailedWheel
            wc={pts.WC}
            camberDeg={res.camberDeg}
            toeDeg={res.toeDeg}
            sideSign={sideSign}
          />
        </>
      )}
    </group>
  );
}

export default function SuspensionViewer({
  mode,
  leftPts,
  singleResult,
  dualResult,
}: {
  mode: 'single' | 'dual';
  leftPts: Hardpoints;
  singleResult: KinematicsResult | null;
  dualResult: DualWheelResult | null;
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  const fitZoom = mode === 'dual' ? (isMobile ? 15 : 28) : (isMobile ? 24 : 42);
  const camPos = mode === 'dual' ? t3(0, 8, 30) : t3(18, 9, 18);
  const targetPos = mode === 'dual' ? t3(0, 2.5, 0) : t3(3.8, 2.8, 0);
  const camZoom = fitZoom;

  const setPresetView = (view: 'front' | 'rear' | 'side' | 'top' | 'iso') => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;
    const cx = mode === 'dual' ? 0 : 3.8;
    const currentIsMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    const currentFitZoom = mode === 'dual' ? (currentIsMobile ? 15 : 28) : (currentIsMobile ? 24 : 42);

    ctrl.target.set(cx, 2.5, 0);
    ctrl.object.up.set(0, 1, 0);
    ctrl.object.zoom = currentFitZoom;

    if (view === 'front') {
      ctrl.object.position.set(cx, 2.5, 35);
    } else if (view === 'rear') {
      ctrl.object.position.set(cx, 2.5, -35);
    } else if (view === 'side') {
      ctrl.object.position.set(cx + 35, 2.5, 0);
    } else if (view === 'top') {
      ctrl.object.up.set(0, 0, 1);
      ctrl.object.position.set(cx, 35, 0);
    } else if (view === 'iso') {
      ctrl.object.position.set(cx + 16, 12, 22);
    }

    ctrl.object.updateProjectionMatrix();
    ctrl.update();
  };

  const activeLeftPts = mode === 'dual' && dualResult ? dualResult.left.points : leftPts;
  const activeLeftRes = mode === 'dual' && dualResult ? dualResult.left : singleResult;

  const rcPoint: V3 | null =
    mode === 'dual' && dualResult
      ? v3(activeLeftPts.WC.x, dualResult.dynamicRcY, dualResult.dynamicRcZ)
      : singleResult
      ? v3(activeLeftPts.WC.x, 0, singleResult.rollCenterZ)
      : null;

  return (
    <div className="relative w-full h-full">
      {/* 右上：ワンクリック視点切替ボタン（スマホでは上部や折り返しでガイド文字と重ならないよう配置・サイズ調整） */}
      <div className="absolute top-2 right-2 md:top-3 md:right-3 z-10 flex flex-wrap justify-end gap-1 md:gap-1.5 bg-zinc-900/90 backdrop-blur p-1 md:p-1.5 rounded border border-zinc-800 max-w-[calc(100vw-1rem)] md:max-w-none">
        <button
          onClick={() => setPresetView('front')}
          className="px-2 py-0.5 md:px-2.5 md:py-1 text-[11px] md:text-xs bg-zinc-800 hover:bg-zinc-700 rounded text-zinc-200 transition"
        >
          正面視
        </button>
        <button
          onClick={() => setPresetView('rear')}
          className="px-2 py-0.5 md:px-2.5 md:py-1 text-[11px] md:text-xs bg-zinc-800 hover:bg-zinc-700 rounded text-zinc-200 transition"
        >
          後面視
        </button>
        <button
          onClick={() => setPresetView('side')}
          className="px-2 py-0.5 md:px-2.5 md:py-1 text-[11px] md:text-xs bg-zinc-800 hover:bg-zinc-700 rounded text-zinc-200 transition"
        >
          側面視
        </button>
        <button
          onClick={() => setPresetView('top')}
          className="px-2 py-0.5 md:px-2.5 md:py-1 text-[11px] md:text-xs bg-zinc-800 hover:bg-zinc-700 rounded text-zinc-200 transition"
        >
          上面視
        </button>
        <button
          onClick={() => setPresetView('iso')}
          className="px-2 py-0.5 md:px-2.5 md:py-1 text-[11px] md:text-xs bg-emerald-900/80 hover:bg-emerald-800 rounded text-emerald-200 transition"
        >
          斜め3D
        </button>
      </div>

      <Canvas orthographic camera={{ position: camPos, zoom: camZoom, near: -100, far: 200 }}>
        <color attach="background" args={Array.of('#09090b') as [string]} />
        <ambientLight intensity={1.0} />
        <directionalLight position={t3(10, 18, 12)} intensity={1.4} />

        {/* 不透明な仮想地面 (Z = 0) */}
        <mesh rotation={t3(-Math.PI / 2, 0, 0)} position={t3(0, -0.02, 0)}>
          <planeGeometry args={Array.of(40, 40) as [number, number]} />
          <meshStandardMaterial color="#121215" roughness={0.9} />
        </mesh>
        <Grid
          args={Array.of(40, 40) as [number, number]}
          position={t3(0, 0.001, 0)}
          cellSize={1}
          cellThickness={0.7}
          cellColor="#27272a"
          sectionSize={5}
          sectionThickness={1.2}
          sectionColor="#52525b"
          fadeDistance={50}
        />

        <SideAssembly pts={activeLeftPts} res={activeLeftRes} sideSign={1} showLabels={true} />

        {mode === 'dual' && dualResult && (
          <>
            <SideAssembly pts={dualResult.right.points} res={dualResult.right} sideSign={-1} showLabels={false} />
            <LinkLine start={dualResult.left.points.L_F} end={dualResult.right.points.L_F} color="#71717a" width={3} />
            <LinkLine start={dualResult.left.points.L_R} end={dualResult.right.points.L_R} color="#71717a" width={3} />
            <LinkLine start={dualResult.left.points.U_F} end={dualResult.right.points.U_F} color="#71717a" width={3} />
            <LinkLine start={dualResult.left.points.U_R} end={dualResult.right.points.U_R} color="#71717a" width={3} />
            <LinkLine start={dualResult.left.points.D_Upper} end={dualResult.right.points.D_Upper} color="#701a75" width={3} />
            {rcPoint && (
              <LinkLine start={dualResult.right.contactPatch} end={rcPoint} color="#ec4899" width={2} dashed />
            )}
          </>
        )}

        {activeLeftRes && rcPoint && (
          <>
            <JointDot
              pos={rcPoint}
              color="#ec4899"
              label={`RC (Y:${rcPoint.y.toFixed(0)}, Z:${rcPoint.z.toFixed(0)})`}
            />
            <LinkLine start={activeLeftRes.contactPatch} end={rcPoint} color="#ec4899" width={2} dashed />
          </>
        )}

        <OrbitControls ref={controlsRef} makeDefault target={targetPos} />
      </Canvas>
    </div>
  );
}

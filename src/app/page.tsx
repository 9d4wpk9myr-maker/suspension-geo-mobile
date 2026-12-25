'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { v3 } from '@/lib/math3d';
import {
  DEFAULT_VEHICLE,
  Hardpoints,
  solveByWheelTravelMm,
  VehicleParams,
} from '@/lib/solver';
import { solveDualWheelRoll, sweepSuspension } from '@/lib/rollSolver';
import SuspensionViewer from '@/components/SuspensionViewer';
import GeoCharts from '@/components/GeoCharts';
import SidebarPanel, { PresetItem } from '@/components/SidebarPanel';

const INITIAL_PRESETS: Record<string, PresetItem> = {
  sportscar: {
    label: 'FRスポーツカー標準',
    points: {
      L_F: v3(180, 320, 180),
      L_R: v3(-180, 320, 175),
      LBJ: v3(0, 680, 165),
      U_F: v3(140, 420, 460),
      U_R: v3(-140, 420, 455),
      UBJ: v3(-25, 630, 460),
      TR_In: v3(-120, 310, 220),
      TR_Out: v3(-135, 660, 215),
      WC: v3(0, 740, 310),
      D_Lower: v3(-20, 560, 180),
      D_Upper: v3(-35, 430, 560),
    },
  },
  formula: {
    label: 'フォーミュラ風',
    points: {
      L_F: v3(200, 220, 130),
      L_R: v3(-200, 220, 130),
      LBJ: v3(0, 640, 135),
      U_F: v3(160, 280, 370),
      U_R: v3(-160, 280, 365),
      UBJ: v3(-30, 595, 385),
      TR_In: v3(-110, 230, 165),
      TR_Out: v3(-125, 625, 165),
      WC: v3(0, 700, 270),
      D_Lower: v3(-15, 550, 145),
      D_Upper: v3(-25, 290, 440),
    },
  },
  lowdown: {
    label: 'ローダウン車高',
    points: {
      L_F: v3(180, 320, 135),
      L_R: v3(-180, 320, 130),
      LBJ: v3(0, 680, 165),
      U_F: v3(140, 420, 415),
      U_R: v3(-140, 420, 410),
      UBJ: v3(-25, 630, 460),
      TR_In: v3(-120, 310, 175),
      TR_Out: v3(-135, 660, 215),
      WC: v3(0, 740, 310),
      D_Lower: v3(-20, 560, 165),
      D_Upper: v3(-35, 430, 515),
    },
  },
};

export default function SuspensionGeoApp() {
  const [isMobile, setIsMobile] = useState<boolean>(false);
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);
  const [mobileTab, setMobileTab] = useState<'viewer' | 'sidebar' | 'charts'>('viewer');
  const [mode, setMode] = useState<'single' | 'dual'>('single');
  const [presets, setPresets] = useState<Record<string, PresetItem>>(INITIAL_PRESETS);
  const [selectedPresetKey, setSelectedPresetKey] = useState<string>('sportscar');
  const [hardpoints, setHardpoints] = useState<Hardpoints>(INITIAL_PRESETS.sportscar.points);
  const [vehicle, setVehicle] = useState<VehicleParams>(DEFAULT_VEHICLE);
  const [targetTravelMm, setTargetTravelMm] = useState<number>(0);
  const [rollDeg, setRollDeg] = useState<number>(0);
  const [heaveMm, setHeaveMm] = useState<number>(0);
  const [rackStrokeY, setRackStrokeY] = useState<number>(0);

  const handleSelectPreset = (key: string) => {
    setPresets((prev) => ({
      ...prev,
      [selectedPresetKey]: { ...prev[selectedPresetKey], points: hardpoints },
    }));
    setSelectedPresetKey(key);
    setHardpoints(presets[key].points);
    setTargetTravelMm(0);
    setRollDeg(0);
    setHeaveMm(0);
    setRackStrokeY(0);
  };

  const handleRenamePreset = (key: string, newLabel: string) => {
    setPresets((prev) => ({
      ...prev,
      [key]: { ...prev[key], label: newLabel },
    }));
  };

  const singleResult = useMemo(() => {
    return solveByWheelTravelMm(hardpoints, targetTravelMm, rackStrokeY, vehicle);
  }, [hardpoints, targetTravelMm, rackStrokeY, vehicle]);

  const activeTravelZ = singleResult ? singleResult.wheelTravelZ : 0;

  const dualResult = useMemo(() => {
    return solveDualWheelRoll(hardpoints, rollDeg, heaveMm, rackStrokeY, vehicle);
  }, [hardpoints, rollDeg, heaveMm, rackStrokeY, vehicle]);

  const sweepData = useMemo(() => {
    return sweepSuspension(hardpoints, rackStrokeY, vehicle, -12, 12, 49);
  }, [hardpoints, rackStrokeY, vehicle]);

  const sliderPanelContent = (
    <div className="bg-zinc-950/70 p-3 rounded-lg border border-zinc-800 space-y-3">
      {/* 解析モード切替 */}
      <div className="grid grid-cols-2 gap-1.5 bg-zinc-950 p-1 rounded-lg border border-zinc-800 mb-3">
        <button
          onClick={() => setMode('single')}
          className={`py-1.5 text-xs font-medium rounded transition ${
            mode === 'single' ? 'bg-emerald-600 text-white shadow' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          片輪ストローク解析
        </button>
        <button
          onClick={() => setMode('dual')}
          className={`py-1.5 text-xs font-medium rounded transition ${
            mode === 'dual' ? 'bg-pink-600 text-white shadow' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          両輪ロール解析
        </button>
      </div>

      {mode === 'single' ? (
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="font-medium text-zinc-300">ストローク量 (+バンプ/-リバウンド)</span>
            <span className="font-mono text-emerald-400">
              {targetTravelMm >= 0 ? '+' : ''}
              {targetTravelMm.toFixed(1)} mm
            </span>
          </div>
          <input
            type="range" min={-70} max={70} step={1} value={targetTravelMm}
            onChange={(e) => setTargetTravelMm(parseFloat(e.target.value))}
            className="w-full accent-emerald-500"
          />
        </div>
      ) : (
        <>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-medium text-zinc-300">車体ロール角 (+右旋回/左バンプ)</span>
              <span className="font-mono text-pink-400">{rollDeg.toFixed(1)} deg</span>
            </div>
            <input
              type="range" min={-6} max={6} step={0.1} value={rollDeg}
              onChange={(e) => setRollDeg(parseFloat(e.target.value))}
              className="w-full accent-pink-500"
            />
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-medium text-zinc-300">車高上下 / ヒーブ (+バンプ/-リバウンド)</span>
              <span className="font-mono text-amber-400">
                {heaveMm >= 0 ? '+' : ''}
                {heaveMm.toFixed(1)} mm
              </span>
            </div>
            <input
              type="range" min={-40} max={40} step={1} value={heaveMm}
              onChange={(e) => setHeaveMm(parseFloat(e.target.value))}
              className="w-full accent-amber-500"
            />
          </div>
        </>
      )}

      <div>
        <div className="flex justify-between text-xs mb-1">
          <span className="font-medium text-zinc-300">ステアラック移動量 (Y軸)</span>
          <span className="font-mono text-sky-400">{rackStrokeY.toFixed(1)} mm</span>
        </div>
        <input
          type="range" min={-60} max={60} step={0.5} value={rackStrokeY}
          onChange={(e) => setRackStrokeY(parseFloat(e.target.value))}
          className="w-full accent-sky-500"
        />
      </div>

      <button
        onClick={() => { setTargetTravelMm(0); setRollDeg(0); setHeaveMm(0); setRackStrokeY(0); }}
        className="w-full py-1 text-xs bg-zinc-800 hover:bg-zinc-700 rounded text-zinc-200 transition"
      >
        変位・ステアを0にリセット
      </button>
    </div>
  );

  return (
    <div className="h-[100dvh] flex flex-col overflow-hidden w-screen bg-zinc-950 text-zinc-100 font-sans">
      {isMobile ? (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden relative pb-14">
          <div className={`flex-1 flex flex-col min-h-0 ${mobileTab === 'viewer' ? 'flex' : 'hidden'}`}>
            <div className="h-[50dvh] relative flex-shrink-0">
              <SuspensionViewer
                mode={mode}
                leftPts={singleResult ? singleResult.points : hardpoints}
                singleResult={singleResult}
                dualResult={dualResult}
              />
            </div>
            <div className="flex-1 overflow-y-auto p-3 bg-zinc-900/95 border-t border-zinc-800 space-y-3 pb-24">
              {sliderPanelContent}
            </div>
          </div>

          <div className={`flex-1 flex flex-col min-h-0 overflow-y-auto ${mobileTab === 'charts' ? 'flex' : 'hidden'}`}>
            <GeoCharts
              sweepData={sweepData}
              currentTravelZ={activeTravelZ}
              rollDeg={mode === 'dual' ? rollDeg : 0}
              isMobile={true}
            />
          </div>

          <div className={`flex-1 flex flex-col min-h-0 overflow-y-auto pb-24 ${mobileTab === 'sidebar' ? 'flex' : 'hidden'}`}>
            <SidebarPanel
              mode={mode}
              setMode={setMode}
              presets={presets}
              selectedPresetKey={selectedPresetKey}
              onSelectPreset={handleSelectPreset}
              onRenamePreset={handleRenamePreset}
              hardpoints={hardpoints}
              setHardpoints={setHardpoints}
              vehicle={vehicle}
              setVehicle={setVehicle}
              targetTravelMm={targetTravelMm}
              setTargetTravelMm={setTargetTravelMm}
              rollDeg={rollDeg}
              setRollDeg={setRollDeg}
              heaveMm={heaveMm}
              setHeaveMm={setHeaveMm}
              rackStrokeY={rackStrokeY}
              setRackStrokeY={setRackStrokeY}
              singleResult={singleResult}
              dualResult={dualResult}
            />
          </div>
        </div>
      ) : (
        <div className="flex flex-row h-full w-full overflow-hidden">
          <div className="flex-shrink-0 bg-zinc-900/90 border-r border-zinc-800 flex flex-col overflow-y-auto">
            <SidebarPanel
              mode={mode}
              setMode={setMode}
              presets={presets}
              selectedPresetKey={selectedPresetKey}
              onSelectPreset={handleSelectPreset}
              onRenamePreset={handleRenamePreset}
              hardpoints={hardpoints}
              setHardpoints={setHardpoints}
              vehicle={vehicle}
              setVehicle={setVehicle}
              targetTravelMm={targetTravelMm}
              setTargetTravelMm={setTargetTravelMm}
              rollDeg={rollDeg}
              setRollDeg={setRollDeg}
              heaveMm={heaveMm}
              setHeaveMm={setHeaveMm}
              rackStrokeY={rackStrokeY}
              setRackStrokeY={setRackStrokeY}
              singleResult={singleResult}
              dualResult={dualResult}
            />
          </div>
          <div className="flex-1 flex flex-col min-w-0 min-h-0">
            <main className="flex-1 relative min-h-0 flex flex-col">
              <div className="absolute top-3 left-3 z-10 bg-zinc-900/80 backdrop-blur px-3 py-1.5 rounded border border-zinc-800 text-xs text-zinc-300 pointer-events-none">
                左ドラッグ: 回転 / 右ドラッグ: 平行移動 / ホイール: ズーム
              </div>
              <SuspensionViewer
                mode={mode}
                leftPts={singleResult ? singleResult.points : hardpoints}
                singleResult={singleResult}
                dualResult={dualResult}
              />
            </main>
            <div className="flex-1 flex flex-col min-h-0">
              <GeoCharts
                sweepData={sweepData}
                currentTravelZ={activeTravelZ}
                rollDeg={mode === 'dual' ? rollDeg : 0}
                isMobile={false}
              />
            </div>
          </div>
        </div>
      )}

      {/* スマホ用下部タブバー */}
      <nav aria-label="モバイルナビゲーション" className="md:hidden flex fixed bottom-0 left-0 right-0 h-14 bg-zinc-900 border-t border-zinc-800 flex-shrink-0 z-50">
        <button
          onClick={() => setMobileTab('viewer')}
          className={`flex-1 flex flex-col items-center justify-center text-xs font-medium transition ${
            mobileTab === 'viewer' ? 'text-emerald-400 bg-zinc-800/60' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <span className="text-base">🧊</span>
          <span>3Dビュー</span>
        </button>
        <button
          onClick={() => setMobileTab('sidebar')}
          className={`flex-1 flex flex-col items-center justify-center text-xs font-medium transition ${
            mobileTab === 'sidebar' ? 'text-emerald-400 bg-zinc-800/60' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <span className="text-base">⚙️</span>
          <span>諸元・座標</span>
        </button>
        <button
          onClick={() => setMobileTab('charts')}
          className={`flex-1 flex flex-col items-center justify-center text-xs font-medium transition ${
            mobileTab === 'charts' ? 'text-emerald-400 bg-zinc-800/60' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <span className="text-base">📈</span>
          <span>4連グラフ</span>
        </button>
      </nav>
    </div>
  );
}

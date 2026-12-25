'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { SweepPoint } from '@/lib/solver';

const Plot = dynamic(() => import('react-plotly.js'), { ssr: false });

function ChartBox({
  title,
  xData,
  yData,
  color,
  currentX,
  yData2,
  color2,
  name1,
  name2,
  headerAction,
}: {
  title: string;
  xData: Array<number>;
  yData: Array<number>;
  color: string;
  currentX: number;
  yData2?: Array<number>;
  color2?: string;
  name1?: string;
  name2?: string;
  headerAction?: React.ReactNode;
}) {
  const traces: Array<Record<string, unknown>> = Array.of({
    x: xData,
    y: yData,
    name: name1 ?? title,
    type: 'scatter' as const,
    mode: 'lines' as const,
    line: { color, width: 2.2 },
  });

  if (yData2 && color2) {
    traces.push({
      x: xData,
      y: yData2,
      name: name2 ?? '対地',
      type: 'scatter' as const,
      mode: 'lines' as const,
      line: { color: color2, width: 2.0, dash: 'dash' as const },
    });
  }

  return (
    <div className="relative bg-zinc-950 rounded border border-zinc-800 overflow-hidden h-[240px] min-h-[240px]">
      {headerAction && (
        <div className="absolute top-1.5 right-1.5 z-10">{headerAction}</div>
      )}
      <Plot
        data={traces}
        layout={{
          paper_bgcolor: 'rgba(0,0,0,0)',
          plot_bgcolor: 'rgba(24,24,27,0.8)',
          font: { color: '#a1a1aa', size: 9 },
          margin: { l: 38, r: 10, t: 28, b: 34 },
          height: 240,
          title: { text: title, font: { size: 10, color: '#e4e4e7' }, x: 0.42 },
          xaxis: {
            title: { text: '-リバウンド ← ΔZ (mm) → +バンプ', font: { size: 8.5, color: '#a1a1aa' } },
            gridcolor: '#27272a',
            zerolinecolor: '#52525b',
          },
          yaxis: { gridcolor: '#27272a', zerolinecolor: '#52525b' },
          shapes: Array.of({
            type: 'line' as const,
            x0: currentX,
            x1: currentX,
            y0: 0,
            y1: 1,
            yref: 'paper' as const,
            line: { color: '#f43f5e', width: 1.5, dash: 'dot' as const },
          }),
          showlegend: Boolean(yData2),
          legend: {
            x: 0.02,
            y: 0.98,
            bgcolor: 'rgba(9,9,11,0.75)',
            font: { size: 8.5, color: '#e4e4e7' },
          },
        }}
        config={{ displayModeBar: false, responsive: true }}
        style={{ width: '100%', height: '100%' }}
      />
    </div>
  );
}

export default function GeoCharts({
  sweepData,
  currentTravelZ,
  rollDeg = 0,
  isMobile = false,
}: {
  sweepData: Array<SweepPoint>;
  currentTravelZ: number;
  rollDeg?: number;
  isMobile?: boolean;
}) {
  const [showGroundCamber, setShowGroundCamber] = useState<boolean>(true);

  const travels = sweepData.map((d) => d.wheelTravelZ);
  const bodyCambers = sweepData.map((d) => d.camberDeg);
  const groundCambers = sweepData.map((d) => d.camberDeg + rollDeg);

  return (
    <div className={isMobile ? "flex flex-col gap-4 p-3 pb-24 overflow-y-auto h-full bg-zinc-900/95" : "grid grid-cols-1 md:grid-cols-4 gap-2 h-full overflow-y-auto md:overflow-y-visible md:h-52 bg-zinc-900/95 border-t border-zinc-800 p-2 pb-20 md:pb-2"}>
      <div className="h-[240px] min-h-[240px]">
        <ChartBox
          title="左輪 キャンバー (deg)"
          xData={travels}
          yData={bodyCambers}
          color="#10b981"
          name1="対ボディ"
          yData2={showGroundCamber ? groundCambers : undefined}
          color2="#fbbf24"
          name2="対地"
          currentX={currentTravelZ}
          headerAction={
            <button
              onClick={() => setShowGroundCamber((prev) => !prev)}
              className={`px-1.5 py-0.5 text-[10px] rounded border transition ${
                showGroundCamber
                  ? 'bg-amber-500/20 border-amber-400/70 text-amber-300'
                  : 'bg-zinc-900/90 border-zinc-700 text-zinc-400 hover:text-zinc-200'
              }`}
              title="対地キャンバー破線の表示切替"
            >
              対地: {showGroundCamber ? 'ON' : 'OFF'}
            </button>
          }
        />
      </div>
      <div className="h-[240px] min-h-[240px]">
        <ChartBox
          title="左輪 バンプステア (deg)"
          xData={travels}
          yData={sweepData.map((d) => d.toeDeg)}
          color="#38bdf8"
          currentX={currentTravelZ}
        />
      </div>
      <div className="h-[240px] min-h-[240px]">
        <ChartBox
          title="左輪 ロールセンター Z (mm)"
          xData={travels}
          yData={sweepData.map((d) => d.rollCenterZ)}
          color="#f59e0b"
          currentX={currentTravelZ}
        />
      </div>
      <div className="h-[240px] min-h-[240px]">
        <ChartBox
          title="左輪 レバー比 MR"
          xData={travels}
          yData={sweepData.map((d) => d.motionRatio)}
          color="#e879f9"
          currentX={currentTravelZ}
        />
      </div>
    </div>
  );
}

"use client";

import * as React from "react";
import { Gauge, Music2, Volume2, RotateCcw } from "lucide-react";
import { Slider } from "@/components/ui/slider";

export interface VoiceParams {
  rate: number;
  pitch: number;
  volume: number;
}

export const DEFAULT_PARAMS: VoiceParams = { rate: 1, pitch: 0, volume: 0 };

interface Props {
  params: VoiceParams;
  onChange: (p: VoiceParams) => void;
}

export function VoiceControls({ params, onChange }: Props) {
  const set = (patch: Partial<VoiceParams>) =>
    onChange({ ...params, ...patch });

  const isDefault =
    params.rate === 1 && params.pitch === 0 && params.volume === 0;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">音色微調</h3>
        <button
          onClick={() => onChange(DEFAULT_PARAMS)}
          disabled={isDefault}
          className="flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
        >
          <RotateCcw className="h-3 w-3" />
          重置
        </button>
      </div>

      <ControlRow
        icon={<Gauge className="h-4 w-4" />}
        label="語速"
        display={`${params.rate.toFixed(2)}x`}
        value={[params.rate]}
        min={0.5}
        max={2}
        step={0.05}
        onValueChange={([rate]) => set({ rate })}
      />
      <ControlRow
        icon={<Music2 className="h-4 w-4" />}
        label="音調"
        display={`${params.pitch > 0 ? "+" : ""}${params.pitch} Hz`}
        value={[params.pitch]}
        min={-50}
        max={50}
        step={1}
        onValueChange={([pitch]) => set({ pitch })}
      />
      <ControlRow
        icon={<Volume2 className="h-4 w-4" />}
        label="音量"
        display={`${params.volume > 0 ? "+" : ""}${params.volume}%`}
        value={[params.volume]}
        min={-50}
        max={50}
        step={1}
        onValueChange={([volume]) => set({ volume })}
      />
    </div>
  );
}

function ControlRow({
  icon,
  label,
  display,
  ...slider
}: {
  icon: React.ReactNode;
  label: string;
  display: string;
} & React.ComponentProps<typeof Slider>) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="text-primary">{icon}</span>
          {label}
        </span>
        <span className="rounded-md bg-surface-2 px-2 py-0.5 text-xs font-medium tabular-nums text-foreground">
          {display}
        </span>
      </div>
      <Slider {...slider} />
    </div>
  );
}

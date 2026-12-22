import React from 'react';
import { Volume2, VolumeX, Sun, Box, X, Home } from 'lucide-react';
import { GameSettings } from '../types/game';
import { BrassPin } from './DeskProps';

interface SettingsModalProps {
  open: boolean;
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onClose: () => void;
  onReturnTitle: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  onUpdateSettings,
  onClose,
  onReturnTitle,
}) => {
  if (!open) return null;

  const is3d = settings.view3dEnabled !== false;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#180E07]/64 px-4 py-6"
      onClick={onClose}
    >
      <div
        className="kal-paper-surface kal-paper-grain relative w-full max-w-[390px] rounded-[6px] border border-[#795B43]/40 p-6"
        style={{
          boxShadow: '0 24px 50px -12px rgba(10, 5, 2, 0.65)',
          transform: 'rotate(0.5deg)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <BrassPin color="brass" className="absolute -top-1.5 left-1/2 -translate-x-1/2" />

        <div className="flex items-center justify-between border-b border-[#243B62]/18 pb-3">
          <h2 id="settings-title" className="font-display text-xl font-bold text-[#243B62]">
            Desk Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="kal-focus -mr-1 flex h-9 w-9 items-center justify-center rounded-[4px] text-[#243B62]/70 hover:bg-[#243B62]/10 hover:text-[#243B62] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-3">
          <div className="rounded-[4px] border border-[#243B62]/22 bg-[#FFF9ED]/85 p-3">
            <div className="mb-2 flex items-baseline justify-between">
              <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[#243B62]">
                Difficulty Mode
              </span>
              <span className="font-mono-tabular text-[10px] text-[#243B62]/65">
                next new week only
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['normal', 'hard', 'nightmare'] as const).map((mode) => {
                const active = (settings.difficulty ?? 'hard') === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onUpdateSettings({ ...settings, difficulty: mode })}
                    className={`kal-focus h-9 rounded-[4px] border text-[11px] font-semibold uppercase tracking-[0.05em] transition-colors cursor-pointer ${
                      active
                        ? 'border-[#243B62] bg-[#243B62] text-[#FAF1DF]'
                        : 'border-[#243B62]/24 bg-[#FAF1DF] text-[#243B62] hover:bg-[#243B62]/10'
                    }`}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ ...settings, view3dEnabled: !is3d })
            }
            className="kal-btn-paper kal-focus flex w-full items-center justify-between rounded-[4px] px-4 py-3 text-left cursor-pointer"
          >
            <span className="flex items-center gap-3 text-sm font-medium text-[#243B62]">
              <Box className={`h-4 w-4 ${is3d ? 'text-[#7655A5]' : 'text-[#A5A29A]'}`} />
              3D Hostel Room
            </span>
            <span className="font-mono-tabular text-xs font-semibold text-[#243B62]/75">
              {is3d ? '3D ON' : 'CLASSIC 2D'}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled })
            }
            className="kal-btn-paper kal-focus flex w-full items-center justify-between rounded-[4px] px-4 py-3 text-left cursor-pointer"
          >
            <span className="flex items-center gap-3 text-sm font-medium text-[#243B62]">
              {settings.soundEnabled ? (
                <Volume2 className="h-4 w-4 text-[#71965B]" />
              ) : (
                <VolumeX className="h-4 w-4 text-[#A5A29A]" />
              )}
              Room Sound &amp; FX
            </span>
            <span className="font-mono-tabular text-xs font-semibold text-[#243B62]/75">
              {settings.soundEnabled ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ ...settings, sunlightEnabled: !settings.sunlightEnabled })
            }
            className="kal-btn-paper kal-focus flex w-full items-center justify-between rounded-[4px] px-4 py-3 text-left cursor-pointer"
          >
            <span className="flex items-center gap-3 text-sm font-medium text-[#243B62]">
              <Sun
                className={`h-4 w-4 ${
                  settings.sunlightEnabled ? 'text-[#F4A51C]' : 'text-[#A5A29A]'
                }`}
              />
              Afternoon Sunlight
            </span>
            <span className="font-mono-tabular text-xs font-semibold text-[#243B62]/75">
              {settings.sunlightEnabled ? 'DRIFT' : 'STILL'}
            </span>
          </button>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-dashed border-[#243B62]/20 pt-4">
          <button
            type="button"
            onClick={() => {
              onClose();
              onReturnTitle();
            }}
            className="kal-focus inline-flex min-h-[40px] items-center gap-2 rounded-[4px] px-2.5 text-xs font-semibold tracking-[0.06em] text-[#E65B62] hover:bg-[#E65B62]/10 whitespace-nowrap cursor-pointer"
          >
            <Home className="h-3.5 w-3.5" />
            <span>TITLE SCREEN</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="kal-btn-primary kal-focus min-h-[40px] rounded-[4px] px-5 py-2 text-xs font-semibold tracking-[0.06em] whitespace-nowrap cursor-pointer"
          >
            DONE
          </button>
        </div>
      </div>
    </div>
  );
};

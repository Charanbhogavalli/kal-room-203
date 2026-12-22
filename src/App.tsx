/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, Wallet, Smartphone, DoorOpen, ChevronDown, ChevronUp } from 'lucide-react';
import { DayRecord, DifficultyMode, FailureEvidence, GameSettings, PhoneStatus, ScreenView, WeekSaveState } from './types/game';
import { createFreshWeekSave, loadWeekSave, saveWeekState } from './utils/storage';
import { evaluateEnding } from './utils/endingEvaluator';
import { isDayRainy } from './data/difficultyData';
import { DeskEnvironment } from './components/DeskEnvironment';
import { Room3DCanvas } from './components/Room3DCanvas';
import { RoomCameraPreset, RoomPropAction, RoomSceneState } from './three/deskScene';
import { TitleScreen } from './components/TitleScreen';
import { GameScreen, RoomTelemetrySnapshot } from './components/GameScreen';
import { EndingTransition } from './components/EndingTransition';
import { EndingScreen } from './components/EndingScreen';
import { HowToPlayModal } from './components/HowToPlayModal';
import { SettingsModal } from './components/SettingsModal';
import { WeekReviewModal } from './components/WeekReviewModal';
import { ConfirmReplayModal } from './components/ConfirmReplayModal';
import {
  playDoorKnock,
  playLampClick,
  playNoteSnap,
  playPaperRustle,
  playPhoneBuzz,
  playSoftChime,
  playStampThunk,
  playWalletFlip,
} from './utils/sound';

export default function App() {
  const [weekSave, setWeekSave] = useState<WeekSaveState>(() => {
    const existing = loadWeekSave();
    return existing ?? createFreshWeekSave();
  });

  const [screen, setScreen] = useState<ScreenView>(() => {
    const existing = loadWeekSave();
    return existing && existing.status === 'completed' ? 'ending' : 'title';
  });

  const [howToPlayOpen, setHowToPlayOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [confirmReplayOpen, setConfirmReplayOpen] = useState(false);
  const [settings, setSettings] = useState<GameSettings>(() => ({
    soundEnabled: true,
    sunlightEnabled: true,
    view3dEnabled: true,
    difficulty: weekSave.difficulty ?? 'hard',
  }));

  const [roomInspectMode, setRoomInspectMode] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);
  const [inspectPreset, setInspectPreset] = useState<RoomCameraPreset>('desk');
  const [threadPulseNonce, setThreadPulseNonce] = useState(0);
  const [stampPulseNonce, setStampPulseNonce] = useState(0);
  const [propWhisper, setPropWhisper] = useState<string | null>(null);
  const [liveTelemetry, setLiveTelemetry] = useState<RoomTelemetrySnapshot | null>(null);

  const is3d = settings.view3dEnabled !== false;
  const activeDifficulty: DifficultyMode = weekSave.difficulty ?? settings.difficulty ?? 'hard';

  const updateSave = useCallback((next: WeekSaveState) => {
    setWeekSave(next);
    saveWeekState(next);
  }, []);

  const handleUpdateSettings = useCallback(
    (next: GameSettings) => {
      // Difficulty changes only apply to the next NEW week — never silently mutate an active or completed run
      setSettings(next);
    },
    []
  );

  const endingResult = useMemo(
    () =>
      evaluateEnding(weekSave.dayRecords, {
        phoneStatus: weekSave.phoneStatus,
        storyFlags: weekSave.storyFlags,
        dayChoices: weekSave.dayChoices,
        finalReadiness: weekSave.examReadiness,
        finalRaviTrust: weekSave.raviTrust,
        finalMeeraTrust: weekSave.meeraTrust,
        difficulty: activeDifficulty,
        debtRemaining: weekSave.debt ?? 0,
        debtSource: weekSave.debtSource ?? 'none',
        earlyFailure: weekSave.earlyFailure,
      }),
    [weekSave, activeDifficulty]
  );

  // Derive fallback room telemetry when GameScreen is not mounted (title / ending)
  const fallbackRoomStats = useMemo(() => {
    let examFeePaid = false;
    let examFeeAmount = 150;
    for (const rec of weekSave.dayRecords) {
      const fee = rec.completedTasks.find((t) => t.category === 'exam_fee');
      if (fee) {
        examFeePaid = true;
        examFeeAmount = fee.costValue || 150;
        break;
      }
    }
    const debt = weekSave.debt ?? 0;
    const isRaining = isDayRainy(weekSave.day) || Boolean(weekSave.isRaining);
    return {
      day: weekSave.day,
      money:
        weekSave.status === 'completed'
          ? endingResult.stats.finalMoneyRemaining
          : weekSave.carryBudget,
      energy: weekSave.energyCap,
      energyMax: weekSave.energyCap,
      readiness: weekSave.examReadiness,
      raviTrust: weekSave.raviTrust,
      meeraTrust: weekSave.meeraTrust,
      phoneStatus: weekSave.phoneStatus,
      deferredCount: weekSave.deferredIds.length,
      placedCellsCount: 0,
      examFeePaid,
      examFeeAmount,
      hasRaviDoorPacket:
        weekSave.day >= 5 &&
        (weekSave.storyFlags.includes('ravi_birthday_kept') || weekSave.raviTrust >= 2),
      hungry: Boolean(weekSave.hungry),
      isRaining,
      powerCut: Boolean(weekSave.hasPowerCut),
      debt,
      urgencyLevel: debt > 0 && weekSave.day >= 5 ? 0.55 : weekSave.hungry ? 0.3 : 0,
      hasDoorNote:
        weekSave.day === 5 &&
        !(weekSave.interruptionEventsSeen ?? []).includes('int_d5_door_note'),
    };
  }, [weekSave, endingResult.stats.finalMoneyRemaining]);

  const activeCameraPreset: RoomCameraPreset = useMemo(() => {
    if (screen === 'title') return 'title';
    if (screen === 'ending_transition' || screen === 'ending') return 'ending';
    return roomInspectMode ? inspectPreset : 'desk';
  }, [screen, roomInspectMode, inspectPreset]);

  const roomSceneState: RoomSceneState = useMemo(() => {
    const src = screen === 'game' && liveTelemetry ? liveTelemetry : fallbackRoomStats;
    return {
      mode: screen === 'title' ? 'title' : screen === 'game' ? 'game' : 'ending',
      day: src.day,
      money: src.money,
      energy: src.energy,
      energyMax: src.energyMax,
      readiness: src.readiness,
      raviTrust: src.raviTrust,
      meeraTrust: src.meeraTrust,
      phoneStatus: src.phoneStatus,
      deferredCount: src.deferredCount,
      placedCellsCount: src.placedCellsCount,
      examFeePaid: src.examFeePaid,
      examFeeAmount: src.examFeeAmount,
      hasRaviDoorPacket: src.hasRaviDoorPacket,
      sunlightEnabled: settings.sunlightEnabled,
      cameraPreset: activeCameraPreset,
      threadPulseNonce,
      stampPulseNonce,
      hungry: src.hungry,
      isRaining: src.isRaining,
      powerCut: src.powerCut,
      debt: src.debt,
      urgencyLevel: src.urgencyLevel,
      hasDoorNote: src.hasDoorNote,
    };
  }, [
    screen,
    liveTelemetry,
    fallbackRoomStats,
    settings.sunlightEnabled,
    activeCameraPreset,
    threadPulseNonce,
    stampPulseNonce,
  ]);

  const flashWhisper = useCallback((text: string) => {
    setPropWhisper(text);
  }, []);

  useEffect(() => {
    if (!propWhisper) return;
    const t = window.setTimeout(() => setPropWhisper(null), 2600);
    return () => window.clearTimeout(t);
  }, [propWhisper]);

  useEffect(() => {
    if (!roomInspectMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playPaperRustle(settings.soundEnabled);
        setRoomInspectMode(false);
        setInspectPreset('desk');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [roomInspectMode, settings.soundEnabled]);

  useEffect(() => {
    if (!is3d && roomInspectMode) {
      setRoomInspectMode(false);
      setInspectPreset('desk');
    }
  }, [is3d, roomInspectMode]);

  const handleRoomPropClick = useCallback(
    (action: RoomPropAction) => {
      if (action === 'lamp') {
        playLampClick(settings.soundEnabled);
        setSettings((prev) => ({ ...prev, sunlightEnabled: !prev.sunlightEnabled }));
        flashWhisper(settings.sunlightEnabled ? 'Dusk desk lamp on.' : 'Afternoon window light on.');
        return;
      }

      if (action === 'stamp') {
        playStampThunk(settings.soundEnabled);
        setStampPulseNonce((n) => n + 1);
        flashWhisper(
          roomSceneState.examFeePaid
            ? `Hall ticket stamped · PAID ₹${roomSceneState.examFeeAmount}.`
            : 'Exam fee stamp ready — pay on Day 6.'
        );
        return;
      }

      if (action === 'wallet') {
        playWalletFlip(settings.soundEnabled);
        if (screen === 'game') {
          setRoomInspectMode(true);
          setInspectPreset('wallet');
          if (weekSave.day >= 2 && !weekSave.foundHiddenNote) {
            playNoteSnap(settings.soundEnabled);
            updateSave({
              ...weekSave,
              carryBudget: weekSave.carryBudget + 50,
              foundHiddenNote: true,
              storyFlags: Array.from(new Set([...weekSave.storyFlags, 'hidden_note_found'])),
            });
            flashWhisper('Found a folded ₹50 tucked behind your student ID!');
            return;
          }
        }
        flashWhisper(`Wallet holds ₹${roomSceneState.money}.`);
        return;
      }

      if (action === 'phone') {
        playPhoneBuzz(settings.soundEnabled);
        if (screen === 'game') {
          setRoomInspectMode(true);
          setInspectPreset('phone');
        }
        flashWhisper(
          roomSceneState.phoneStatus === 'broken'
            ? 'Cracked glass — Wing 204 updates missed.'
            : 'Phone lit — Wing 204 messages active.'
        );
        return;
      }

      if (action === 'door') {
        playDoorKnock(settings.soundEnabled);
        if (screen === 'game') {
          setRoomInspectMode(true);
          setInspectPreset('door');
          if (weekSave.day >= 2 && !weekSave.foundHiddenNote) {
            playNoteSnap(settings.soundEnabled);
            updateSave({
              ...weekSave,
              carryBudget: weekSave.carryBudget + 50,
              foundHiddenNote: true,
              storyFlags: Array.from(new Set([...weekSave.storyFlags, 'hidden_note_found'])),
            });
            flashWhisper('Found a forgotten ₹50 note under the doorframe!');
            return;
          }
        }
        flashWhisper(
          roomSceneState.hasRaviDoorPacket
            ? 'Ravi left a revision packet by the door.'
            : roomSceneState.hasDoorNote
            ? 'A folded slip sits beneath the door…'
            : 'Hallway is quiet outside Room 203.'
        );
        return;
      }

      if (action === 'notebook') {
        playPaperRustle(settings.soundEnabled);
        setRoomInspectMode(false);
        setInspectPreset('desk');
      }
    },
    [
      settings.soundEnabled,
      settings.sunlightEnabled,
      screen,
      weekSave,
      updateSave,
      roomSceneState.money,
      roomSceneState.phoneStatus,
      roomSceneState.examFeePaid,
      roomSceneState.examFeeAmount,
      roomSceneState.hasRaviDoorPacket,
      roomSceneState.hasDoorNote,
      flashWhisper,
    ]
  );

  const hasSavedProgress = useMemo(() => {
    if (weekSave.status === 'completed') return 'completed' as const;
    if (
      weekSave.day > 1 ||
      weekSave.activeDayChoiceDone ||
      weekSave.placedTasks.length > 0 ||
      weekSave.deferredIds.length > 0 ||
      weekSave.refusedIds.length > 0 ||
      weekSave.dayRecords.length > 0
    ) {
      return 'in_progress' as const;
    }
    return 'none' as const;
  }, [weekSave]);

  const handlePrimaryFromTitle = () => {
    playSoftChime(settings.soundEnabled);
    setRoomInspectMode(false);
    setInspectPreset('desk');
    if (weekSave.status === 'completed') {
      setScreen('ending');
    } else {
      setScreen('game');
    }
  };

  const handleFinishWeek = (
    completedRecords: DayRecord[],
    finalMeta: {
      finalBudget: number;
      finalReadiness: number;
      finalRaviTrust: number;
      finalMeeraTrust: number;
      debtRemaining: number;
      debtSource: WeekSaveState['debtSource'];
      earlyFailure?: FailureEvidence;
      phoneStatus?: PhoneStatus;
    }
  ) => {
    const completedState: WeekSaveState = {
      ...weekSave,
      status: 'completed',
      difficulty: activeDifficulty,
      day: finalMeta.earlyFailure ? finalMeta.earlyFailure.failedOnDay : 7,
      carryBudget: finalMeta.finalBudget,
      examReadiness: finalMeta.finalReadiness,
      raviTrust: finalMeta.finalRaviTrust,
      meeraTrust: finalMeta.finalMeeraTrust,
      debt: finalMeta.debtRemaining,
      debtSource: finalMeta.debtSource,
      phoneStatus: finalMeta.phoneStatus ?? weekSave.phoneStatus,
      earlyFailure: finalMeta.earlyFailure,
      dayRecords: completedRecords,
      completedAt: new Date().toISOString(),
    };
    updateSave(completedState);
    setRoomInspectMode(false);
    setScreen('ending_transition');
  };

  const handleRequestReplay = () => {
    playPaperRustle(settings.soundEnabled);
    setConfirmReplayOpen(true);
  };

  const handleConfirmReplay = (chosenDifficulty?: DifficultyMode) => {
    const nextDiff = chosenDifficulty ?? settings.difficulty ?? activeDifficulty;
    const fresh = createFreshWeekSave(nextDiff);
    setSettings((prev) => ({ ...prev, difficulty: nextDiff }));
    updateSave(fresh);
    setLiveTelemetry(null);
    setConfirmReplayOpen(false);
    setReviewOpen(false);
    setRoomInspectMode(false);
    setInspectPreset('desk');
    playSoftChime(settings.soundEnabled);
    setScreen('game');
  };

  const handleReturnTitle = () => {
    playPaperRustle(settings.soundEnabled);
    setRoomInspectMode(false);
    setInspectPreset('desk');
    setScreen('title');
  };

  return (
    <>
      {is3d && (
        <Room3DCanvas sceneState={roomSceneState} onPropClick={handleRoomPropClick} />
      )}

      <DeskEnvironment sunlightEnabled={settings.sunlightEnabled} transparent={is3d}>
        {screen === 'title' && (
          <TitleScreen
            onStart={handlePrimaryFromTitle}
            onHowToPlay={() => {
              playPaperRustle(settings.soundEnabled);
              setHowToPlayOpen(true);
            }}
            savedRunStatus={hasSavedProgress}
            savedDay={weekSave.day}
            savedMoney={
              weekSave.status === 'completed'
                ? endingResult.stats.finalMoneyRemaining
                : weekSave.carryBudget
            }
            is3dBackdrop={is3d}
            onNewWeek={hasSavedProgress !== 'none' ? handleRequestReplay : undefined}
          />
        )}

        {screen === 'game' && (
          <GameScreen
            soundEnabled={settings.soundEnabled}
            difficulty={activeDifficulty}
            weekSave={weekSave}
            view3dEnabled={is3d}
            roomInspectMode={roomInspectMode}
            onToggleRoomView={() => {
              playPaperRustle(settings.soundEnabled);
              setInspectPreset('desk');
              setRoomInspectMode((v) => !v);
            }}
            onRoomTelemetry={setLiveTelemetry}
            onThreadPulse={() => setThreadPulseNonce((n) => n + 1)}
            onStampPulse={() => setStampPulseNonce((n) => n + 1)}
            onUpdateSave={updateSave}
            onFinishWeek={handleFinishWeek}
            onReturnTitle={handleReturnTitle}
            onOpenSettings={() => {
              playPaperRustle(settings.soundEnabled);
              setSettingsOpen(true);
            }}
          />
        )}

        {screen === 'ending_transition' && (
          <div className="pointer-events-auto">
            <EndingTransition
              dayRecords={weekSave.dayRecords}
              consequenceLinks={endingResult.stats.consequenceLinks}
              onComplete={() => setScreen('ending')}
            />
          </div>
        )}

        {screen === 'ending' && (
          <div className="pointer-events-auto">
            <EndingScreen
              ending={endingResult}
              dayRecords={weekSave.dayRecords}
              onPlayAgain={handleRequestReplay}
              onReviewWeek={() => {
                playPaperRustle(settings.soundEnabled);
                setReviewOpen(true);
              }}
              onBackToTitle={handleReturnTitle}
            />
          </div>
        )}

        {/* Collapsible bottom dock when inspecting Room 203 in 3D */}
        {is3d && screen === 'game' && roomInspectMode && (
          <div className="pointer-events-auto fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-2">
            {propWhisper && (
              <div
                role="status"
                aria-live="polite"
                className="rounded-[4px] border border-[#795B43]/50 bg-[#FAF1DF] px-3.5 py-1.5 font-display text-[13px] italic text-[#243B62]"
                style={{ boxShadow: 'var(--shadow-paper-slip)' }}
              >
                {propWhisper}
              </div>
            )}

            <div
              className="kal-paper-surface kal-paper-grain flex items-center gap-1 rounded-[5px] border border-[#795B43]/44 px-1.5 py-1"
              style={{
                boxShadow: '0 2px 0 rgba(121, 91, 67, 0.28), 0 12px 28px -8px rgba(10, 5, 2, 0.65)',
              }}
            >
              {dockOpen && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      playPaperRustle(settings.soundEnabled);
                      setInspectPreset('desk');
                    }}
                    className={`kal-focus flex h-10 items-center gap-1.5 rounded-[4px] px-2.5 text-[11px] font-semibold tracking-[0.04em] cursor-pointer ${
                      inspectPreset === 'desk'
                        ? 'bg-[#243B62] text-[#FAF1DF]'
                        : 'text-[#243B62] hover:bg-[#243B62]/10'
                    }`}
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Desk</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRoomPropClick('wallet')}
                    className={`kal-focus flex h-10 items-center gap-1.5 rounded-[4px] px-2.5 text-[11px] font-semibold tracking-[0.04em] cursor-pointer ${
                      inspectPreset === 'wallet'
                        ? 'bg-[#243B62] text-[#FAF1DF]'
                        : 'text-[#243B62] hover:bg-[#243B62]/10'
                    }`}
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Wallet</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRoomPropClick('phone')}
                    className={`kal-focus flex h-10 items-center gap-1.5 rounded-[4px] px-2.5 text-[11px] font-semibold tracking-[0.04em] cursor-pointer ${
                      inspectPreset === 'phone'
                        ? 'bg-[#243B62] text-[#FAF1DF]'
                        : 'text-[#243B62] hover:bg-[#243B62]/10'
                    }`}
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Phone</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRoomPropClick('door')}
                    className={`kal-focus flex h-10 items-center gap-1.5 rounded-[4px] px-2.5 text-[11px] font-semibold tracking-[0.04em] cursor-pointer ${
                      inspectPreset === 'door'
                        ? 'bg-[#243B62] text-[#FAF1DF]'
                        : 'text-[#243B62] hover:bg-[#243B62]/10'
                    }`}
                  >
                    <DoorOpen className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Door</span>
                  </button>

                  <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-[#243B62]/20" />
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  playPaperRustle(settings.soundEnabled);
                  setRoomInspectMode(false);
                  setInspectPreset('desk');
                }}
                className="kal-btn-primary kal-focus flex h-10 items-center gap-1.5 rounded-[4px] px-3 text-[11px] font-semibold tracking-[0.05em] whitespace-nowrap cursor-pointer"
              >
                <span>NOTEBOOK</span>
              </button>

              <button
                type="button"
                onClick={() => setDockOpen((o) => !o)}
                aria-label={dockOpen ? 'Collapse room controls' : 'Expand room controls'}
                className="kal-focus flex h-10 w-8 items-center justify-center rounded-[4px] text-[#243B62]/75 hover:bg-[#243B62]/10 cursor-pointer"
              >
                {dockOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
              </button>
            </div>
          </div>
        )}

        <HowToPlayModal
          open={howToPlayOpen}
          onClose={() => setHowToPlayOpen(false)}
          onStart={screen === 'title' ? handlePrimaryFromTitle : undefined}
        />

        <SettingsModal
          open={settingsOpen}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onClose={() => setSettingsOpen(false)}
          onReturnTitle={handleReturnTitle}
        />

        <WeekReviewModal
          open={reviewOpen}
          dayRecords={weekSave.dayRecords}
          onClose={() => setReviewOpen(false)}
        />

        <ConfirmReplayModal
          open={confirmReplayOpen}
          hasCompletedRun={weekSave.status === 'completed'}
          initialDifficulty={settings.difficulty ?? activeDifficulty}
          onCancel={() => setConfirmReplayOpen(false)}
          onConfirm={handleConfirmReplay}
        />
      </DeskEnvironment>
    </>
  );
}

import React, { useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { DayDecisionRecord, PhoneStatus, StoryChoice, StoryEvent } from '../types/game';
import { CHARACTER_META } from '../data/storyData';
import { CharacterPortrait } from './CharacterPortrait';
import { BrassPin } from './DeskProps';

interface StoryEventModalProps {
  open: boolean;
  event: StoryEvent;
  currentBudget: number;
  raviTrust: number;
  meeraTrust: number;
  phoneStatus: PhoneStatus;
  storyFlags: string[];
  existingDecision?: DayDecisionRecord;
  onChoose: (choice: StoryChoice) => void;
  onClose: () => void;
}

export const StoryEventModal: React.FC<StoryEventModalProps> = ({
  open,
  event,
  currentBudget,
  raviTrust,
  meeraTrust,
  phoneStatus,
  storyFlags,
  existingDecision,
  onChoose,
  onClose,
}) => {
  const [recentChoice, setRecentChoice] = useState<StoryChoice | null>(null);

  if (!open) return null;

  const speaker = CHARACTER_META[event.speaker];
  const dynamicNote = event.conditionalContext
    ? event.conditionalContext({ raviTrust, meeraTrust, phoneStatus, flags: storyFlags })
    : null;

  const handlePick = (choice: StoryChoice) => {
    setRecentChoice(choice);
    onChoose(choice);
  };

  const handleContinue = () => {
    setRecentChoice(null);
    onClose();
  };

  // Already decided earlier today (viewing note mid-day)
  if (existingDecision && !recentChoice) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="story-event-title"
        className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#180E07]/70 px-4 py-6"
        onClick={handleContinue}
      >
        <div
          className="kal-paper-surface kal-paper-grain relative w-full max-w-[460px] rounded-[6px] border border-[#795B43]/44 p-5 sm:p-7"
          style={{
            boxShadow: '0 26px 58px -12px rgba(10, 5, 2, 0.7)',
            transform: 'rotate(-0.4deg)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <BrassPin color="coral" className="absolute -top-1.5 left-1/2 -translate-x-1/2" />
          <div className="flex items-start justify-between border-b border-[#243B62]/18 pb-3">
            <div>
              <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.08em] text-[#C93D45]">
                {event.kicker} · Decided
              </p>
              <h2
                id="story-event-title"
                className="font-display mt-0.5 text-xl font-bold text-[#243B62]"
              >
                {event.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={handleContinue}
              aria-label="Close morning note"
              className="kal-focus -mr-1 -mt-1 flex h-10 w-10 items-center justify-center rounded-[4px] text-[#243B62]/70 hover:bg-[#243B62]/10 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-4 flex items-start gap-3.5">
            <CharacterPortrait character={event.speaker} size={46} />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#243B62]">
                {speaker.name} · <span className="font-normal text-[#243B62]/65">{speaker.role}</span>
              </p>
              <p className="font-display mt-1 text-[15px] italic leading-relaxed text-[#243B62]/88">
                {existingDecision.feedbackLine}
              </p>
            </div>
          </div>

          <p className="mt-4 border-t border-dashed border-[#243B62]/20 pt-3 text-xs text-[#243B62]/78">
            Your choice today: <strong className="text-[#243B62]">{existingDecision.choiceLabel}</strong>
          </p>

          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={handleContinue}
              className="kal-btn-primary kal-focus flex min-h-[44px] items-center gap-2 rounded-[4px] px-5 py-2 text-xs font-semibold tracking-[0.06em] cursor-pointer"
            >
              <span>BACK TO NOTEBOOK</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="story-event-title"
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#180E07]/74 px-3 py-5 sm:px-5"
    >
      <div
        className="kal-paper-surface kal-paper-grain relative w-full max-w-[500px] rounded-[6px] border border-[#795B43]/46 p-5 sm:p-7"
        style={{
          boxShadow: '0 28px 60px -12px rgba(10, 5, 2, 0.72)',
          transform: 'rotate(-0.4deg)',
        }}
      >
        <BrassPin color="coral" className="absolute -top-1.5 left-1/2 -translate-x-1/2" />

        {/* Header */}
        <div className="border-b border-[#243B62]/18 pb-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.08em] text-[#C93D45]">
              {event.kicker}
            </span>
            <span className="font-mono-tabular text-[11px] font-semibold text-[#243B62]/70">
              ₹{currentBudget} left
            </span>
          </div>
          <h2
            id="story-event-title"
            className="font-display mt-1 text-2xl font-bold leading-tight text-[#243B62]"
          >
            {event.title}
          </h2>
        </div>

        {/* Character Portrait + Dialogue */}
        <div className="mt-4 flex items-start gap-3.5">
          <CharacterPortrait character={event.speaker} size={50} />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[#243B62]">
              {speaker.name}
              <span className="ml-1.5 font-normal text-[#243B62]/65">· {speaker.role}</span>
            </p>
            <p className="font-display mt-1.5 text-[15.5px] italic leading-relaxed text-[#243B62]/90">
              {recentChoice ? recentChoice.feedbackLine : event.prompt}
            </p>
          </div>
        </div>

        {/* Dynamic Red-Thread Echo from earlier days */}
        {!recentChoice && dynamicNote && (
          <p className="mt-3.5 rounded-[4px] border border-dashed border-[#C93D45]/45 bg-[#E65B62]/8 px-3 py-2 text-[12px] leading-snug text-[#8C262C]">
            {dynamicNote}
          </p>
        )}

        {/* Branching Choices OR Post-Choice Continue */}
        {!recentChoice ? (
          <div className="mt-5 space-y-2.5">
            {event.choices.map((choice) => {
              const costOut = (choice.moneyDelta ?? 0) < 0 ? Math.abs(choice.moneyDelta!) : 0;
              const cannotAfford = costOut > currentBudget;
              return (
                <button
                  key={choice.id}
                  type="button"
                  disabled={cannotAfford}
                  onClick={() => handlePick(choice)}
                  className={`kal-btn-paper kal-focus flex w-full flex-col items-start gap-1 rounded-[4px] px-4 py-3 text-left ${
                    cannotAfford ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                  }`}
                >
                  <div className="flex w-full flex-wrap items-baseline justify-between gap-2">
                    <span className="text-sm font-bold text-[#243B62]">{choice.label}</span>
                    {choice.costBadge && (
                      <span
                        className={`font-mono-tabular text-[11px] font-semibold ${
                          (choice.moneyDelta ?? 0) > 0
                            ? 'text-[#51703E]'
                            : (choice.moneyDelta ?? 0) < 0
                            ? 'text-[#C93D45]'
                            : 'text-[#243B62]/75'
                        }`}
                      >
                        {choice.costBadge}
                      </span>
                    )}
                  </div>
                  <span className="text-[12px] leading-snug text-[#243B62]/76">
                    {cannotAfford
                      ? `Need ₹${costOut} in your wallet (you have ₹${currentBudget}).`
                      : choice.consequencePreview}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mt-5 flex flex-col items-stretch gap-3 border-t border-dashed border-[#243B62]/20 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <span className="font-mono-tabular text-[11.5px] font-semibold text-[#243B62]/75">
              {recentChoice.costBadge ?? 'Choice recorded'}
            </span>
            <button
              type="button"
              onClick={handleContinue}
              className="kal-btn-primary kal-focus flex min-h-[46px] items-center justify-center gap-2 rounded-[4px] px-5 py-2.5 text-xs font-semibold tracking-[0.06em] whitespace-nowrap cursor-pointer"
            >
              <span>ARRANGE TODAY’S PAGE</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import { RotateCcw, BookOpen, Home } from 'lucide-react';
import { ConsequenceLink, DayRecord, EndingResult } from '../types/game';
import { BrassPin } from './DeskProps';
import { CharacterPortrait } from './CharacterPortrait';
import { COLOR_STYLES } from './TaskBlock';

interface EndingScreenProps {
  ending: EndingResult;
  dayRecords: DayRecord[];
  onPlayAgain: () => void;
  onReviewWeek: () => void;
  onBackToTitle: () => void;
}

const OUTCOME_TEXT: Record<ConsequenceLink['outcome'], string> = {
  completed: 'Finished next day',
  postponed: 'Pushed again',
  refused: 'Ended up refused',
  unhandled: 'Left unfinished',
};

const EXAM_LABEL = {
  paid: 'Paid on time',
  refused: 'Refused',
  unpaid: 'Unpaid',
  not_encountered: 'Not yet reached',
} as const;

const RENT_LABEL = {
  paid: 'Settled',
  refused: 'Refused',
  unpaid: 'Unpaid',
  not_encountered: 'Not yet reached',
} as const;

export const EndingScreen: React.FC<EndingScreenProps> = ({
  ending,
  dayRecords,
  onPlayAgain,
  onReviewWeek,
  onBackToTitle,
}) => {
  const { stats } = ending;
  const accent = COLOR_STYLES[ending.accentColor];
  const [activeLinkId, setActiveLinkId] = useState<string | null>(
    stats.consequenceLinks[0]?.id ?? null
  );

  const sortedRecords = useMemo(
    () => [...dayRecords].sort((a, b) => a.day - b.day),
    [dayRecords]
  );

  const activeLink = useMemo(
    () => stats.consequenceLinks.find((l) => l.id === activeLinkId) ?? null,
    [stats.consequenceLinks, activeLinkId]
  );

  const selectedDayCards = useMemo(
    () =>
      Array.from({ length: 7 }).map(
        (_, idx) => sortedRecords.find((r) => r.day === idx + 1) ?? null
      ),
    [sortedRecords]
  );

  return (
    <div className="relative min-h-screen min-h-[100dvh] w-full px-3 py-6 sm:px-6 sm:py-10">
      <div aria-hidden="true" className="kal-ending-warmth pointer-events-none fixed inset-0 z-0" />

      <main className="kal-ending-reveal relative z-10 mx-auto w-full max-w-[980px]">
        <section
          aria-label="Week Ending Story"
          className="kal-notebook-shell kal-paper-surface kal-paper-grain relative overflow-hidden"
        >
          <div className="kal-notebook-spine absolute inset-y-0 left-0 w-4 sm:w-6" aria-hidden="true">
            <div className="absolute inset-y-6 right-1 border-r border-dashed border-[#F4D8AE]/30" />
          </div>

          <div className="relative py-7 pl-7 pr-5 sm:py-9 sm:pl-14 sm:pr-10">
            {/* Heading & Narrative */}
            <header className="border-b border-[#243B62]/20 pb-6 text-center sm:text-left">
              <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.14em] text-[#243B62]/65">
                {ending.isEarlyFailure && ending.failureEvidence
                  ? `Day 0${ending.failureEvidence.failedOnDay} Collapsed · ${stats.difficulty ? stats.difficulty.toUpperCase() : 'HARD'} · Run Ended Early`
                  : `Day 07 Closed · ${stats.difficulty ? stats.difficulty.toUpperCase() : 'HARD'} · Final Exam Evaluated`}
              </p>

              <h1 className="font-display mt-2 text-[clamp(2.5rem,7vw,4rem)] font-bold leading-[0.95] tracking-[-0.03em] text-[#243B62]">
                {ending.isEarlyFailure ? 'RUN ENDED.' : 'YOUR WEEK.'}
              </h1>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 sm:justify-start">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: accent.bg }}
                  aria-hidden="true"
                />
                <h2 className="font-display text-2xl font-bold text-[#243B62] sm:text-[1.7rem]">
                  {ending.title}
                </h2>
              </div>

              <p className="font-display mt-1 text-base italic text-[#243B62]/74">
                {ending.subtitle}
              </p>

              <p className="mt-4 max-w-[66ch] text-[15px] leading-relaxed text-[#243B62]/90">
                {ending.narrative}
              </p>
            </header>

            {/* EVIDENCE-BASED FAILURE & COST LEDGER */}
            {ending.failureEvidence && (
              <section
                aria-label="What Happened & Why"
                className="mt-6 rounded-[4px] border border-[#C93D45]/45 bg-[#FDF1EC] p-4 sm:p-5"
              >
                <p className="font-mono-tabular text-[10.5px] font-bold uppercase tracking-[0.09em] text-[#B8323A]">
                  {ending.isEarlyFailure ? 'Failure Evidence Ledger' : 'Where The Margin Broke'} · Day 0{ending.failureEvidence.failedOnDay}
                </p>

                <p className="mt-1.5 text-[14px] font-semibold text-[#243B62]">
                  {ending.failureEvidence.triggerDecision}
                </p>

                <p className="mt-1.5 text-[13px] leading-relaxed text-[#243B62]/85">
                  {ending.failureEvidence.whyUnrecoverable}
                </p>

                <div className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-1.5 border-y border-dashed border-[#C93D45]/30 py-2.5 font-mono-tabular text-[11.5px] text-[#243B62] sm:grid-cols-4">
                  <div>
                    <span className="text-[#243B62]/65">Cash </span>
                    <strong>₹{ending.failureEvidence.resourceSnapshot.money}</strong>
                  </div>
                  <div>
                    <span className="text-[#243B62]/65">Debt </span>
                    <strong className={ending.failureEvidence.resourceSnapshot.debt > 0 ? 'text-[#B8323A]' : ''}>
                      ₹{ending.failureEvidence.resourceSnapshot.debt}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#243B62]/65">Prep </span>
                    <strong>
                      {ending.failureEvidence.resourceSnapshot.readiness}%/{ending.failureEvidence.resourceSnapshot.targetReadiness}%
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#243B62]/65">Trust </span>
                    <strong>
                      R:{ending.failureEvidence.resourceSnapshot.raviTrust} · M:{ending.failureEvidence.resourceSnapshot.meeraTrust}
                    </strong>
                  </div>
                </div>

                {ending.failureEvidence.contributingDecisions.length > 0 && (
                  <div className="mt-3">
                    <p className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8C262C]">
                      Earlier Decisions That Contributed
                    </p>
                    <ul className="mt-1.5 space-y-1 text-[12.5px] text-[#243B62]/88">
                      {ending.failureEvidence.contributingDecisions.map((item) => (
                        <li key={item} className="flex gap-2">
                          <span aria-hidden="true" className="text-[#C93D45]">•</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <p className="mt-3 border-t border-dashed border-[#C93D45]/30 pt-2.5 text-[12.5px] text-[#243B62]/90">
                  <strong className="font-semibold text-[#51703E]">Alternative that could have prevented this:</strong>{' '}
                  {ending.failureEvidence.preventiveAlternative}
                </p>
              </section>
            )}

            {/* CHARACTER CLOSING VOICES */}
            <section aria-label="People Who Walked With You" className="mt-6">
              <h3 className="font-display text-lg font-bold text-[#243B62]">
                Who You Became To Them
              </h3>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {stats.characters.map((ch) => (
                  <div
                    key={ch.id}
                    className="flex items-start gap-3 rounded-[4px] border border-[#243B62]/18 bg-[#FFF9ED]/78 p-3.5"
                  >
                    <CharacterPortrait character={ch.id} size={46} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="font-display text-[15px] font-bold text-[#243B62]">
                          {ch.name}
                        </span>
                        <span
                          className={`font-mono-tabular text-[11px] font-semibold ${
                            ch.standing === 'Close' || ch.standing === 'Warm'
                              ? 'text-[#51703E]'
                              : ch.standing === 'Strained'
                              ? 'text-[#C93D45]'
                              : 'text-[#243B62]/65'
                          }`}
                        >
                          {ch.standing}
                        </span>
                      </div>
                      <p className="font-display mt-1 text-[13.5px] italic leading-snug text-[#243B62]/86">
                        {ch.closingLine}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* SEVEN-DAY CONSEQUENCE TIMELINE */}
            <section aria-label="Seven-Day Consequence Timeline" className="mt-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-xl font-bold text-[#243B62]">
                  Seven Days, Connected
                </h3>
                <span className="font-mono-tabular text-[11px] text-[#243B62]/65">
                  {stats.consequenceLinks.length > 0
                    ? `${stats.consequenceLinks.length} red-thread ${
                        stats.consequenceLinks.length === 1 ? 'link' : 'links'
                      }`
                    : 'No postponed threads'}
                </span>
              </div>

              <div className="relative mt-3 overflow-x-auto pb-2">
                <div className="relative min-w-[640px]">
                  {stats.consequenceLinks.length > 0 && (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 700 44"
                      className="pointer-events-none block h-11 w-full overflow-visible"
                    >
                      {stats.consequenceLinks.slice(0, 8).map((link, idx) => {
                        const x1 = 50 + (link.fromDay - 1) * 100;
                        const x2 = 50 + (link.toDay - 1) * 100;
                        const midX = (x1 + x2) / 2;
                        const arch = Math.max(8, 34 - (idx % 3) * 8);
                        const isActive = link.id === activeLinkId;
                        return (
                          <path
                            key={link.id}
                            d={`M ${x1} 40 Q ${midX} ${40 - arch} ${x2} 40`}
                            fill="none"
                            stroke={isActive ? '#C93D45' : 'rgba(201, 61, 69, 0.42)'}
                            strokeWidth={isActive ? 2.6 : 1.7}
                            strokeLinecap="round"
                          />
                        );
                      })}
                    </svg>
                  )}

                  <div className="grid grid-cols-7 gap-2.5">
                    {selectedDayCards.map((rec, idx) => {
                      const dayNum = idx + 1;
                      const isConnected = stats.consequenceLinks.some(
                        (l) => l.id === activeLinkId && (l.fromDay === dayNum || l.toDay === dayNum)
                      );
                      const maxE = rec?.energyMax ?? 4;
                      return (
                        <div
                          key={dayNum}
                          className={`relative rounded-[4px] border px-2.5 py-2.5 transition-colors ${
                            isConnected
                              ? 'border-[#C93D45] bg-[#FDF1EC]'
                              : 'border-[#243B62]/20 bg-[#FFF9ED]/78'
                          }`}
                        >
                          <BrassPin
                            color={rec && rec.deferredTasks.length > 0 ? 'coral' : 'brass'}
                            className="absolute -top-1.5 left-1/2 -translate-x-1/2 scale-[0.72]"
                          />
                          <div className="mt-1 flex items-baseline justify-between border-b border-dashed border-[#243B62]/18 pb-1">
                            <span className="font-mono-tabular text-[11px] font-semibold text-[#243B62]">
                              D0{dayNum}
                            </span>
                            <span className="font-mono-tabular text-[10px] text-[#243B62]/65">
                              {rec ? `₹${rec.endBudget}` : '—'}
                            </span>
                          </div>

                          <div className="mt-2 space-y-1 text-[10.5px] leading-tight">
                            <div className="flex items-center justify-between font-medium text-[#7655A5]">
                              <span>Prep</span>
                              <span className="font-mono-tabular">{rec ? `${rec.readinessAfter}%` : '—'}</span>
                            </div>
                            <div className="flex items-center justify-between font-medium text-[#51703E]">
                              <span>Done</span>
                              <span className="font-mono-tabular">{rec ? rec.completedTasks.length : 0}</span>
                            </div>
                            <div className="flex items-center justify-between font-medium text-[#C93D45]">
                              <span>Kal</span>
                              <span className="font-mono-tabular">{rec ? rec.deferredTasks.length : 0}</span>
                            </div>
                          </div>

                          <div
                            className="mt-2 flex items-center gap-[3px]"
                            title={rec ? `Energy left: ${rec.energyRemaining}/${maxE}` : 'No record'}
                          >
                            {Array.from({ length: maxE }).map((_, eIdx) => (
                              <span
                                key={eIdx}
                                className={`h-1.5 flex-1 rounded-[1px] ${
                                  rec && eIdx < rec.energyRemaining
                                    ? 'bg-[#71965B]'
                                    : 'bg-[#243B62]/14'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {stats.consequenceLinks.length > 0 && (
                <div className="mt-3 rounded-[4px] border border-dashed border-[#C93D45]/45 bg-[#E65B62]/6 p-3.5">
                  <div className="flex flex-wrap gap-2">
                    {stats.consequenceLinks.map((link) => {
                      const active = link.id === activeLinkId;
                      return (
                        <button
                          key={link.id}
                          type="button"
                          onClick={() => setActiveLinkId(link.id)}
                          className={`kal-focus min-h-[36px] rounded-[3px] border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'border-[#B8323A] bg-[#C93D45] text-[#FFF8F2]'
                              : 'border-[#C93D45]/40 bg-[#FFF9ED] text-[#8C262C] hover:bg-[#FDF0EC]'
                          }`}
                        >
                          {link.taskTitle} · D{link.fromDay} → D{link.toDay}
                        </button>
                      );
                    })}
                  </div>

                  {activeLink && (
                    <p className="mt-2.5 text-[13px] text-[#243B62]/88">
                      <strong className="font-semibold text-[#8C262C]">{activeLink.taskTitle}</strong>{' '}
                      moved from Day 0{activeLink.fromDay} to Day 0{activeLink.toDay}, growing{' '}
                      <span className="font-mono-tabular font-semibold">
                        {activeLink.originalCells} → {activeLink.returnedCells} cells
                      </span>
                      . Outcome: <span className="font-semibold">{OUTCOME_TEXT[activeLink.outcome]}</span>.
                    </p>
                  )}
                </div>
              )}

              {/* Decision Echoes */}
              {stats.decisionEchoes.length > 0 && (
                <ul className="mt-4 space-y-1.5 border-t border-dashed border-[#243B62]/18 pt-3.5 text-[13px] text-[#243B62]/84">
                  {stats.decisionEchoes.map((echo) => (
                    <li key={echo} className="flex gap-2">
                      <span aria-hidden="true" className="font-semibold text-[#C93D45]">
                        —
                      </span>
                      <span>{echo}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* NOTEBOOK STATISTICS LEDGER */}
            <section
              aria-label="Final Week Statistics"
              className="mt-7 grid grid-cols-1 gap-5 border-t border-[#243B62]/18 pt-6 md:grid-cols-2"
            >
              <div>
                <h3 className="font-display text-lg font-bold text-[#243B62]">
                  Money &amp; Tasks
                </h3>
                <dl className="mt-2.5 divide-y divide-dashed divide-[#243B62]/18 text-sm">
                  <div className="flex items-baseline justify-between py-1.5">
                    <dt className="text-[#243B62]/78">Starting budget</dt>
                    <dd className="font-mono-tabular font-semibold text-[#243B62]">
                      ₹{stats.startingBudget}
                    </dd>
                  </div>
                  {stats.totalMoneyEarned > 0 && (
                    <div className="flex items-baseline justify-between py-1.5">
                      <dt className="text-[#243B62]/78">Money earned</dt>
                      <dd className="font-mono-tabular font-semibold text-[#51703E]">
                        +₹{stats.totalMoneyEarned}
                      </dd>
                    </div>
                  )}
                  <div className="flex items-baseline justify-between py-1.5">
                    <dt className="text-[#243B62]/78">Total money spent</dt>
                    <dd className="font-mono-tabular font-semibold text-[#B83D44]">
                      ₹{stats.totalMoneySpent}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between py-1.5">
                    <dt className="font-semibold text-[#243B62]">Final money remaining</dt>
                    <dd className="font-mono-tabular text-base font-bold text-[#243B62]">
                      ₹{stats.finalMoneyRemaining}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between py-1.5">
                    <dt className="text-[#243B62]/78">Completed / Postponed / Refused</dt>
                    <dd className="font-mono-tabular font-semibold text-[#243B62]">
                      {stats.tasksCompleted} / {stats.tasksPostponed} / {stats.tasksRefused}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between py-1.5">
                    <dt className="text-[#243B62]/78">Postponed tasks returned</dt>
                    <dd className="font-mono-tabular font-semibold text-[#C93D45]">
                      {stats.postponedTasksReturned}
                    </dd>
                  </div>
                  {(stats.debtRemaining ?? 0) > 0 && (
                    <div className="flex items-baseline justify-between py-1.5">
                      <dt className="text-[#243B62]/78">
                        Unpaid debt ({stats.debtSource === 'ravi' ? 'Ravi' : 'Hostel shop'})
                      </dt>
                      <dd className="font-mono-tabular font-semibold text-[#B8323A]">
                        -₹{stats.debtRemaining}
                      </dd>
                    </div>
                  )}
                  {(stats.mealsSkipped ?? 0) > 0 && (
                    <div className="flex items-baseline justify-between py-1.5">
                      <dt className="text-[#243B62]/78">Meals skipped</dt>
                      <dd className="font-mono-tabular font-semibold text-[#B87408]">
                        {stats.mealsSkipped}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>

              <div>
                <h3 className="font-display text-lg font-bold text-[#243B62]">
                  Exam &amp; Energy
                </h3>

                <div className="mt-2.5 rounded-[4px] border border-[#243B62]/16 bg-[#FFF9ED]/65 p-3">
                  <div className="flex items-baseline justify-between text-[11px] font-medium text-[#243B62]/74">
                    <span>Energy remaining per day</span>
                    <span className="font-mono-tabular">avg {stats.averageEnergyRemaining}/4</span>
                  </div>
                  <div className="mt-2 flex h-12 items-end gap-1.5">
                    {Array.from({ length: 7 }).map((_, idx) => {
                      const entry = stats.energyHistory.find((e) => e.day === idx + 1);
                      const maxE = entry?.energyMax ?? 4;
                      const ratio = entry ? (entry.energyRemaining / maxE) * 100 : 0;
                      return (
                        <div key={idx} className="flex flex-1 flex-col items-center gap-1">
                          <div className="flex h-8 w-full items-end rounded-[2px] bg-[#243B62]/10 p-[1px]">
                            <div
                              className="w-full rounded-[1px]"
                              style={{
                                height: `${Math.max(entry ? 12 : 0, ratio)}%`,
                                backgroundColor:
                                  entry && entry.energyRemaining <= 1 ? '#E65B62' : '#71965B',
                              }}
                            />
                          </div>
                          <span className="font-mono-tabular text-[9.5px] text-[#243B62]/65">
                            D{idx + 1}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <dl className="mt-3 divide-y divide-dashed divide-[#243B62]/18 text-sm">
                  <div className="flex items-baseline justify-between py-1.5">
                    <dt className="text-[#243B62]/78">
                      Exam readiness (need {stats.examTargetReadiness}%)
                    </dt>
                    <dd
                      className={`font-mono-tabular font-semibold ${
                        stats.examReadiness >= stats.examTargetReadiness
                          ? 'text-[#51703E]'
                          : 'text-[#C93D45]'
                      }`}
                    >
                      {stats.examReadiness}%
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between py-1.5">
                    <dt className="text-[#243B62]/78">Exam fee (₹{stats.examFeeAmount})</dt>
                    <dd
                      className={`font-semibold ${
                        stats.examFeeStatus === 'paid'
                          ? stats.examFeePaidLate
                            ? 'text-[#B87408]'
                            : 'text-[#51703E]'
                          : stats.examFeeStatus === 'not_encountered'
                          ? 'text-[#243B62]/60'
                          : 'text-[#C93D45]'
                      }`}
                    >
                      {stats.examFeeStatus === 'paid' && stats.examFeePaidLate
                        ? 'Paid late (Sunday)'
                        : EXAM_LABEL[stats.examFeeStatus]}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between py-1.5">
                    <dt className="text-[#243B62]/78">Phone condition</dt>
                    <dd className="font-semibold capitalize text-[#243B62]">
                      {stats.phoneStatus}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between py-1.5">
                    <dt className="text-[#243B62]/78">Hostel rent</dt>
                    <dd
                      className={`font-semibold ${
                        stats.rentStatus === 'paid'
                          ? 'text-[#51703E]'
                          : stats.rentStatus === 'not_encountered'
                          ? 'text-[#243B62]/60'
                          : 'text-[#C93D45]'
                      }`}
                    >
                      {RENT_LABEL[stats.rentStatus]}
                    </dd>
                  </div>
                </dl>
              </div>
            </section>

            {/* Personal Key Moments */}
            {stats.keyMoments && stats.keyMoments.length > 0 && (
              <section className="mt-6 border-t border-dashed border-[#243B62]/20 pt-4">
                <span className="font-mono-tabular text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#243B62]/70">
                  Moments That Shaped This Week
                </span>
                <ul className="mt-2 space-y-1.5 text-[13px] text-[#243B62]/88">
                  {stats.keyMoments.map((moment, idx) => (
                    <li key={`${moment.day}-${moment.label}-${idx}`} className="flex gap-2">
                      <span aria-hidden="true" className="font-mono-tabular text-[11px] font-semibold text-[#C93D45] pt-0.5 shrink-0">
                        D0{moment.day}
                      </span>
                      <span>
                        <strong className="font-semibold text-[#243B62]">{moment.label}</strong>
                        {moment.detail ? ` — ${moment.detail}` : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Unlocked Opportunities */}
            {stats.unlockedOpportunities.length > 0 && (
              <section className="mt-6 border-t border-dashed border-[#243B62]/20 pt-4">
                <span className="font-mono-tabular text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#51703E]">
                  Carried Forward With You
                </span>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-[#243B62]">
                  {stats.unlockedOpportunities.map((item, idx) => (
                    <React.Fragment key={item}>
                      {idx > 0 && (
                        <span aria-hidden="true" className="text-[#243B62]/35">
                          ·
                        </span>
                      )}
                      <span>{item}</span>
                    </React.Fragment>
                  ))}
                </div>
              </section>
            )}

            {/* Closing & Actions */}
            <footer className="mt-8 border-t border-[#243B62]/20 pt-6 text-center">
              <p className="font-display text-lg italic text-[#243B62] sm:text-xl">
                “Kal was yesterday. Kal is tomorrow.”
              </p>

              <div className="mt-6 grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:justify-center sm:gap-3.5">
                <button
                  type="button"
                  onClick={onPlayAgain}
                  className="kal-btn-primary kal-focus flex min-h-[46px] items-center justify-center gap-2 rounded-[4px] px-6 py-2.5 text-xs font-semibold tracking-[0.07em] whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.2} />
                  <span>PLAY AGAIN</span>
                </button>

                <button
                  type="button"
                  onClick={onReviewWeek}
                  className="kal-btn-paper kal-focus flex min-h-[46px] items-center justify-center gap-2 rounded-[4px] px-5 py-2.5 text-xs font-semibold tracking-[0.07em] whitespace-nowrap cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5" strokeWidth={2.2} />
                  <span>REVIEW MY WEEK</span>
                </button>

                <button
                  type="button"
                  onClick={onBackToTitle}
                  className="kal-btn-paper kal-focus flex min-h-[46px] items-center justify-center gap-2 rounded-[4px] px-5 py-2.5 text-xs font-semibold tracking-[0.07em] whitespace-nowrap cursor-pointer"
                >
                  <Home className="h-3.5 w-3.5" strokeWidth={2.2} />
                  <span>BACK TO TITLE</span>
                </button>
              </div>
            </footer>
          </div>
        </section>
      </main>
    </div>
  );
};

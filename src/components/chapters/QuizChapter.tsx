import { useState } from 'react'
import { ArrowRight, Check, CheckCircle2, RefreshCw, Trophy, X, XCircle } from 'lucide-react'
import { QUIZ_QUESTIONS, scoreVerdict } from '../../lib/quiz'
import { CHAPTERS } from '../../lib/constants'
import { useApp } from '../../context/AppContext'
import { cn } from '../../lib/utils'
import { Button } from '../ui/Button'
import { ChapterHeading } from '../ui/ChapterHeading'
import { Reveal } from '../ui/Reveal'

const LETTERS = ['A', 'B', 'C', 'D']
const TOTAL = QUIZ_QUESTIONS.length
const RING_RADIUS = 54
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

const REVIEW_LINKS: Record<string, { href: string; label: string }> = {
  tides: { href: '#oceans', label: 'Review chapter 02 · The Oceans' },
  rotation: { href: '#time', label: 'Review chapter 05 · The Length of a Day' },
  eclipses: { href: '#night', label: 'Review chapter 03 · A Darker Night' },
  nights: { href: '#night', label: 'Review chapter 03 · A Darker Night' },
  tilt: { href: '#tilt', label: 'Review chapter 04 · Earth’s Wobble' },
}

function chapterTitle(id: string): string {
  return CHAPTERS.find((chapter) => chapter.id === id)?.title ?? 'Next chapter'
}

export function QuizChapter() {
  const { playTone } = useApp()
  const [step, setStep] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [locked, setLocked] = useState(false)
  const [answers, setAnswers] = useState<Array<number | null>>(() => QUIZ_QUESTIONS.map(() => null))
  const [done, setDone] = useState(false)

  const question = QUIZ_QUESTIONS[step]
  const score = answers.reduce<number>(
    (total, answer, index) => total + (answer === QUIZ_QUESTIONS[index].correct ? 1 : 0),
    0,
  )
  const answeredCount = answers.filter((answer) => answer !== null).length
  const wasCorrect = picked !== null && picked === question.correct
  const verdict = scoreVerdict(score)
  const nextChapter = CHAPTERS[CHAPTERS.findIndex((chapter) => chapter.id === 'quiz') + 1]

  const choose = (optionIndex: number) => {
    if (locked) return
    setPicked(optionIndex)
    setLocked(true)
    setAnswers((previous) => {
      const next = [...previous]
      next[step] = optionIndex
      return next
    })
    playTone(optionIndex === question.correct ? 523.25 : 196, 0.55, 0.03)
  }

  const goNext = () => {
    if (step >= TOTAL - 1) {
      setDone(true)
      return
    }
    setStep((value) => value + 1)
    setPicked(null)
    setLocked(false)
  }

  const restart = () => {
    setStep(0)
    setPicked(null)
    setLocked(false)
    setAnswers(QUIZ_QUESTIONS.map(() => null))
    setDone(false)
  }

  return (
    <div className="container-x py-24 md:py-32">
      <ChapterHeading
        id="quiz-title"
        number="08"
        eyebrow="Test Your Knowledge"
        title={
          <>
            Did the <em className="font-light italic">Moon</em> matter?
          </>
        }
        lede="Five quick questions on what would change overnight, what would take millions of years, and what would stay exactly the same. No sign-up, no leaderboard — just you and the physics."
      />

      <Reveal y={26}>
        <div className="panel relative overflow-hidden">
          {!done ? (
            <div className="grid lg:grid-cols-[0.34fr_0.66fr]">
              {/* Progress rail */}
              <aside className="border-b border-lunar/10 bg-midnight/30 p-6 md:p-8 lg:border-b-0 lg:border-r">
                <span className="note-label">Progress</span>
                <p className="mono mt-3 text-[2.4rem] leading-none text-lunar">
                  {String(step + 1).padStart(2, '0')}
                  <span className="text-lunar/30"> / {String(TOTAL).padStart(2, '0')}</span>
                </p>
                <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-lunar/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-earth via-cyan to-lunar transition-[width] duration-700 ease-cinematic"
                    style={{ width: `${((step + (locked ? 1 : 0)) / TOTAL) * 100}%` }}
                    aria-hidden="true"
                  />
                </div>

                <ol className="mt-6 space-y-2.5" aria-label="Quiz progress">
                  {QUIZ_QUESTIONS.map((item, index) => {
                    const answer = answers[index]
                    const complete = answer !== null
                    const correct = complete && answer === item.correct
                    const current = index === step
                    return (
                      <li key={item.id} className="flex items-center gap-3">
                        <span
                          className={cn(
                            'mono flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[9px] transition-colors',
                            current && !locked && 'border-cyan text-cyan',
                            current && locked && 'border-cyan/40 text-cyan',
                            !current && complete && correct && 'border-cyan/40 bg-cyan/10 text-cyan',
                            !current &&
                              complete &&
                              !correct &&
                              'border-rose-400/40 bg-rose-400/10 text-rose-200/85',
                            !current &&
                              !complete &&
                              'border-lunar/12 text-lunar/32',
                          )}
                        >
                          {complete ? (
                            correct ? (
                              <Check size={11} strokeWidth={2.2} />
                            ) : (
                              <X size={11} strokeWidth={2.2} />
                            )
                          ) : (
                            index + 1
                          )}
                        </span>
                        <span
                          className={cn(
                            'hidden text-[11.5px] leading-snug sm:block',
                            current
                              ? 'text-lunar/82'
                              : complete
                                ? 'text-lunar/48'
                                : 'text-lunar/28',
                          )}
                        >
                          {current
                            ? 'Current question'
                            : complete
                              ? correct
                                ? 'Correct'
                                : 'Missed — review below'
                              : `Question ${index + 1}`}
                        </span>
                      </li>
                    )
                  })}
                </ol>

                <p className="mt-7 hidden text-[11.5px] leading-relaxed text-lunar/38 lg:block">
                  Every answer comes with a short explanation and a source. The point is the “why”,
                  not the score.
                </p>
              </aside>

              {/* Question */}
              <div className="p-6 md:p-9 lg:p-10">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <span className="mono text-[9.5px] uppercase tracking-[0.2em] text-cyan/80">
                    Question {step + 1} of {TOTAL}
                  </span>
                  <div className="flex gap-1.5" aria-hidden="true">
                    {QUIZ_QUESTIONS.map((item, index) => (
                      <span
                        key={item.id}
                        className={cn(
                          'h-1 w-4 rounded-full transition-colors duration-500',
                          index < step || (index === step && locked)
                            ? 'bg-cyan/70'
                            : index === step
                              ? 'bg-lunar/70'
                              : 'bg-lunar/15',
                        )}
                      />
                    ))}
                  </div>
                </div>

                <p className="mt-4 text-[12.5px] leading-relaxed text-lunar/42">{question.context}</p>
                <h3 className="mt-2 max-w-[26ch] font-display text-[clamp(1.7rem,3.3vw,2.6rem)] font-light leading-[1.08] tracking-[-0.025em] text-lunar">
                  {question.question}
                </h3>

                <div className="mt-6 grid gap-2.5" role="group" aria-label={`Answer options for question ${step + 1}`}>
                  {question.options.map((option, optionIndex) => {
                    const isCorrect = optionIndex === question.correct
                    const isPicked = picked === optionIndex
                    return (
                      <button
                        key={option}
                        type="button"
                        disabled={locked}
                        aria-pressed={isPicked}
                        onClick={() => choose(optionIndex)}
                        className={cn(
                          'group flex min-h-[54px] w-full items-center gap-3.5 border px-4 py-3 text-left transition-all duration-300 ease-cinematic',
                          !locked &&
                            'border-lunar/12 bg-lunar/[0.02] text-lunar/78 hover:border-cyan/45 hover:bg-cyan/[0.05] hover:text-lunar',
                          locked &&
                            isCorrect &&
                            'border-cyan/55 bg-cyan/[0.08] text-lunar',
                          locked &&
                            isPicked &&
                            !isCorrect &&
                            'border-rose-400/55 bg-rose-400/[0.07] text-rose-100/90',
                          locked &&
                            !isCorrect &&
                            !isPicked &&
                            'border-lunar/8 bg-transparent text-lunar/32',
                        )}
                      >
                        <span
                          className={cn(
                            'mono flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[10px] transition-colors',
                            !locked &&
                              'border-lunar/18 text-lunar/55 group-hover:border-cyan/60 group-hover:text-cyan',
                            locked && isCorrect && 'border-cyan bg-cyan text-space',
                            locked && isPicked && !isCorrect && 'border-rose-300/60 bg-rose-300/15 text-rose-100',
                            locked && !isCorrect && !isPicked && 'border-lunar/10 text-lunar/30',
                          )}
                          aria-hidden="true"
                        >
                          {locked && isCorrect ? (
                            <Check size={13} strokeWidth={2.2} />
                          ) : locked && isPicked && !isCorrect ? (
                            <X size={13} strokeWidth={2.2} />
                          ) : (
                            LETTERS[optionIndex]
                          )}
                        </span>
                        <span className="text-[13.5px] leading-[1.5]">{option}</span>
                      </button>
                    )
                  })}
                </div>

                <div aria-live="polite" className="min-h-[1px]">
                  {locked && (
                    <div className="mt-6 border-t border-lunar/10 pt-5">
                      <div className="flex items-start gap-3">
                        {wasCorrect ? (
                          <CheckCircle2
                            size={18}
                            strokeWidth={1.7}
                            className="mt-0.5 shrink-0 text-cyan"
                            aria-hidden="true"
                          />
                        ) : (
                          <XCircle
                            size={18}
                            strokeWidth={1.7}
                            className="mt-0.5 shrink-0 text-rose-300/85"
                            aria-hidden="true"
                          />
                        )}
                        <div className="min-w-0">
                          <p
                            className={cn(
                              'mono text-[10px] uppercase tracking-[0.18em]',
                              wasCorrect ? 'text-cyan/90' : 'text-rose-200/85',
                            )}
                          >
                            {wasCorrect ? 'Correct' : 'Not quite'}
                          </p>
                          <p className="mt-2 text-[13.5px] leading-[1.72] text-lunar/70">
                            {question.explanation}
                          </p>
                          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
                            <span className="mono text-[10px] uppercase tracking-[0.1em] text-lunar/38">
                              Source · {question.source}
                            </span>
                            {REVIEW_LINKS[question.id] && (
                              <a
                                href={REVIEW_LINKS[question.id].href}
                                className="link-underline text-[12px] text-lunar/65"
                              >
                                {REVIEW_LINKS[question.id].label}
                              </a>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
                        <Button type="button" onClick={goNext} className="min-w-[11.5rem]">
                          {step >= TOTAL - 1 ? (
                            <>
                              <Trophy size={16} strokeWidth={1.7} aria-hidden="true" />
                              See my result
                            </>
                          ) : (
                            <>
                              Next question
                              <ArrowRight size={16} strokeWidth={1.7} aria-hidden="true" />
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>

                {!locked && (
                  <p className="mt-5 text-[11.5px] text-lunar/35">
                    Pick the answer that fits best. You will see the explanation straight away.
                  </p>
                )}
              </div>
            </div>
          ) : (
            /* ---------------- Results ---------------- */
            <div className="grid lg:grid-cols-[0.4fr_0.6fr]">
              <div className="flex flex-col items-center justify-center border-b border-lunar/10 bg-midnight/30 p-8 text-center md:p-10 lg:border-b-0 lg:border-r">
                <div className="relative h-[168px] w-[168px]">
                  <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90" aria-hidden="true">
                    <circle
                      cx="64"
                      cy="64"
                      r={RING_RADIUS}
                      fill="none"
                      stroke="rgba(217,226,242,0.1)"
                      strokeWidth="5"
                    />
                    <circle
                      cx="64"
                      cy="64"
                      r={RING_RADIUS}
                      fill="none"
                      stroke="url(#scoreGradient)"
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeDasharray={RING_CIRCUMFERENCE}
                      strokeDashoffset={RING_CIRCUMFERENCE * (1 - score / TOTAL)}
                      style={{ transition: 'stroke-dashoffset 1.1s cubic-bezier(0.16, 1, 0.3, 1)' }}
                    />
                    <defs>
                      <linearGradient id="scoreGradient" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#397BFF" />
                        <stop offset="55%" stopColor="#67E8F9" />
                        <stop offset="100%" stopColor="#D9E2F2" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="mono text-[2.9rem] leading-none text-lunar">{score}</span>
                    <span className="mono mt-1.5 text-[9.5px] uppercase tracking-[0.2em] text-lunar/40">
                      out of {TOTAL}
                    </span>
                  </div>
                </div>
                <h3 className="mt-6 font-display text-[2rem] font-light leading-tight tracking-[-0.025em] text-lunar">
                  {verdict.title}
                </h3>
                <p className="mt-2.5 max-w-xs text-[13px] leading-[1.7] text-lunar/58">{verdict.text}</p>
                <p className="mono mt-5 text-[9.5px] uppercase tracking-[0.16em] text-lunar/32">
                  {answeredCount} of {TOTAL} answered
                </p>
              </div>

              <div className="p-6 md:p-9 lg:p-10">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="note-label">Answer review</span>
                  <button type="button" onClick={restart} className="chip">
                    <RefreshCw size={11} strokeWidth={1.8} aria-hidden="true" />
                    Try again
                  </button>
                </div>

                <ol className="mt-5 divide-y divide-lunar/8 border-y border-lunar/10">
                  {QUIZ_QUESTIONS.map((item, index) => {
                    const answer = answers[index]
                    const correct = answer === item.correct
                    return (
                      <li key={item.id} className="flex gap-4 py-4">
                        <span
                          className={cn(
                            'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border',
                            correct
                              ? 'border-cyan/45 bg-cyan/10 text-cyan'
                              : 'border-rose-400/40 bg-rose-400/10 text-rose-200/85',
                          )}
                          aria-hidden="true"
                        >
                          {correct ? (
                            <Check size={13} strokeWidth={2.2} />
                          ) : (
                            <X size={13} strokeWidth={2.2} />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13px] font-medium leading-snug text-lunar/85">
                            {item.question}
                          </p>
                          <p className="mt-1 text-[12px] leading-relaxed text-lunar/48">
                            {correct ? (
                              <>
                                You answered <span className="text-cyan/85">{item.options[item.correct]}</span>
                              </>
                            ) : (
                              <>
                                You picked{' '}
                                <span className="text-rose-200/80">
                                  {answer === null ? '—' : item.options[answer]}
                                </span>
                                . Correct answer:{' '}
                                <span className="text-lunar/80">{item.options[item.correct]}</span>
                              </>
                            )}
                          </p>
                          {!correct && (
                            <p className="mt-1.5 text-[12px] leading-[1.65] text-lunar/46">
                              {item.explanation}
                            </p>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ol>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Button type="button" onClick={restart} variant="outline">
                    <RefreshCw size={15} strokeWidth={1.7} aria-hidden="true" />
                    Retake the quiz
                  </Button>
                  <a href={`#${nextChapter.id}`} className="btn btn-primary">
                    {chapterTitle(nextChapter.id) === 'Bring It Back'
                      ? 'Bring Back the Moon'
                      : `Next · ${chapterTitle(nextChapter.id)}`}
                    <ArrowRight size={15} strokeWidth={1.7} aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </Reveal>

      <p className="mt-8 max-w-3xl border-l-2 border-cyan/40 pl-4 text-[12.5px] leading-relaxed text-lunar/45">
        <span className="mono mr-2 text-[9.5px] uppercase tracking-[0.18em] text-cyan/75">
          Scoring note
        </span>
        The score is just for fun. What matters is being able to tell an overnight change (darker
        nights) from a deep-time one (axial tilt, spin) — and knowing which effects would still
        happen, like solar tides, even without the Moon.
      </p>
    </div>
  )
}

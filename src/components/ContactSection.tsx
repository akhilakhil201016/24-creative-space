import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Mail,
  MessageCircle,
  Phone,
  RotateCcw,
  Send,
} from 'lucide-react';
import type {
  ContactInfo,
  ContactSubmissionResponse,
} from '../types/portfolio';
import {
  CONTACT_QUESTIONS,
  TOTAL_CONTACT_STEPS,
  buildMailtoHref,
  buildPhoneHref,
  buildWhatsAppUrl,
  compileQuizToSubmissionPayload,
  computeQuizProgress,
  createInitialQuizAnswers,
  validateQuizStep,
  type ContactQuizAnswers,
} from '../utils/contactLogic';

interface ContactSectionProps {
  contact: ContactInfo;
  preselectedCategory: string;
}

export function ContactSection({
  contact,
  preselectedCategory,
}: ContactSectionProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<ContactQuizAnswers>(() =>
    createInitialQuizAnswers(preselectedCategory),
  );
  const [stepError, setStepError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<'fullName' | 'email', string>>
  >({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] =
    useState<ContactSubmissionResponse | null>(null);

  const advanceTimerRef = useRef<number | null>(null);
  const otherInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!preselectedCategory) return;
    const seeded = createInitialQuizAnswers(preselectedCategory);
    setAnswers((prev) => ({
      ...prev,
      selections: {
        ...prev.selections,
        projectType: seeded.selections.projectType,
      },
    }));
  }, [preselectedCategory]);

  const progress = computeQuizProgress(stepIndex, TOTAL_CONTACT_STEPS);
  const isQuestionStep = stepIndex < CONTACT_QUESTIONS.length;
  const activeQuestion = isQuestionStep ? CONTACT_QUESTIONS[stepIndex] : null;

  const currentSelections = activeQuestion
    ? answers.selections[activeQuestion.id] ?? []
    : [];
  const isOtherSelected = currentSelections.includes('other');
  const currentOtherValue = activeQuestion
    ? answers.otherText[activeQuestion.id] ?? ''
    : '';

  const clearPendingAdvance = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  };

  const handleSelectAnswer = (optionId: string) => {
    if (!activeQuestion) return;
    clearPendingAdvance();
    setStepError('');

    setAnswers((prev) => ({
      ...prev,
      selections: {
        ...prev.selections,
        [activeQuestion.id]: [optionId],
      },
    }));

    if (optionId === 'other') {
      window.requestAnimationFrame(() => {
        otherInputRef.current?.focus();
      });
      return;
    }

    // Auto-redirect directly to the next question after crisp selection feedback
    advanceTimerRef.current = window.setTimeout(() => {
      setStepIndex((prev) => Math.min(prev + 1, TOTAL_CONTACT_STEPS - 1));
      advanceTimerRef.current = null;
    }, 180);
  };

  const handleOtherTextChange = (value: string) => {
    if (!activeQuestion) return;
    setStepError('');
    setAnswers((prev) => ({
      ...prev,
      otherText: {
        ...prev.otherText,
        [activeQuestion.id]: value,
      },
    }));
  };

  const handleOtherConfirm = () => {
    const check = validateQuizStep(stepIndex, answers);
    if (!check.valid) {
      setStepError(check.error || 'Please type your answer before continuing.');
      return;
    }
    setStepError('');
    setStepIndex((prev) => Math.min(prev + 1, TOTAL_CONTACT_STEPS - 1));
  };

  const handleBack = () => {
    clearPendingAdvance();
    setStepError('');
    setFieldErrors({});
    setSubmitError('');
    setStepIndex((prev) => Math.max(0, prev - 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStepError('');
    setSubmitError('');

    const check = validateQuizStep(stepIndex, answers);
    if (!check.valid) {
      setFieldErrors(check.fieldErrors ?? {});
      setStepError(check.error || 'Please check your details.');
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    const payload = compileQuizToSubmissionPayload(answers);

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        setSubmitError(
          data.error || 'Could not submit inquiry. Please try again.',
        );
        return;
      }

      setSubmissionResult(data as ContactSubmissionResponse);
    } catch {
      setSubmitError(
        'Network error while submitting your brief. Use WhatsApp or email below.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetQuiz = () => {
    clearPendingAdvance();
    setSubmissionResult(null);
    setAnswers(createInitialQuizAnswers());
    setStepIndex(0);
    setStepError('');
    setFieldErrors({});
    setSubmitError('');
  };

  const summaryItems = CONTACT_QUESTIONS.map((q, idx) => {
    const selectedIds = answers.selections[q.id] ?? [];
    const labels = selectedIds
      .map((id) => {
        if (id === 'other') {
          return (answers.otherText[q.id] ?? '').trim();
        }
        return q.options.find((opt) => opt.id === id)?.label ?? '';
      })
      .filter(Boolean);

    return {
      stepIndex: idx,
      stepLabel: q.stepLabel,
      value: labels.length > 0 ? labels.join(', ') : '—',
    };
  });

  const whatsappHref = buildWhatsAppUrl(contact.whatsappNumber);
  const phoneHref = buildPhoneHref(contact.phoneNumber);
  const emailHref = buildMailtoHref(contact);

  return (
    <section
      id="contact"
      className="relative overflow-hidden border-t border-[#103B70]/60 bg-[#061426] py-20 lg:py-28"
    >
      <div className="mx-auto max-w-4xl px-6 lg:px-10">
        {/* Concise Heading */}
        <div>
          <p className="text-xs font-semibold tracking-[0.22em] uppercase text-[#35B9FF]">
            03. Contact
          </p>
          <h2
            className="mt-2.5 font-display text-3xl font-extrabold tracking-tight text-[#F5FAFF] sm:text-4xl"
            style={{ textWrap: 'balance' }}
          >
            START A PROJECT.
          </h2>
        </div>

        {/* Focused Questionnaire Panel: Progress Bar + One Question + Crisp Answers */}
        <div className="mt-8 rounded-2xl border border-[#103B70]/90 bg-[#061426] p-6 sm:p-9">
          {submissionResult ? (
            <div role="status" className="py-2">
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#35B9FF]/45 bg-[#103B70]/45">
                  <CheckCircle2 className="h-5 w-5 text-[#35B9FF]" />
                </div>
                <div className="flex-1">
                  <h3 className="font-display text-2xl font-bold text-[#F5FAFF]">
                    Ready to send.
                  </h3>
                  <p className="mt-1.5 text-sm text-[#A5DFFF]/90">
                    {submissionResult.message}
                  </p>

                  {submissionResult.summary && (
                    <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-3 rounded-xl border border-[#103B70]/80 bg-[#040E1C] p-4 text-xs sm:grid-cols-2">
                      <div>
                        <dt className="font-semibold uppercase tracking-wider text-[#A5DFFF]/65">
                          Name
                        </dt>
                        <dd className="mt-0.5 text-[#F5FAFF]">
                          {submissionResult.summary.fullName}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-semibold uppercase tracking-wider text-[#A5DFFF]/65">
                          Gmail / Email
                        </dt>
                        <dd className="mt-0.5 break-all text-[#F5FAFF]">
                          {submissionResult.summary.email}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-semibold uppercase tracking-wider text-[#A5DFFF]/65">
                          Project Type
                        </dt>
                        <dd className="mt-0.5 text-[#F5FAFF]">
                          {submissionResult.summary.category}
                        </dd>
                      </div>
                      {submissionResult.summary.budget && (
                        <div>
                          <dt className="font-semibold uppercase tracking-wider text-[#A5DFFF]/65">
                            Budget
                          </dt>
                          <dd className="mt-0.5 text-[#F5FAFF]">
                            {submissionResult.summary.budget}
                          </dd>
                        </div>
                      )}
                      <div className="sm:col-span-2">
                        <dt className="font-semibold uppercase tracking-wider text-[#A5DFFF]/65">
                          Details
                        </dt>
                        <dd className="mt-0.5 text-[#F5FAFF]/90">
                          {submissionResult.summary.description}
                        </dd>
                      </div>
                    </dl>
                  )}

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <a
                      href={submissionResult.whatsappRedirectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg bg-[#087BCB] px-5 py-3 text-xs font-bold tracking-wider uppercase text-[#F5FAFF] whitespace-nowrap shrink-0"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>Send on WhatsApp</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                    {submissionResult.gmailComposeUrl && (
                      <a
                        href={submissionResult.gmailComposeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-lg border border-[#35B9FF]/45 bg-[#103B70]/40 px-4 py-3 text-xs font-semibold text-[#F5FAFF] whitespace-nowrap shrink-0"
                      >
                        <Mail className="h-4 w-4 text-[#35B9FF]" />
                        <span>Send via Gmail</span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-[#35B9FF]" />
                      </a>
                    )}
                    {submissionResult.mailtoRedirectUrl && (
                      <a
                        href={submissionResult.mailtoRedirectUrl}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#103B70] bg-[#061426] px-4 py-3 text-xs font-semibold text-[#A5DFFF] whitespace-nowrap shrink-0"
                      >
                        <span>Email App</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={handleResetQuiz}
                      className="inline-flex items-center gap-2 rounded-lg border border-[#35B9FF]/30 bg-transparent px-4 py-3 text-xs font-semibold text-[#A5DFFF]/90 whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Start Over</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div>
              {/* Clean Progress Bar */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span
                    data-reveal-text="true"
                    className="font-mono tabular-nums tracking-wider uppercase text-[#35B9FF]"
                  >
                    0{progress.stepNumber} / 0{TOTAL_CONTACT_STEPS}
                  </span>
                  <span
                    data-testid="quiz-progress-percent"
                    data-reveal-text="true"
                    className="font-mono tabular-nums text-[#A5DFFF]"
                  >
                    {progress.percent}%
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Project brief progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progress.percent}
                  className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#103B70]/55"
                >
                  <div
                    className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#087BCB] to-[#35B9FF] transition-transform duration-300 ease-out"
                    style={{
                      transform: `scaleX(${progress.percent / 100})`,
                    }}
                  />
                </div>
              </div>

              {isQuestionStep && activeQuestion ? (
                <div className="pt-8">
                  {/* One Clear Question */}
                  <h3 className="font-display text-2xl font-bold tracking-tight text-[#F5FAFF] sm:text-3xl">
                    {activeQuestion.prompt}
                  </h3>

                  {/* Minimal Single-Line Multiple Choice Answers + Other */}
                  <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {activeQuestion.options.map((opt) => {
                      const isSelected = currentSelections.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => handleSelectAnswer(opt.id)}
                          className={`flex min-h-[56px] items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left ${
                            isSelected
                              ? 'border-[#35B9FF] bg-[#087BCB]/35'
                              : 'border-[#103B70]/85 bg-[#061426]'
                          }`}
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <span
                              data-quiz-keycap="true"
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-bold transition-colors ${
                                isSelected
                                  ? 'border-[#35B9FF] bg-[#35B9FF] text-[#061426]'
                                  : 'border-[#35B9FF]/30 bg-[#061426] text-[#A5DFFF]'
                              }`}
                            >
                              {opt.keyLabel}
                            </span>
                            <span className="truncate font-display text-sm font-semibold text-[#F5FAFF] sm:text-base">
                              {opt.label}
                            </span>
                          </span>
                          <span
                            aria-hidden="true"
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                              isSelected
                                ? 'border-[#35B9FF] bg-[#35B9FF] text-[#061426]'
                                : 'border-[#35B9FF]/30 text-transparent'
                            }`}
                          >
                            <Check className="h-3 w-3 stroke-[3]" />
                          </span>
                        </button>
                      );
                    })}

                    {/* Clean "Other" Option */}
                    <button
                      type="button"
                      aria-pressed={isOtherSelected}
                      onClick={() => handleSelectAnswer('other')}
                      className={`sm:col-span-2 flex min-h-[56px] items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left ${
                        isOtherSelected
                          ? 'border-[#35B9FF] bg-[#087BCB]/35'
                          : 'border-[#103B70]/85 bg-[#061426]'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span
                          data-quiz-keycap="true"
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-bold transition-colors ${
                            isOtherSelected
                              ? 'border-[#35B9FF] bg-[#35B9FF] text-[#061426]'
                              : 'border-[#35B9FF]/30 bg-[#061426] text-[#A5DFFF]'
                          }`}
                        >
                          E
                        </span>
                        <span className="font-display text-sm font-semibold text-[#F5FAFF] sm:text-base">
                          Other
                        </span>
                      </span>
                      <span
                        aria-hidden="true"
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          isOtherSelected
                            ? 'border-[#35B9FF] bg-[#35B9FF] text-[#061426]'
                            : 'border-[#35B9FF]/30 text-transparent'
                        }`}
                      >
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                    </button>
                  </div>

                  {/* Inline Custom Input when "Other" is active */}
                  {isOtherSelected && (
                    <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                      <input
                        ref={otherInputRef}
                        id={`contact-other-${activeQuestion.id}`}
                        type="text"
                        aria-label="Custom answer"
                        value={currentOtherValue}
                        onChange={(e) => handleOtherTextChange(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleOtherConfirm();
                          }
                        }}
                        placeholder={activeQuestion.otherPlaceholder}
                        className="flex-1 rounded-lg border border-[#35B9FF]/60 bg-[#061426] px-4 py-3 text-sm text-[#F5FAFF] placeholder:text-[#A5DFFF]/45 focus:border-[#35B9FF] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleOtherConfirm}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#087BCB] px-5 py-3 text-xs font-bold tracking-wider uppercase text-[#F5FAFF] whitespace-nowrap shrink-0"
                      >
                        <span>Continue</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  )}

                  {stepError && (
                    <div
                      role="alert"
                      className="mt-4 flex items-center gap-2 text-xs font-medium text-red-300"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                      <span>{stepError}</span>
                    </div>
                  )}

                  {/* Back Button Only (Next Question removed — selection auto-advances) */}
                  {stepIndex > 0 && (
                    <div className="mt-7 border-t border-[#103B70]/60 pt-5">
                      <button
                        type="button"
                        onClick={handleBack}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#35B9FF]/35 bg-[#103B70]/35 px-4 py-2.5 text-xs font-semibold text-[#F5FAFF] whitespace-nowrap shrink-0"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>Back</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="pt-8">
                  <h3 className="font-display text-2xl font-bold tracking-tight text-[#F5FAFF] sm:text-3xl">
                    Your contact details
                  </h3>

                  {/* Compact Summary Row */}
                  <div className="mt-5 grid grid-cols-2 gap-3 border-y border-[#103B70]/70 py-3.5 sm:grid-cols-4">
                    {summaryItems.map((item) => (
                      <button
                        key={item.stepLabel}
                        type="button"
                        onClick={() => setStepIndex(item.stepIndex)}
                        className="text-left"
                      >
                        <span className="block text-[11px] font-medium text-[#A5DFFF]/65">
                          {item.stepLabel}
                        </span>
                        <span className="mt-0.5 block truncate text-xs font-semibold text-[#F5FAFF]">
                          {item.value}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-fullName"
                        className="block text-xs font-semibold text-[#A5DFFF]"
                      >
                        Name *
                      </label>
                      <input
                        id="contact-fullName"
                        type="text"
                        required
                        value={answers.fullName}
                        onChange={(e) => {
                          setFieldErrors((prev) => ({
                            ...prev,
                            fullName: undefined,
                          }));
                          setAnswers((prev) => ({
                            ...prev,
                            fullName: e.target.value,
                          }));
                        }}
                        placeholder="Your name"
                        className="mt-1.5 w-full rounded-lg border border-[#103B70] bg-[#061426] px-4 py-3 text-sm text-[#F5FAFF] placeholder:text-[#A5DFFF]/40 focus:border-[#35B9FF] focus:outline-none"
                      />
                      {fieldErrors.fullName && (
                        <p className="mt-1.5 text-xs text-red-300">
                          {fieldErrors.fullName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-xs font-semibold text-[#A5DFFF]"
                      >
                        Your Gmail / Email *
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        value={answers.email}
                        onChange={(e) => {
                          setFieldErrors((prev) => ({
                            ...prev,
                            email: undefined,
                          }));
                          setAnswers((prev) => ({
                            ...prev,
                            email: e.target.value,
                          }));
                        }}
                        placeholder="you@gmail.com"
                        className="mt-1.5 w-full rounded-lg border border-[#103B70] bg-[#061426] px-4 py-3 text-sm text-[#F5FAFF] placeholder:text-[#A5DFFF]/40 focus:border-[#35B9FF] focus:outline-none"
                      />
                      {fieldErrors.email && (
                        <p className="mt-1.5 text-xs text-red-300">
                          {fieldErrors.email}
                        </p>
                      )}
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="contact-notes"
                        className="block text-xs font-semibold text-[#A5DFFF]"
                      >
                        Project Notes (Optional)
                      </label>
                      <textarea
                        id="contact-notes"
                        rows={2}
                        value={answers.extraNotes}
                        onChange={(e) =>
                          setAnswers((prev) => ({
                            ...prev,
                            extraNotes: e.target.value,
                          }))
                        }
                        placeholder="Share any links, deadlines, or extra details..."
                        className="mt-1.5 w-full rounded-lg border border-[#103B70] bg-[#061426] px-4 py-3 text-sm text-[#F5FAFF] placeholder:text-[#A5DFFF]/40 focus:border-[#35B9FF] focus:outline-none"
                      />
                    </div>
                  </div>

                  {(submitError || stepError) && (
                    <div
                      role="alert"
                      className="mt-4 flex items-center gap-2 text-xs font-medium text-red-300"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                      <span>{submitError || stepError}</span>
                    </div>
                  )}

                  <div className="mt-7 flex items-center justify-between gap-4 border-t border-[#103B70]/60 pt-5">
                    <button
                      type="button"
                      onClick={handleBack}
                      className="inline-flex items-center gap-2 rounded-lg border border-[#35B9FF]/35 bg-[#103B70]/35 px-4 py-2.5 text-xs font-semibold text-[#F5FAFF] whitespace-nowrap shrink-0"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Back</span>
                    </button>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#087BCB] px-6 py-3 text-xs font-bold tracking-wider uppercase text-[#F5FAFF] disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      <Send className="h-4 w-4" />
                      <span>{submitting ? 'Preparing...' : 'Continue to WhatsApp & Gmail'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Minimal Direct Contact Strip */}
        <div className="mt-8 grid grid-cols-1 gap-x-10 gap-y-6 border-t border-[#103B70]/60 pt-7 sm:grid-cols-2">
          <div>
            <span data-reveal-text="true" className="block text-xs font-medium text-[#A5DFFF]/65">
              WhatsApp
            </span>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor-reveal="text-only"
              className="mt-1.5 inline-flex items-center gap-2 whitespace-nowrap text-sm font-semibold text-[#F5FAFF]"
            >
              <MessageCircle className="h-4 w-4 shrink-0 text-[#35B9FF]" />
              <span>Chat on WhatsApp</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#35B9FF]" />
            </a>
          </div>

          <div>
            <span data-reveal-text="true" className="block text-xs font-medium text-[#A5DFFF]/65">
              Call
            </span>
            <a
              href={phoneHref}
              data-cursor-reveal="text-only"
              className="mt-1.5 inline-flex items-center gap-2 whitespace-nowrap font-mono text-sm font-medium text-[#F5FAFF]"
            >
              <Phone className="h-4 w-4 shrink-0 text-[#35B9FF]" />
              <span>{contact.phoneNumber}</span>
            </a>
          </div>

          <div>
            <span data-reveal-text="true" className="block text-xs font-medium text-[#A5DFFF]/65">
              Email
            </span>
            <a
              href={emailHref}
              data-cursor-reveal="text-only"
              className="mt-1.5 inline-flex items-center gap-2 whitespace-nowrap text-sm font-medium text-[#F5FAFF]"
            >
              <Mail className="h-4 w-4 shrink-0 text-[#35B9FF]" />
              <span>{contact.email}</span>
            </a>
          </div>

          <div>
            <span data-reveal-text="true" className="block text-xs font-medium text-[#A5DFFF]/65">
              Social
            </span>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm font-medium text-[#F5FAFF]">
              <a
                href={contact.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-cursor-reveal="text-only"
                className="inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>Instagram</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
              </a>
              <span aria-hidden="true" className="text-[#103B70]">
                /
              </span>
              <a
                href={contact.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-cursor-reveal="text-only"
                className="inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>YouTube</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
              </a>
              {contact.facebookUrl && (
                <>
                  <span aria-hidden="true" className="text-[#103B70]">
                    /
                  </span>
                  <a
                    href={contact.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor-reveal="text-only"
                    className="inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <span>Facebook</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                  </a>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

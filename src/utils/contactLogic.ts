import type { ContactInfo, ContactSubmissionPayload } from '../types/portfolio';

export interface ContactValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof ContactSubmissionPayload, string>>;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateContactForm(
  payload: ContactSubmissionPayload,
): ContactValidationResult {
  const errors: Partial<Record<keyof ContactSubmissionPayload, string>> = {};

  if (!payload.fullName || payload.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name (at least 2 characters).';
  }
  if (!payload.email || !EMAIL_PATTERN.test(payload.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!payload.category || !payload.category.trim()) {
    errors.category = 'Please select a project category.';
  }
  if (!payload.description || payload.description.trim().length < 10) {
    errors.description = 'Please describe your project (at least 10 characters).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function sanitizeWhatsAppDigits(raw: string): string {
  return raw.replace(/[^\d]/g, '');
}

function sanitizeHeaderLine(raw: string): string {
  return raw.replace(/[\r\n]+/g, ' ').trim();
}

export function formatInquiryMessage(
  payload?: Partial<ContactSubmissionPayload>,
): string {
  if (!payload || (!payload.fullName && !payload.email && !payload.description)) {
    return 'Hi 24 Creative Space, I would like to discuss a creative project.';
  }

  const lines: string[] = ['Hi 24 Creative Space,', '', 'New Project Inquiry:'];

  if (payload.fullName?.trim()) {
    lines.push(`Name: ${payload.fullName.trim()}`);
  }
  if (payload.email?.trim()) {
    lines.push(`Gmail / Email: ${payload.email.trim()}`);
  }
  if (payload.category?.trim()) {
    lines.push(`Project Type: ${payload.category.trim()}`);
  }
  if (payload.budget?.trim()) {
    lines.push(`Budget: ${payload.budget.trim()}`);
  }
  if (payload.description?.trim()) {
    const rawParts = payload.description
      .split('|')
      .map((part) => part.trim())
      .filter(Boolean);

    if (rawParts.length > 1) {
      for (const part of rawParts) {
        if (payload.category?.trim() && part.startsWith('Scope:')) continue;
        if (payload.budget?.trim() && part.startsWith('Budget:')) continue;
        lines.push(part);
      }
    } else {
      lines.push(`Brief: ${payload.description.trim()}`);
    }
  }

  return lines.join('\n');
}

export function buildWhatsAppUrl(
  whatsappNumber: string,
  payload?: Partial<ContactSubmissionPayload>,
): string {
  const digits = sanitizeWhatsAppDigits(whatsappNumber);
  const base = digits ? `https://wa.me/${digits}` : 'https://wa.me/';
  const text = formatInquiryMessage(payload);
  return `${base}?text=${encodeURIComponent(text)}`;
}

export function buildPhoneHref(phoneNumber: string): string {
  const cleaned = phoneNumber.replace(/[^\d+]/g, '');
  return `tel:${cleaned}`;
}

export function buildMailtoHref(
  contact: ContactInfo,
  subject?: string,
  payload?: Partial<ContactSubmissionPayload>,
): string {
  const cleanEmail = contact.email.trim();
  const safeSubject = sanitizeHeaderLine(
    subject ??
      (payload?.fullName
        ? `Project Inquiry from ${payload.fullName} — 24 Creative Space`
        : 'Project Inquiry — 24 Creative Space'),
  );
  const params = [`subject=${encodeURIComponent(safeSubject)}`];
  if (payload && (payload.fullName || payload.email || payload.description)) {
    params.push(`body=${encodeURIComponent(formatInquiryMessage(payload))}`);
  }
  return `mailto:${cleanEmail}?${params.join('&')}`;
}

export function buildGmailComposeUrl(
  contact: ContactInfo,
  payload?: Partial<ContactSubmissionPayload>,
  subject?: string,
): string {
  const cleanEmail = contact.email.trim();
  const safeSubject = sanitizeHeaderLine(
    subject ??
      (payload?.fullName
        ? `Project Inquiry from ${payload.fullName} — 24 Creative Space`
        : 'Project Inquiry — 24 Creative Space'),
  );
  const body = formatInquiryMessage(payload);
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(cleanEmail)}&su=${encodeURIComponent(safeSubject)}&body=${encodeURIComponent(body)}`;
}

export interface ContactQuestionOption {
  id: string;
  keyLabel: string;
  label: string;
}

export interface ContactQuestion {
  id: 'projectType' | 'visualMood' | 'timeline' | 'budget';
  stepLabel: string;
  prompt: string;
  otherPlaceholder: string;
  options: ContactQuestionOption[];
}

export interface ContactQuizAnswers {
  selections: Record<string, string[]>;
  otherText: Record<string, string>;
  fullName: string;
  email: string;
  extraNotes: string;
}

export const CONTACT_QUESTIONS: ContactQuestion[] = [
  {
    id: 'projectType',
    stepLabel: 'Scope',
    prompt: 'What do you need created?',
    otherPlaceholder: 'Type your custom project type...',
    options: [
      { id: 'video-editing', keyLabel: 'A', label: 'Video & Reels' },
      { id: 'graphic-design', keyLabel: 'B', label: 'Movie Posters' },
      { id: 'brand-visuals', keyLabel: 'C', label: 'Brand Design' },
      { id: 'full-campaign', keyLabel: 'D', label: 'Full Campaign' },
    ],
  },
  {
    id: 'visualMood',
    stepLabel: 'Style',
    prompt: 'What visual style fits best?',
    otherPlaceholder: 'Describe your preferred visual style...',
    options: [
      { id: 'kinetic-energy', keyLabel: 'A', label: 'High-Energy Cuts' },
      { id: 'atmospheric-noir', keyLabel: 'B', label: 'Dark & Cinematic' },
      { id: 'editorial-minimal', keyLabel: 'C', label: 'Clean & Minimal' },
      { id: 'luxury-polish', keyLabel: 'D', label: 'Luxury Polish' },
    ],
  },
  {
    id: 'timeline',
    stepLabel: 'Timeline',
    prompt: 'When do you need it?',
    otherPlaceholder: 'Enter your target date or timeline...',
    options: [
      { id: 'rush-72h', keyLabel: 'A', label: 'Within 72 Hours' },
      { id: 'one-two-weeks', keyLabel: 'B', label: '1 – 2 Weeks' },
      { id: 'this-month', keyLabel: 'C', label: 'This Month' },
      { id: 'ongoing-retainer', keyLabel: 'D', label: 'Ongoing Monthly' },
    ],
  },
  {
    id: 'budget',
    stepLabel: 'Budget',
    prompt: 'What is your budget?',
    otherPlaceholder: 'Enter your custom budget...',
    options: [
      { id: 'under-500', keyLabel: 'A', label: 'Under $500' },
      { id: '500-1500', keyLabel: 'B', label: '$500 – $1,500' },
      { id: '1500-4000', keyLabel: 'C', label: '$1,500 – $4,000' },
      { id: '4000-plus', keyLabel: 'D', label: '$4,000+' },
    ],
  },
];

export const TOTAL_CONTACT_STEPS = CONTACT_QUESTIONS.length + 1;

export function createInitialQuizAnswers(
  preselectedCategory?: string,
): ContactQuizAnswers {
  const normalized = (preselectedCategory || '').trim().toUpperCase();
  const initialProjectTypes: string[] = [];
  if (normalized.includes('VIDEO')) {
    initialProjectTypes.push('video-editing');
  } else if (normalized.includes('GRAPHIC') || normalized.includes('POSTER')) {
    initialProjectTypes.push('graphic-design');
  } else if (normalized.includes('STORYTELLING') || normalized.includes('CAMPAIGN')) {
    initialProjectTypes.push('full-campaign');
  }

  return {
    selections: {
      projectType: initialProjectTypes,
      visualMood: [],
      timeline: [],
      budget: [],
    },
    otherText: {},
    fullName: '',
    email: '',
    extraNotes: '',
  };
}

export function computeQuizProgress(
  stepIndex: number,
  totalSteps: number = TOTAL_CONTACT_STEPS,
): { percent: number; stepNumber: number; label: string } {
  const safeTotal = Math.max(1, totalSteps);
  const clamped = Math.min(Math.max(0, stepIndex), safeTotal - 1);
  const stepNumber = clamped + 1;
  const percent = Math.round((stepNumber / safeTotal) * 100);
  const paddedStep = String(stepNumber).padStart(2, '0');
  const paddedTotal = String(safeTotal).padStart(2, '0');
  return {
    percent,
    stepNumber,
    label: `Question ${paddedStep} / ${paddedTotal}`,
  };
}

export function toggleQuestionOption(
  currentSelected: string[],
  optionId: string,
  allowMultiple: boolean,
): string[] {
  const exists = currentSelected.includes(optionId);
  if (allowMultiple) {
    return exists
      ? currentSelected.filter((id) => id !== optionId)
      : [...currentSelected, optionId];
  }
  return exists ? [] : [optionId];
}

export interface QuizStepValidation {
  valid: boolean;
  error?: string;
  fieldErrors?: Partial<Record<'fullName' | 'email', string>>;
}

export function validateQuizStep(
  stepIndex: number,
  answers: ContactQuizAnswers,
): QuizStepValidation {
  if (stepIndex < CONTACT_QUESTIONS.length) {
    const question = CONTACT_QUESTIONS[stepIndex];
    const selected = answers.selections[question.id] ?? [];
    if (selected.length === 0) {
      return {
        valid: false,
        error: 'Please choose at least one answer or select "Other" to continue.',
      };
    }
    if (selected.includes('other')) {
      const custom = (answers.otherText[question.id] ?? '').trim();
      if (custom.length < 3) {
        return {
          valid: false,
          error: 'Please enter a short note in the "Other" field (at least 3 characters).',
        };
      }
    }
    return { valid: true };
  }

  const fieldErrors: Partial<Record<'fullName' | 'email', string>> = {};
  if (!answers.fullName || answers.fullName.trim().length < 2) {
    fieldErrors.fullName = 'Please enter your name (at least 2 characters).';
  }
  if (!answers.email || !EMAIL_PATTERN.test(answers.email.trim())) {
    fieldErrors.email = 'Please enter a valid email address.';
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
    error:
      Object.keys(fieldErrors).length > 0
        ? 'Please complete your name and valid email address to send the brief.'
        : undefined,
  };
}

function resolveQuestionAnswerLabels(
  question: ContactQuestion,
  answers: ContactQuizAnswers,
): string[] {
  const selectedIds = answers.selections[question.id] ?? [];
  const labels: string[] = [];
  for (const id of selectedIds) {
    if (id === 'other') {
      const custom = (answers.otherText[question.id] ?? '').trim();
      if (custom) labels.push(`Other: ${custom}`);
    } else {
      const found = question.options.find((opt) => opt.id === id);
      if (found) labels.push(found.label);
    }
  }
  return labels;
}

export function compileQuizToSubmissionPayload(
  answers: ContactQuizAnswers,
): ContactSubmissionPayload {
  const scopeLabels = resolveQuestionAnswerLabels(CONTACT_QUESTIONS[0], answers);
  const moodLabels = resolveQuestionAnswerLabels(CONTACT_QUESTIONS[1], answers);
  const timelineLabels = resolveQuestionAnswerLabels(CONTACT_QUESTIONS[2], answers);
  const budgetLabels = resolveQuestionAnswerLabels(CONTACT_QUESTIONS[3], answers);

  const category = scopeLabels.length > 0 ? scopeLabels.join(', ') : 'Creative Inquiry';
  const budget = budgetLabels.length > 0 ? budgetLabels.join(', ') : '';

  const parts = [
    scopeLabels.length > 0 ? `Scope: ${scopeLabels.join(', ')}` : '',
    moodLabels.length > 0 ? `Mood & Pacing: ${moodLabels.join(', ')}` : '',
    timelineLabels.length > 0 ? `Timeline: ${timelineLabels.join(', ')}` : '',
    budget ? `Budget: ${budget}` : '',
    answers.extraNotes.trim() ? `Notes: ${answers.extraNotes.trim()}` : '',
  ].filter(Boolean);

  return {
    fullName: answers.fullName.trim(),
    email: answers.email.trim(),
    category,
    budget,
    description: parts.join(' | '),
  };
}


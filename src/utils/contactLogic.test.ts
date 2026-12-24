import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGmailComposeUrl,
  buildMailtoHref,
  buildPhoneHref,
  buildWhatsAppUrl,
  compileQuizToSubmissionPayload,
  computeQuizProgress,
  createInitialQuizAnswers,
  toggleQuestionOption,
  TOTAL_CONTACT_STEPS,
  validateContactForm,
  validateQuizStep,
} from './contactLogic';
import type { ContactInfo } from '../types/portfolio';

test('validateContactForm rejects empty or invalid inputs', () => {
  const result = validateContactForm({
    fullName: 'A',
    email: 'invalid-email',
    category: '',
    budget: '',
    description: 'short',
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.fullName);
  assert.ok(result.errors.email);
  assert.ok(result.errors.category);
  assert.ok(result.errors.description);
});

test('validateContactForm accepts complete valid inquiry', () => {
  const result = validateContactForm({
    fullName: 'Aarav Mehta',
    email: 'aarav@studio.example',
    category: 'Video Editing',
    budget: '$1,500 - $3,000',
    description: 'Looking for a 60-second cinematic launch film edit with color grade.',
  });
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
});

test('buildWhatsAppUrl formats digits and encodes message payload including visitor Gmail', () => {
  const url = buildWhatsAppUrl('+91 78424 54103', {
    fullName: 'Riya',
    email: 'riya@gmail.com',
    category: 'Graphic Design',
    budget: '$500 – $1,500',
    description: 'Scope: Graphic Design | Mood & Pacing: Dark & Cinematic | Timeline: This Month | Budget: $500 – $1,500',
  });
  assert.ok(url.startsWith('https://wa.me/917842454103?text='));
  assert.ok(url.includes('Riya'));
  assert.ok(url.includes('riya%40gmail.com'));
  assert.ok(url.includes('Graphic%20Design'));
  assert.ok(url.includes('Dark%20%26%20Cinematic'));
});

test('buildPhoneHref, buildMailtoHref, and buildGmailComposeUrl preserve clean schemes and include full inquiry details', () => {
  const contact: ContactInfo = {
    whatsappNumber: '+917842454103',
    whatsappDisplay: '+91 78424 54103',
    phoneNumber: '+91 78424 54103',
    email: '24creativespace@gmail.com',
    instagramUrl: 'https://www.instagram.com/24creativespace?avpt=eTV6NngyeW5oNGU5',
    youtubeUrl: 'https://youtube.com/@24creativespace?si=VBFjoHc6utaAghsG',
    facebookUrl: 'https://www.facebook.com/share/1AFToE8xrz/?mibextid=wwXIfr',
    locationLabel: 'Creative Studio',
  };
  assert.equal(buildPhoneHref(contact.phoneNumber), 'tel:+917842454103');
  assert.equal(
    buildMailtoHref(contact),
    'mailto:24creativespace@gmail.com?subject=Project%20Inquiry%20%E2%80%94%2024%20Creative%20Space',
  );

  const mailtoWithBody = buildMailtoHref(contact, 'Hello\r\nBcc:evil@example.com', {
    fullName: 'Riya',
    email: 'riya@gmail.com',
    category: 'Video & Reels',
    description: 'Need a launch reel edit.',
  });
  const subjectPart = mailtoWithBody.split('&body=')[0];
  assert.ok(!subjectPart.includes('%0D') && !subjectPart.includes('%0A'));
  assert.ok(mailtoWithBody.includes('body='));
  assert.ok(mailtoWithBody.includes('riya%40gmail.com'));

  const gmailUrl = buildGmailComposeUrl(contact, {
    fullName: 'Riya',
    email: 'riya@gmail.com',
    category: 'Video & Reels',
    description: 'Need a launch reel edit.',
  });
  assert.ok(gmailUrl.startsWith('https://mail.google.com/mail/?view=cm&fs=1&to=24creativespace%40gmail.com&su='));
  assert.ok(gmailUrl.includes('riya%40gmail.com'));
  assert.ok(gmailUrl.includes('Need%20a%20launch%20reel%20edit.'));
});

test('computeQuizProgress calculates clamped step labels and percentages', () => {
  assert.deepEqual(computeQuizProgress(0), {
    percent: 20,
    stepNumber: 1,
    label: 'Question 01 / 05',
  });
  assert.deepEqual(computeQuizProgress(TOTAL_CONTACT_STEPS - 1), {
    percent: 100,
    stepNumber: 5,
    label: 'Question 05 / 05',
  });
  assert.equal(computeQuizProgress(99).percent, 100);
});

test('toggleQuestionOption supports multi-select and single-select with Others', () => {
  const multi1 = toggleQuestionOption([], 'video-editing', true);
  const multi2 = toggleQuestionOption(multi1, 'other', true);
  assert.deepEqual(multi2, ['video-editing', 'other']);
  const multi3 = toggleQuestionOption(multi2, 'video-editing', true);
  assert.deepEqual(multi3, ['other']);

  const single1 = toggleQuestionOption(['rush-72h'], 'one-two-weeks', false);
  assert.deepEqual(single1, ['one-two-weeks']);
  const singleOff = toggleQuestionOption(single1, 'one-two-weeks', false);
  assert.deepEqual(singleOff, []);
});

test('validateQuizStep enforces option selection, Other custom text, and final details', () => {
  const answers = createInitialQuizAnswers();
  assert.equal(validateQuizStep(0, answers).valid, false);

  answers.selections.projectType = ['other'];
  assert.equal(validateQuizStep(0, answers).valid, false);

  answers.otherText.projectType = 'Interactive 3D title sequence';
  assert.equal(validateQuizStep(0, answers).valid, true);

  assert.equal(validateQuizStep(4, answers).valid, false);
  answers.fullName = 'Kabir Rao';
  answers.email = 'kabir@studio.example';
  assert.equal(validateQuizStep(4, answers).valid, true);
});

test('compileQuizToSubmissionPayload produces a valid ContactSubmissionPayload', () => {
  const answers = createInitialQuizAnswers('GRAPHIC DESIGN');
  answers.selections.visualMood = ['atmospheric-noir', 'other'];
  answers.otherText.visualMood = 'Anamorphic lens reflections';
  answers.selections.timeline = ['one-two-weeks'];
  answers.selections.budget = ['1500-4000'];
  answers.fullName = 'Maya Lin';
  answers.email = 'maya@example.com';
  answers.extraNotes = 'Theatrical vertical and 16:9 adaptations needed.';

  const payload = compileQuizToSubmissionPayload(answers);
  assert.ok(payload.category.includes('Movie Posters'));
  assert.equal(payload.budget, '$1,500 – $4,000');
  assert.ok(payload.description.includes('Anamorphic lens reflections'));
  assert.ok(payload.description.includes('1 – 2 Weeks'));

  const validation = validateContactForm(payload);
  assert.equal(validation.valid, true);
});


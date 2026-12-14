import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateContactField,
  validateAllContactFields,
  toggleServiceSelection,
  buildContactPayload,
} from './contactValidation';

test('validateContactField validates first_name, email, and message', () => {
  assert.equal(validateContactField('first_name', '  '), 'Please enter your first name.');
  assert.equal(validateContactField('first_name', 'Mitchell'), '');

  assert.equal(validateContactField('email', ''), 'Please enter your email address.');
  assert.equal(
    validateContactField('email', 'not-an-email'),
    'That email does not look right. Check for a missing @ or a typo.'
  );
  assert.equal(validateContactField('email', 'hello@nexorastudios.com'), '');

  assert.equal(validateContactField('message', ''), 'Please tell me a bit about your project.');
  assert.equal(
    validateContactField('message', 'short'),
    'A little more detail helps. Write at least 10 characters.'
  );
  assert.equal(validateContactField('message', 'We need a new website designed and built.'), '');
});

test('validateAllContactFields returns errors for all invalid fields', () => {
  const errors = validateAllContactFields({
    first_name: '',
    email: 'bad',
    message: 'hi',
  });
  assert.ok(errors.first_name);
  assert.ok(errors.email);
  assert.ok(errors.message);
});

test('toggleServiceSelection enforces exclusive "not-sure" behavior', () => {
  let selected: string[] = [];
  selected = toggleServiceSelection(selected, 'ux-design', true);
  selected = toggleServiceSelection(selected, 'web-development', true);
  assert.deepEqual(selected, ['ux-design', 'web-development']);

  selected = toggleServiceSelection(selected, 'not-sure', true);
  assert.deepEqual(selected, ['not-sure']);

  selected = toggleServiceSelection(selected, 'ux-design', true);
  assert.deepEqual(selected, ['ux-design']);
});

test('buildContactPayload formats visible labels and defaults', () => {
  const payload = buildContactPayload({
    first_name: ' Jane ',
    last_name: ' Doe ',
    email: ' jane@acme.com ',
    company: '',
    project_size: 'larger',
    message: ' Looking for a redesign and build. ',
    services: ['ux-design', 'web-development'],
  });

  assert.equal(payload.name, 'Jane Doe');
  assert.equal(payload.company, '-');
  assert.equal(payload.project_size, 'Larger project (from ₹15,000)');
  assert.equal(payload.services, 'UX Design, Web Development');
});

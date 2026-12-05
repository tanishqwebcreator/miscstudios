export type ContactFieldName = 'first_name' | 'email' | 'message';

export interface ContactFormValues {
  first_name: string;
  last_name: string;
  email: string;
  company: string;
  project_size: '' | 'small' | 'larger' | 'unknown';
  message: string;
  services: string[];
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const MESSAGE_MIN = 10;

export const PROJECT_SIZE_LABELS: Record<string, string> = {
  small: 'Small project (from ₹8,000)',
  larger: 'Larger project (from ₹15,000)',
  unknown: 'Not sure yet',
};

export const SERVICE_OPTIONS = [
  {
    value: 'ux-design',
    name: 'UX Design',
    desc: 'Research-led flows and interfaces.',
  },
  {
    value: 'web-development',
    name: 'Web Development',
    desc: 'Fast, resilient sites and web apps.',
  },
  {
    value: 'not-sure',
    name: 'Not sure yet',
    desc: 'Help me figure out what I need.',
  },
] as const;

export function validateContactField(name: ContactFieldName, rawValue: string): string {
  const v = rawValue.trim();
  if (name === 'first_name') {
    return v ? '' : 'Please enter your first name.';
  }
  if (name === 'email') {
    if (!v) return 'Please enter your email address.';
    if (!EMAIL_RE.test(v)) {
      return 'That email does not look right. Check for a missing @ or a typo.';
    }
    return '';
  }
  if (name === 'message') {
    if (!v) return 'Please tell me a bit about your project.';
    if (v.length < MESSAGE_MIN) {
      return `A little more detail helps. Write at least ${MESSAGE_MIN} characters.`;
    }
    return '';
  }
  return '';
}

export function validateAllContactFields(values: Pick<ContactFormValues, ContactFieldName>): Record<ContactFieldName, string> {
  return {
    first_name: validateContactField('first_name', values.first_name),
    email: validateContactField('email', values.email),
    message: validateContactField('message', values.message),
  };
}

export function toggleServiceSelection(current: string[], toggled: string, checked: boolean): string[] {
  if (toggled === 'not-sure') {
    return checked ? ['not-sure'] : [];
  }
  const withoutNotSure = current.filter((v) => v !== 'not-sure' && v !== toggled);
  return checked ? [...withoutNotSure, toggled] : withoutNotSure;
}

export function buildContactPayload(values: ContactFormValues) {
  const first = values.first_name.trim();
  const last = values.last_name.trim();
  const serviceNames = values.services
    .map((val) => SERVICE_OPTIONS.find((s) => s.value === val)?.name)
    .filter((name): name is NonNullable<typeof name> => Boolean(name));

  return {
    first_name: first,
    last_name: last,
    name: [first, last].filter(Boolean).join(' '),
    company: values.company.trim() || '-',
    email: values.email.trim(),
    message: values.message.trim(),
    services: serviceNames.length ? serviceNames.join(', ') : 'Not specified',
    project_size: PROJECT_SIZE_LABELS[values.project_size] || 'Not specified',
  };
}

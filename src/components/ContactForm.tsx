import React, { useEffect, useRef, useState } from 'react';
import {
  SERVICE_OPTIONS,
  buildContactPayload,
  toggleServiceSelection,
  validateAllContactFields,
  validateContactField,
  type ContactFieldName,
  type ContactFormValues,
} from '../utils/contactValidation';

interface ContactFormProps {
  selectedSizeRequest: { size: '' | 'small' | 'larger' | 'unknown'; seq: number };
}

type SubmitState = 'idle' | 'sending' | 'sent' | 'error';
type StatusKind = 'none' | 'success' | 'demo' | 'error';

const INITIAL_VALUES: ContactFormValues = {
  first_name: '',
  last_name: '',
  email: '',
  company: '',
  project_size: '',
  message: '',
  services: [],
};

export const ContactForm: React.FC<ContactFormProps> = ({ selectedSizeRequest }) => {
  const [values, setValues] = useState<ContactFormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<Record<ContactFieldName, string>>({
    first_name: '',
    email: '',
    message: '',
  });
  const [submitState, setSubmitState] = useState<SubmitState>('idle');
  const [status, setStatus] = useState<{ text: string; kind: StatusKind }>({
    text: '',
    kind: 'none',
  });

  const firstInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const messageInputRef = useRef<HTMLTextAreaElement>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    if (selectedSizeRequest.seq > 0) {
      setValues((prev) => ({ ...prev, project_size: selectedSizeRequest.size }));
    }
  }, [selectedSizeRequest]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const notSureSelected = values.services.includes('not-sure');

  const handleRequiredBlur = (name: ContactFieldName, rawVal: string) => {
    if (!rawVal.trim()) return;
    const msg = validateContactField(name, rawVal);
    setErrors((prev) => ({ ...prev, [name]: msg }));
  };

  const handleRequiredChange = (name: ContactFieldName, nextVal: string) => {
    setValues((prev) => ({ ...prev, [name]: nextVal }));
    if (errors[name]) {
      const msg = validateContactField(name, nextVal);
      setErrors((prev) => {
        const updated = { ...prev, [name]: msg };
        if (!updated.first_name && !updated.email && !updated.message && status.kind === 'error') {
          setStatus({ text: '', kind: 'none' });
        }
        return updated;
      });
    }
  };

  const handleServiceToggle = (value: string, checked: boolean) => {
    setValues((prev) => ({
      ...prev,
      services: toggleServiceSelection(prev.services, value, checked),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitState === 'sending') return;

    const validation = validateAllContactFields(values);
    setErrors(validation);

    const invalidFields = (['first_name', 'email', 'message'] as ContactFieldName[]).filter(
      (key) => Boolean(validation[key])
    );

    if (invalidFields.length > 0) {
      setStatus({
        text:
          invalidFields.length === 1
            ? 'Please fix the highlighted field.'
            : 'Please fix the highlighted fields.',
        kind: 'error',
      });
      const firstInvalid = invalidFields[0];
      if (firstInvalid === 'first_name') firstInputRef.current?.focus();
      else if (firstInvalid === 'email') emailInputRef.current?.focus();
      else messageInputRef.current?.focus();
      return;
    }

    setSubmitState('sending');
    setStatus({ text: '', kind: 'none' });

    try {
      const payload = buildContactPayload(values);
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const body = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        mode?: 'live' | 'demo';
        error?: string;
      };

      if (!res.ok || !body.ok) {
        const msg =
          res.status === 429
            ? 'Your message was just sent. Please wait a few seconds before sending another.'
            : body.error ||
              'Something went wrong sending your message. Please try again in a moment.';
        setStatus({ text: msg, kind: 'error' });
        setSubmitState('error');
        const t = window.setTimeout(() => setSubmitState('idle'), 600);
        timersRef.current.push(t);
        return;
      }

      setValues(INITIAL_VALUES);
      setErrors({ first_name: '', email: '', message: '' });

      if (body.mode === 'demo') {
        setStatus({
          text: 'Demo mode active: enquiry validated cleanly (no live email was sent because EmailJS environment credentials are not configured on this server).',
          kind: 'demo',
        });
      } else {
        setStatus({
          text: 'Thanks, your message is on its way. I’ll get back to you the same day.',
          kind: 'success',
        });
      }

      setSubmitState('sent');
      const t = window.setTimeout(() => setSubmitState('idle'), 3200);
      timersRef.current.push(t);
    } catch {
      setStatus({
        text: 'Something went wrong sending your message. Please try again in a moment.',
        kind: 'error',
      });
      setSubmitState('error');
      const t = window.setTimeout(() => setSubmitState('idle'), 600);
      timersRef.current.push(t);
    }
  };

  const buttonClassName = [
    'btn',
    'cform__submit',
    submitState === 'sending' ? 'is-sending' : '',
    submitState === 'sent' ? 'is-sent' : '',
    submitState === 'error' ? 'is-error' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section
      className="section"
      id="contact"
      data-surface="light"
      aria-labelledby="contact-title"
    >
      <div className="shell contact">
        <div className="contact__head">
          <span className="eyebrow">Contact</span>
          <h2 className="t-display lines" id="contact-title" data-reveal="">
            <span>
              <span>Another question?</span>
            </span>
            <span>
              <span className="soft">Let’s talk.</span>
            </span>
          </h2>
          <p className="section__aside">
            Got a project, or just a question about one? Send it over and I’ll get back to you
            the same day.
          </p>
          <div className="avatars" role="img" aria-label="Tanishq Sharma">
            <span className="avatar">
              <img
                src="/assets/aistudio/download_ae41be08.jpg"
                alt=""
                width={128}
                height={128}
                loading="lazy"
              />
            </span>
          </div>
          <ul className="contact__facts">
            <li className="status">Available for new projects</li>
            <li>Reply the same day</li>
          </ul>
        </div>

        <div className="contact__form" data-reveal="">
          <form className="cform" id="contact-form" noValidate onSubmit={handleSubmit}>
            <div className="cform__row">
              <div className={`cfield${errors.first_name ? ' is-invalid' : ''}`}>
                <label className="cfield__label" htmlFor="cf-first">
                  First name
                </label>
                <input
                  ref={firstInputRef}
                  id="cf-first"
                  name="first_name"
                  type="text"
                  placeholder="First name"
                  autoComplete="given-name"
                  required
                  aria-describedby="cf-first-error"
                  aria-invalid={errors.first_name ? 'true' : undefined}
                  value={values.first_name}
                  onChange={(e) => handleRequiredChange('first_name', e.target.value)}
                  onBlur={(e) => handleRequiredBlur('first_name', e.target.value)}
                />
                <p className="cfield__error" id="cf-first-error">
                  {errors.first_name}
                </p>
              </div>

              <div className="cfield">
                <label className="cfield__label" htmlFor="cf-last">
                  Last name
                </label>
                <input
                  id="cf-last"
                  name="last_name"
                  type="text"
                  placeholder="Last name"
                  autoComplete="family-name"
                  value={values.last_name}
                  onChange={(e) => setValues((prev) => ({ ...prev, last_name: e.target.value }))}
                />
              </div>
            </div>

            <div className="cform__row">
              <div className={`cfield${errors.email ? ' is-invalid' : ''}`}>
                <label className="cfield__label" htmlFor="cf-email">
                  Work email
                </label>
                <input
                  ref={emailInputRef}
                  id="cf-email"
                  name="email"
                  type="email"
                  placeholder="name@company.com"
                  autoComplete="email"
                  required
                  aria-describedby="cf-email-error"
                  aria-invalid={errors.email ? 'true' : undefined}
                  value={values.email}
                  onChange={(e) => handleRequiredChange('email', e.target.value)}
                  onBlur={(e) => handleRequiredBlur('email', e.target.value)}
                />
                <p className="cfield__error" id="cf-email-error">
                  {errors.email}
                </p>
              </div>

              <div className="cfield">
                <label className="cfield__label" htmlFor="cf-company">
                  Company name
                </label>
                <input
                  id="cf-company"
                  name="company"
                  type="text"
                  placeholder="Company name"
                  autoComplete="organization"
                  value={values.company}
                  onChange={(e) => setValues((prev) => ({ ...prev, company: e.target.value }))}
                />
              </div>
            </div>

            <div className="cfield">
              <label className="cfield__label" htmlFor="cf-size">
                Project size
              </label>
              <span className="cfield__select">
                <select
                  id="cf-size"
                  name="project_size"
                  value={values.project_size}
                  onChange={(e) =>
                    setValues((prev) => ({
                      ...prev,
                      project_size: e.target.value as ContactFormValues['project_size'],
                    }))
                  }
                >
                  <option value="">Choose a project size</option>
                  <option value="small">Small project (from ₹8,000)</option>
                  <option value="larger">Larger project (from ₹15,000)</option>
                  <option value="unknown">Not sure yet</option>
                </select>
              </span>
            </div>

            <div className={`cfield${errors.message ? ' is-invalid' : ''}`}>
              <label className="cfield__label" htmlFor="cf-message">
                Message
              </label>
              <textarea
                ref={messageInputRef}
                id="cf-message"
                name="message"
                rows={4}
                placeholder="Tell me a bit about your project…"
                required
                aria-describedby="cf-message-error"
                aria-invalid={errors.message ? 'true' : undefined}
                value={values.message}
                onChange={(e) => handleRequiredChange('message', e.target.value)}
                onBlur={(e) => handleRequiredBlur('message', e.target.value)}
              />
              <p className="cfield__error" id="cf-message-error">
                {errors.message}
              </p>
            </div>

            <fieldset className="cservice">
              <legend className="cservice__legend">
                What services do you need?{' '}
                <span className="cservice__hint">(select all that apply)</span>
              </legend>
              <div className="cservice__grid">
                {SERVICE_OPTIONS.map((opt) => {
                  const checked = values.services.includes(opt.value);
                  const disabled = opt.value !== 'not-sure' && notSureSelected;
                  return (
                    <label key={opt.value} className="cservice__card">
                      <input
                        type="checkbox"
                        name="service"
                        value={opt.value}
                        checked={checked}
                        disabled={disabled}
                        onChange={(e) => handleServiceToggle(opt.value, e.target.checked)}
                      />
                      <span className="cservice__name">{opt.name}</span>
                      <span className="cservice__desc">{opt.desc}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="cform__foot">
              <button
                type="submit"
                className={buttonClassName}
                data-variant="primary"
                disabled={submitState === 'sending' || submitState === 'sent'}
              >
                <span className="btn__copy cform__labels">
                  <span className="btn__label cform__submit-label">Send message</span>
                  <span
                    className="btn__label cform__state cform__state--sending"
                    aria-hidden="true"
                  >
                    Sending<i>.</i>
                    <i>.</i>
                    <i>.</i>
                  </span>
                  <span className="btn__label cform__state cform__state--sent" aria-hidden="true">
                    Message sent
                  </span>
                </span>
                <span className="btn__reveal" aria-hidden="true">
                  <span className="btn__copy">
                    <span className="btn__label">Send message</span>
                  </span>
                </span>
                <span className="btn__arrow" aria-hidden="true">
                  <svg
                    className="cform__icon cform__icon--arrow"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3 8h10M9 4l4 4-4 4" />
                  </svg>
                  <svg className="cform__icon cform__icon--spin" viewBox="0 0 24 24" fill="none">
                    <circle
                      cx="12"
                      cy="12"
                      r="8.5"
                      stroke="currentColor"
                      strokeOpacity=".2"
                      strokeWidth="2.2"
                    />
                    <path
                      d="M12 3.5a8.5 8.5 0 0 1 8.5 8.5"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  </svg>
                  <svg
                    className="cform__icon cform__icon--check"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3.5 8.4l2.9 2.9 6.1-6.6" />
                  </svg>
                </span>
              </button>

              <p
                className={`cform__status${
                  status.kind === 'success'
                    ? ' is-success'
                    : status.kind === 'demo'
                    ? ' is-demo'
                    : status.kind === 'error'
                    ? ' is-error'
                    : ''
                }`}
                role="status"
                aria-live="polite"
              >
                {status.text}
              </p>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
};

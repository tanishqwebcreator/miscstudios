export interface PricingPlan {
  id: 'small' | 'larger' | 'unknown';
  className: string;
  name: string;
  badge?: string;
  fromLabel: string;
  amount: string;
  unit?: string;
  isTextAmount?: boolean;
  description: string;
  features: string[];
  ctaLabel: string;
  variant: 'grey' | 'primary' | 'ink';
}

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: 'small',
    className: 'plan--small',
    name: 'Small project',
    fromLabel: 'From',
    amount: '₹8,000',
    unit: '/project',
    description:
      'A landing page or small site, designed and built by one person. One fixed price for the whole project.',
    features: [
      'Custom visual design, built to match',
      'Up to 5 pages, fully responsive',
      'Fast, accessible and SEO-ready',
      'Two rounds of feedback',
      'Launch, handover and one week of support',
    ],
    ctaLabel: 'Start a small project',
    variant: 'grey',
  },
  {
    id: 'larger',
    className: 'plan--large',
    name: 'Larger project',
    badge: 'Research to launch',
    fromLabel: 'From',
    amount: '₹15,000',
    unit: '/project',
    description:
      'A full website or web app, from research to launch. Everything in the small project, plus:',
    features: [
      'User research & flows',
      'Visual design & design system',
      'CMS (Storyblok), backend & APIs',
      'GSAP & 3D animation',
    ],
    ctaLabel: 'Start a larger project',
    variant: 'primary',
  },
  {
    id: 'unknown',
    className: 'plan--custom',
    name: 'Custom project',
    fromLabel: 'Price',
    amount: 'On request',
    isTextAmount: true,
    description:
      'Not sure what you need yet, or it does not fit a package? We work out the scope together first, then you get a price.',
    features: [
      'Free intro call',
      'Scope & plan worked out together',
      'Fixed quote before anything starts',
      'Any mix of design and build',
      'No obligation',
    ],
    ctaLabel: 'Ask for a quote',
    variant: 'ink',
  },
];

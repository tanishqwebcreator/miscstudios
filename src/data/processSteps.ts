export interface ProcessStepData {
  step: string;
  label: string;
  title: string;
  description: string;
  tags: string[];
  iconPath: string;
  link?: { label: string; href: string };
}

export const PROCESS_STEPS: ProcessStepData[] = [
  {
    step: '01',
    label: 'Step 01',
    title: 'Intro call',
    description:
      'A free, no-obligation call about what you need, who it is for, and your budget and timeline.',
    tags: ['Free call', 'Goals', 'Budget'],
    iconPath: 'M4.5 5.5h15v10h-8l-4 3.5v-3.5h-3z',
  },
  {
    step: '02',
    label: 'Step 02',
    title: 'Scope & quote',
    description:
      'I write down what gets built, when, and for how much. You get a fixed quote before any work starts.',
    tags: ['Scope', 'Planning', 'Fixed quote'],
    iconPath: 'M5 3.5H19V20.5H5Z M8.5 10l1.4 1.4L13 8.5 M8 15h8 M8 17.5h5',
  },
  {
    step: '03',
    label: 'Step 03',
    title: 'Design',
    description:
      'Flows and wireframes first, then the full visual design. You get two rounds of feedback before anything is built.',
    tags: ['Wireframes', 'Visual design', 'Feedback'],
    iconPath: 'M3.5 4.5H10.5V11.5H3.5Z M3.5 14H10.5V19.5H3.5Z M13.5 4.5H20.5V19.5H13.5Z',
    link: { label: 'More on UX design', href: 'detail-pages/services/ux-design' },
  },
  {
    step: '04',
    label: 'Step 04',
    title: 'Build',
    description:
      'I build the design to match. It is tested on phone, tablet and desktop, with accessibility and security checked along the way.',
    tags: ['Frontend', 'Backend', 'Testing'],
    iconPath: 'M9 8l-4 4 4 4M15 8l4 4-4 4',
    link: { label: 'More on development', href: 'detail-pages/services/web-development' },
  },
  {
    step: '05',
    label: 'Step 05',
    title: 'Launch & support',
    description:
      'The site goes live and you get the keys, including CMS training if needed. I stay available for one week after launch.',
    tags: ['Launch', 'Handover', 'Support'],
    iconPath:
      'M12 2.5c3.2 2.6 4.8 6 4.8 10.2l-2.3 3.8h-5l-2.3-3.8C7.2 8.5 8.8 5.1 12 2.5Z M10.5 9.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0 M9.5 16.5L7 20 M14.5 16.5L17 20 M12 18v3.5',
  },
];

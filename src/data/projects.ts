export interface ProjectItem {
  id: string;
  title: string;
  tag: string;
  img: string | null;
  href: string;
  slot?: boolean;
  summary: string;
  deliverables: string[];
}

export const PROJECTS: ProjectItem[] = [
  {
    id: 'velora-horizon',
    title: 'VELORA — Open Roads',
    tag: '3D Driving Experience · 2026',
    img: '/assets/projects/velora-horizon.png',
    href: 'https://velora-horizon-tanishq.tanishqoptif.chatgpt.site',
    summary:
      'An interactive 3D open-roads driving experience featuring free-roam city streets, garage customization, weather states, and atmospheric editorial typography.',
    deliverables: ['3D WebGL World', 'Vehicle Handling', 'Garage Explorer', 'UI Direction'],
  },
  {
    id: 'mulesend',
    title: 'MuleSend',
    tag: 'Messenger Platform · 2026',
    img: '/assets/projects/mulesend.png',
    href: 'https://mulesend-messenger.tanishqoptif.chatgpt.site/',
    summary:
      'A sleek emerald-accented web messenger and inbox platform designed around focused real-time communication and a clean dark interface.',
    deliverables: ['Product Design', 'Auth Experience', 'Real-Time Messaging', 'Frontend Build'],
  },
  {
    id: 'predicttrade',
    title: 'PredictTrade',
    tag: 'AI Financial Intelligence · 2026',
    img: '/assets/projects/predicttrade.png',
    href: 'https://predicttrade.ai.studio',
    summary:
      'AI-powered startup and market funding intelligence platform benchmarking pre-seed to Series A readiness with deterministic metrics and live scoring.',
    deliverables: ['AI Benchmarking', 'Readiness Scoring', 'Visual Identity', 'Full-Stack App'],
  },
  {
    id: 'iis-institute',
    title: 'IIS Institute',
    tag: 'EdTech Platform · 2026',
    img: '/assets/projects/iis-institute.png',
    href: 'https://iisinstitute1.lovable.app',
    summary:
      'Bilingual learning hub combining CBSE chapter-wise solutions, spoken English courses, and interactive translation games for classes 6 through 12.',
    deliverables: ['Educational UX', 'Interactive Games', 'Bilingual Content', 'Responsive Web'],
  },
  {
    id: 'iis-connect',
    title: 'IIS Connect',
    tag: 'Parent–Teacher Portal · 2026',
    img: '/assets/projects/iis-connect.png',
    href: 'https://iisconnect.lovable.app',
    summary:
      'School communication portal connecting parents, teachers, and students with instant visibility into attendance, test marks, homework, and fees.',
    deliverables: ['Portal Architecture', 'Role Dashboards', 'Mobile-First UI', 'Progress Tracking'],
  },
  {
    id: 'screw-service-master',
    title: 'Screw Service Master',
    tag: 'Business SaaS · 2026',
    img: '/assets/projects/ssm.png',
    href: 'https://ssm1.lovable.app',
    summary:
      'Operations and CRM management platform uniting customer enquiries, scheduled follow-ups, GPS office attendance, GST quotations, and payment ledgers.',
    deliverables: ['CRM Workflows', 'GST Quotations', 'GPS Attendance', 'Operations UI'],
  },
  {
    id: 'coreteam',
    title: 'CoreTeam AI',
    tag: 'AI Command Platform · 2026',
    img: '/assets/projects/coreteam.png',
    href: 'https://coreteam.ai.studio/',
    summary:
      'Executive command center orchestrating multidisciplinary AI department heads, verified research streams, risk matrices, and founder approval gates.',
    deliverables: ['Command Center UI', 'Approval Engine', 'Multi-Agent Telemetry', 'System Architecture'],
  },
  {
    id: 'nexora-studios',
    title: 'Nexora Studios',
    tag: 'Digital Studio · 2026',
    img: '/assets/projects/nexora-studios.png',
    href: 'https://nexorastudios.ai.studio',
    summary:
      'Flagship creative engineering studio showcase uniting full-stack web development, e-commerce systems, custom web applications, and interactive 3D craft.',
    deliverables: ['Brand Flagship', '3D Showcase', 'Interactive Motion', 'Lead Conversion'],
  },
  {
    id: 'your-project',
    title: 'Start a project',
    tag: 'Free intro call',
    img: null,
    href: '#contact',
    slot: true,
    summary: 'Your project could be next. Start with a free, no-obligation intro call.',
    deliverables: ['Intro Call', 'Fixed Quote', 'Design & Build'],
  },
];

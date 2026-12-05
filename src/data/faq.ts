export interface FaqItem {
  question: string;
  parts: Array<{ text: string; strong?: boolean }>;
}

export interface FaqGroup {
  title: string;
  items: FaqItem[];
}

export const FAQ_GROUPS: FaqGroup[] = [
  {
    title: 'How it works',
    items: [
      {
        question: 'How does a project start?',
        parts: [
          { text: 'With a ' },
          { text: 'free, no-obligation intro call', strong: true },
          {
            text: '. We talk about what you need, who it is for, and your budget and timeline. After that I write down the scope and send a fixed quote.',
          },
        ],
      },
      {
        question: 'Who will I be working with?',
        parts: [
          {
            text: 'With me, Tanishq. I design and build every project myself, so the person you brief is the person who makes it.',
          },
        ],
      },
      {
        question: 'How much say do I have in the design?',
        parts: [
          {
            text: 'A lot. Flows and wireframes come first, then the full visual design. You get ',
          },
          { text: 'two rounds of feedback', strong: true },
          { text: ' before anything is built.' },
        ],
      },
    ],
  },
  {
    title: 'Pricing',
    items: [
      {
        question: 'What does a website cost?',
        parts: [
          { text: 'A small project starts at ' },
          { text: '₹8,000', strong: true },
          { text: ' and a larger one at ' },
          { text: '₹15,000', strong: true },
          {
            text: '. If it doesn’t fit either, we work out the scope together and you get a price on request.',
          },
        ],
      },
      {
        question: 'Is the price fixed?',
        parts: [
          { text: 'Yes. I write down what gets built, when, and for how much. You get ' },
          { text: 'a fixed quote before any work starts', strong: true },
          { text: '.' },
        ],
      },
    ],
  },
];

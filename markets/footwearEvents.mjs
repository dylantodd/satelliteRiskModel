// Public milestones for a retrospective replay. Closing dates describe the
// transactions themselves. The effect on each company remains unknown.
export const events = [
  {
    id: 'skechers',
    name: 'Skechers',
    title: '3G Capital acquires Skechers',
    kind: 'reported',
    category: 'Competitor ownership',
    description: 'Skechers moved to private ownership. The effect on pricing or market share is unknown.',
    start: '2025-05-05',
    end: '2025-09-12',
    scope: 'market',
    sources: [
      { label: 'Agreement announced', url: 'https://www.sec.gov/Archives/edgar/data/1065837/000119312525112159/d943603dex991.htm' },
      { label: 'Skechers confirms closing', url: 'https://about.skechers.com/press-release/3g-capital-completes-acquisition-of-skechers' },
    ],
  },
  {
    id: 'footlocker',
    name: 'Foot Locker',
    title: 'DICK’S Sporting Goods acquires Foot Locker',
    kind: 'reported',
    category: 'Retail consolidation',
    description: 'Two footwear retailers came under common ownership. A brand’s wholesale totals alone cannot reveal its sales through these retailers.',
    start: '2025-05-15',
    end: '2025-09-08',
    scope: 'market',
    sources: [
      { label: 'Agreement announced', url: 'https://investors.dicks.com/news/press-releases/news-details/2025/DICKS-Sporting-Goods-to-Acquire-Foot-Locker-to-Create-a-Global-Leader-in-the-Sports-Retail-Industry/default.aspx' },
      { label: 'DICK’S confirms closing', url: 'https://investors.dicks.com/news/press-releases/news-details/2025/DICKS-Sporting-Goods-Completes-Acquisition-of-Foot-Locker/' },
    ],
  },
];

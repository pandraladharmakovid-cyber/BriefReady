/**
 * Static ES-module mirror of tests/fixtures/requests.json so the in-browser
 * Live Proof Verifier (Tier S #2) can execute the full 15-sample benchmark
 * suite locally with zero network requests (enforced by tests/privacy.test.js).
 */
export const BENCHMARK_FIXTURES = [
  {
    id: 'vague-website',
    kind: 'vague',
    text: 'Hey, can you build a modern website for my business quickly? Make it clean and user-friendly. We can talk budget later. ASAP please.',
  },
  {
    id: 'detailed-site',
    kind: 'detailed',
    text: 'Build a 5-page website for my bakery. Must include a contact form, an online menu and a photo gallery. Budget under $500. Deadline: 15 January 2027. You will provide the content and images; I will approve the design. The project is done when the client signs off on the final design. Hosting on WordPress.',
  },
  {
    id: 'app-fitness',
    kind: 'vague',
    text: 'I want a nice mobile app for my fitness studio. It should be dynamic and engaging, maybe with some charts. Something premium looking, fast.',
  },
  {
    id: 'branding',
    kind: 'medium',
    text: 'Need a fresh logo and brand kit for my coffee shop. Professional but friendly style. You can source some ideas. Let me know the price.',
  },
  {
    id: 'contradictory',
    kind: 'contradictory',
    text: 'The website is due by 15 March 2026 and also needed next week. Budget is $200.',
  },
  {
    id: 'very-short',
    kind: 'short',
    text: 'Need a landing page.',
  },
  {
    id: 'budget-only',
    kind: 'medium',
    text: 'I need an online store, budget is around 1000 dollars.',
  },
  {
    id: 'responsibilities',
    kind: 'medium',
    text: 'We will write the copy; you supply hosting and domain.',
  },
  {
    id: 'vague-only',
    kind: 'vague',
    text: 'Make it look premium and user-friendly, ASAP.',
  },
  {
    id: 'conditional',
    kind: 'tricky',
    text: 'If possible, add a blog section. Maybe a shop too.',
  },
  {
    id: 'done-criteria',
    kind: 'medium',
    text: 'Build a portfolio site. The project is done when all pages are approved and sign-off is given.',
  },
  {
    id: 'dates-mixed',
    kind: 'detailed',
    text: 'Start on 2026-01-10, finish by 12/05/2026. Deliver a brochure and a poster.',
  },
  {
    id: 'constraints',
    kind: 'medium',
    text: 'Must work on mobile only, no WordPress. Responsive design required.',
  },
  {
    id: 'long-mixed',
    kind: 'long',
    text: 'Hi, we are a small clinic and we need a new website with 8 pages: home, about, services, team, pricing, blog, contact and a booking form. Please keep it clean and professional. The booking form must email the front desk. Budget is around $1200. We need a first draft by 3 March 2027 and full launch by 30 April 2027. You will provide the copy and photos of the team; we will approve within 5 working days. Hosting and domain will be bought by us. The project is done when the client signs off the final design and the booking form is tested.',
  },
  {
    id: 'duplicate-ish',
    kind: 'short',
    text: 'Create an admin dashboard with user roles. Deadline is Friday.',
  },
];

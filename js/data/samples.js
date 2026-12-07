/**
 * F3 — Sample request presets (one click loads a realistic client message).
 * Includes the exact Problem Statement prompt plus varied realistic messages,
 * and demo follow-up / reply samples for Scope-Creep & Reply Integration.
 * Static data only. Personal details are fictional.
 */
export const SAMPLES = [
  {
    id: 'official-prompt',
    label: 'Sample · Official prompt',
    text: 'Build a modern website quickly.',
  },
  {
    id: 'vague-website',
    label: 'Sample · Vague website',
    text: 'Hey, can you build a modern website for my business quickly? Make it clean and user-friendly. We can talk budget later. ASAP please.',
  },
  {
    id: 'vague-app',
    label: 'Sample · Vague app',
    text: 'I want a nice mobile app for my fitness studio. It should be dynamic and engaging, maybe with some charts. Something premium looking, fast.',
  },
  {
    id: 'vague-branding',
    label: 'Sample · Branding',
    text: 'Need a fresh logo and brand kit for my coffee shop. Professional but friendly style. You can source some ideas. Let me know the price.',
  },
  {
    id: 'contradictory-demo',
    label: 'Sample · Contradictions',
    text: 'Need a simple online store and mobile app. The website is due by 15 March 2027 and also needed next week. Hosting on WordPress, no WordPress plugins. Budget under $200.',
  },
  {
    id: 'detailed-site',
    label: 'Sample · Detailed website',
    text: 'Build a 5-page website for my bakery. Must include a contact form, an online menu and a photo gallery. Budget under $500. Deadline: 15 January 2027. You will provide the content and images; I will approve the design. The project is done when the client signs off on the final design. Hosting on WordPress.',
  },
  {
    id: 'chat-hinglish',
    label: 'Sample · WhatsApp / Hinglish',
    text: '[10:15 AM] Rahul: Hi, I need 3 logos and 2 banners plus a website with 5 pages kal tak.\n[10:16 AM] Me: Sure! Do you want WordPress? I usually charge around $1,200.\n[10:17 AM] Rahul: Budget is 1.5 lakh. Shayad a blog baad mein.',
  },
];

export const SAMPLE_FOLLOW_UP =
  'Quick update — can we also add an online store with Stripe checkout, a customer blog, and a booking system? Also we now need everything live ASAP by Friday within the same $500 budget.';

export const SAMPLE_CLIENT_REPLY =
  'Thanks for the clear questions! Here are our answers: We need 4 pages (Home, Services, About, Contact). It must include a contact form and a booking system. We will provide the text, logo and photos. Budget is $1,200 USD. Deadline: 28 February 2027. Hosting on Webflow. For design direction, our brand colours are navy and cream with a typography style guide. The project is done when all 4 pages are tested and sign-off is given.';

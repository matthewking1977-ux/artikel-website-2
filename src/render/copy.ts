/**
 * The copy deck (docs/07-content.md) as data. Every visible string on the site comes from here
 * or from /content/*.json. Keys match the {ids} in the page specs.
 * `*word*` marks the one italic phrase allowed per display line.
 *
 * Source tags are kept in comments: [C-POS] [C-PDF] [C-SITE] [MK] are client/Matt verbatim;
 * [NEW] and [REV] need client approval. [UI] marks functional interface labels (button and
 * field labels) that the copy deck doesn't cover. They're listed in PROGRESS.md for approval.
 */
export const copy = {
  brand: 'artikel:',
  tagline: 'Hospitality, told as an art form.', // [C-POS]

  nav: {
    story: 'Story', // [C-POS]
    image: 'Image',
    sound: 'Sound',
    stay: 'Stay',
    programme: 'The Programme', // [C-POS]
    about: 'About & Contact', // [NEW]
    checkin: 'Check in', // [NEW]
    skip: 'Skip the experience', // [NEW]
    menu: 'Menu', // [UI]
    close: 'Close', // [UI]
  },
  soundPill: { on: 'Sound on', off: 'Sound off' }, // [NEW]

  hero: {
    // Style guide p.6: copper is for "the single italic 'art' in the tagline". The copy deck sets
    // *told* in italic instead. We follow the style guide here; flagged in PROGRESS.md.
    tagline: 'Hospitality, told as an *art* form.', // [C-POS]
    statement:
      "artikel: is a brand storytelling practice for luxury hospitality. We tell a hotel's story through image, word and sound, and we stay to see that it's kept.", // [C-POS]
    scroll: 'Scroll', // [NEW]
  },

  story: {
    mark: '01 · Story',
    dark: 'Every hotel is seen before it is stayed in.', // [NEW]
    lensLabel: 'Focal length · aperture', // [UI] names the lens readout
    stops: [
      { focal: '135 mm', aperture: 'f/1.4', focus: 0.15, line: 'Tone of voice. How it sounds up close.' },
      {
        focal: '85 mm',
        aperture: 'f/1.8',
        focus: 0.4,
        line: "Written content. What the room says when you're reading.",
      },
      {
        focal: '50 mm',
        aperture: 'f/2',
        focus: 0.7,
        line: 'Brand narrative. The story the whole hotel tells.',
      },
      { focal: '24 mm', aperture: 'f/8', focus: 1, line: 'Positioning. Where it stands, and why.' },
    ], // [NEW]
    word: 'Story',
    def: 'Who the hotel is, and how it speaks.', // [C-POS]
    services: ['Positioning', 'Brand narrative', 'Naming', 'Tone of voice', 'Written content'], // [C-POS]
  },

  image: {
    mark: '02 · Image',
    word: 'Image',
    def: 'Pictures that make a promise the hotel can keep.', // [C-POS]
    services: ['Art direction', 'Hotel photography', 'Image libraries built to brief'], // [C-POS]
    roll: "Six frames. That's a morning's work for us.", // [NEW]
    hintDesktop: 'Click to take the shot.', // [NEW]
    hintMobile: 'Tap to take the shot.', // [NEW]
    save: 'Save your contact sheet', // [UI] saves the frames the visitor took as one picture
    hours: {
      dawn: { time: '06:10', line: 'Before the guests. The *light* we wait for.' },
      morning: { time: '08:40', line: "Shot as it's *lived*, not as it's staged." },
      midday: { time: '12:30', line: 'Hard light. *Nowhere* to hide.' },
      golden: { time: '17:20', line: 'Twenty minutes the whole *shoot* is planned around.' },
      dusk: { time: '18:45', line: 'The city switches on. So does the *room*.' },
      night: { time: '22:10', line: 'If the picture promises it, the room *keeps* it.' },
    }, // [NEW]
  },

  sound: {
    mark: '03 · Sound',
    word: 'Sound',
    def: 'What the hotel sounds like, breakfast to last orders.', // [C-POS]
    services: ['Music styling by space and time of day', 'Licensing guidance'], // [C-POS]
    off: 'Sound off',
    on: 'Sound on', // [NEW]
    hint: "Turn it on. We'll keep it low.", // [NEW]
  },

  stay: {
    mark: '04 · Stay',
    word: 'Stay',
    hero: 'Every hotel has one.', // [MK]
    instructionDesktop: 'Look closely.', // [NEW]
    instructionMobile: 'Tap to look closely.', // [NEW]
    pinchHint: 'Pinch to zoom. Drag to move.', // [NEW] needs approval
    def: 'Testing the experience against the story.', // [C-POS]
    services: ['Unannounced mystery stays', 'Written report', 'Recommendations'], // [C-POS]
    close: "From across the room, a fingerprint. Up close, the hotel's own words. We read every one.", // [NEW]
    aria: "A fingerprint whose ridges are lines of small text: a hotel's own words.", // [NEW]
  },

  checkin: {
    title: 'Ready to check in?', // [MK]
    intro: "Tell us about the hotel. We'll take it from there.", // [NEW]
    cardTitle: 'Guest registration', // [NEW]
    submit: 'Check in', // [NEW]
    success: "Your room is ready. We'll be in touch within one working day.", // [NEW] confirm (Q15)
  },

  form: {
    consent: 'Send me news from artikel:', // [C-PDF]
    consentTheH: 'Send me offers from The H Dubai', // [C-PDF]
    errorRequired: "We'll need this to get back to you.", // [NEW]
    errorEmail: "That email doesn't look quite right.", // [NEW]
    privacy: 'Privacy', // [C-SITE]
    // [UI] field labels from docs/04 §5, docs/05 §6 and §10
    checkinFields: {
      name: 'Name',
      property: 'Hotel or group',
      role: 'Your role',
      email: 'Email',
      phone: 'Telephone',
      services: 'Purpose of stay',
      servicesOptions: ['Story', 'Image', 'Sound', 'Stay', 'Not sure yet'],
      timing: 'Arrival',
      timingOptions: ['Now', 'Next quarter', 'Just looking'],
      message: 'Special requests',
      consent: 'Consent',
    },
  },

  practice: {
    title: 'One practice. Four ways in.', // [NEW]
    market: 'Luxury hotels are the only market we serve.', // [REV]
  },

  prog: {
    label: 'The Programme', // [C-POS]
    title: 'Our own exhibitions.', // [NEW]
    body: "artikel:'s own programme of photography exhibitions: proof that we can stage an experience people travel for. Every show is told by the artist. Their pictures, their story.", // [REV]
    cta1: 'See the exhibition', // [NEW]
    cta2: 'Book tickets', // [C-PDF]
    archive: 'From the archive', // [NEW]
  },

  voice: {
    label: 'The Voice', // [C-POS]
    title: 'The Image of Hospitality', // [C-POS]
    body: 'Where the thinking is published: the podcast, The Dubai Hospitality Table and the books.', // [REV]
    listen: 'Listen on', // [NEW] "Listen on YouTube · Spotify · Apple Podcasts"
    platforms: [
      { label: 'YouTube', href: 'https://www.youtube.com/@MarcCoxImage' },
      { label: 'Spotify', href: '#' },
      { label: 'Apple Podcasts', href: '#' },
    ],
    table: 'The Dubai Hospitality Table', // [C-POS]
    books: 'The books', // [C-POS]
  },

  said: { label: 'Said of us' }, // [NEW]

  footer: {
    visit: 'artikel UAE, Level 41, Emirates Towers, Sheikh Zayed Road, Dubai, UAE', // [C-SITE]
    email: 'contact@artikeluae.com', // [C-SITE]
    phone: '+971 (0)4 319 9948', // [C-SITE]
    phoneHref: 'tel:+97143199948',
    newsTitle: 'Be the first to hear.', // [C-PDF]
    newsBody: 'News from the Programme, new episodes and print releases.', // [REV]
    legal: '© 2026 artikel:', // [C-SITE]
    privacy: 'Privacy',
    terms: 'Terms',
    // column heads from docs/04 §10
    cols: { visit: 'Visit', talk: 'Talk', follow: 'Follow', newsletter: 'Newsletter' },
    // Q14 answered by Matt, 2026-12-01
    follow: [
      { label: 'YouTube', href: 'https://www.youtube.com/@MarcCoxImage' },
      { label: 'YouTube Community', href: 'https://www.youtube.com/@MarcCoxImage/community' },
      { label: 'Facebook', href: 'https://www.facebook.com/profile.php?id=61555903365870' },
      { label: 'Instagram', href: 'https://www.instagram.com/marccox.dubai/' },
      { label: 'LinkedIn', href: 'https://www.linkedin.com/in/marc-cox/' },
    ],
    subscribe: 'Subscribe', // [UI]
  },

  about: {
    hero: 'Hospitality, told as an *art* form.', // [C-POS] (see hero.tagline note)
    experience:
      'Twenty years of brand-side and agency-side experience across IMEA, advising luxury hotel groups, government entities and destination developers on strategy that translates into guest experience.', // [C-SITE]
    programme:
      "artikel:'s own cultural programme of photography exhibitions. The proof we can stage an experience people travel to.", // [C-POS]
    voice:
      'The Dubai Hospitality Table, The Image of Hospitality Podcast and the books. Where the thinking is published.', // [C-POS]
    leadershipLabel: 'Leadership', // docs/06
    leaderName: 'Marc Cox', // docs/06
    leaderRole: 'Brand Director & Partner', // docs/06
    teamLabel: 'The team', // docs/06 §3
    practiceLabel: 'The practice', // [UI]
    contactLabel: 'Contact', // [UI]
    copy: 'Copy', // [UI]
    copied: 'Copied', // [UI]
  },
  contact: { line: 'Every conversation starts with a hello.' }, // [NEW]

  ex: {
    heroSub: 'Behind the lens, behind The Beatles and Eric Clapton.', // [C-PDF]
    heroBody:
      'The first exhibition of her photography in the Middle East. Her life in pictures, curated by Pattie herself.', // [C-PDF]
    cta1: 'Book tickets',
    cta2: 'See the week', // [C-PDF]
    countBefore: 'The exhibition opens in', // [C-PDF]
    countDuring: 'Now showing at The H Dubai until {endDate}', // [NEW]
    countUnits: { days: 'days', hours: 'hours', minutes: 'minutes' }, // [UI]
    storyLabel: 'The story', // [C-PDF]
    quoteSub: 'The H Dubai · One Sheikh Zayed Road', // [C-PDF]
    weekLabel: 'The week',
    weekTitle: 'Three days. One story.', // [C-PDF]
    weekNote: 'Tickets are sold through Platinumlist. Invitation-only events are by RSVP.', // [C-PDF]
    printsLabel: 'Prints',
    printsTitle: 'Thirty photographs. Ten of each.', // [C-PDF]
    printsBody:
      'Each image in the exhibition is available as a signed, limited-edition print, in an edition of ten. Reserve yours here and collect it from the exhibition at The H Dubai.', // [REV]
    printsEnter: 'Enter the print room', // [NEW]
    printsLeave: 'Leave the print room', // [NEW]
    reserve: 'Reserve this print', // [NEW]
    waitlist: 'Join the waiting list', // [NEW]
    soldout: 'Edition sold out', // [NEW]
    reserved: "Thank you. We've noted your reservation and will call to confirm.", // [NEW] confirm process
    editionOf: 'Edition of {n}', // docs/05 §6
    remain: '{r} of {n} remain', // docs/05 §6
    reserveTitle: 'Reserve a print', // docs/05 §6 heading
    reserveSubmit: 'Reserve', // docs/05 §6
    reserveFields: {
      name: 'Name',
      email: 'Email',
      phone: 'Telephone',
      country: 'Country',
      fulfilment: 'Collect at The H or ship?',
      fulfilmentOptions: ['Collect at The H', 'Ship'],
      message: 'Message',
    }, // docs/05 §6, docs/08
    virtualBefore: 'The virtual exhibition opens on 11 March.', // [C-PDF]
    virtualCta: 'Walk the exhibition', // [NEW]
    remindMe: 'Remind me', // docs/05 §7
    shopTitle: 'Take the story home', // [NEW]
    shopBody: "Pattie's books and signed prints, from her own shop.", // [NEW]
    stayLabel: 'Stay for Eid', // [C-PDF]
    stayCta: 'Book your stay', // [C-PDF]
    vipTitle: 'Priority access', // [NEW]
    vipBody:
      "For guests who'd like the week arranged for them. Tell us what you'd like to attend and we'll come back to you personally.", // [NEW]
    vipFields: {
      name: 'Name',
      email: 'Email',
      phone: 'Telephone',
      company: 'Company',
      events: 'Which events?',
      guests: 'Guests',
      message: 'Message',
      submit: 'Send', // [UI]
    },
    partners: 'With thanks to our partners', // [C-PDF]
    newsTitle: 'Be the first to hear.', // [C-PDF]
    newsBody: 'News of the exhibition, new events and print releases.', // [C-PDF]
    visitLabel: 'Visit', // docs/05 §13
    gettingHere: 'Getting here, parking and accessibility', // [C-PDF]
    faqs: 'FAQs',
    terms: 'Terms',
    privacy: 'Privacy',
    instagram: 'Instagram',
    presentedBy: 'Presented by', // [C-PDF]
    mapLink: 'Open in Google Maps', // [UI]
    moreFromProgramme: 'More from the Programme', // docs/05 §14
    backToRing: 'Back to the ring', // docs/05 §6
    archiveHero: 'Shown at {venue}, {dates}', // docs/05 §14
    prev: 'Previous', // [UI] (as Said of us)
    next: 'Next', // [UI]
    virtualFrom: 'From {date}', // [UI] needs approval (disabled virtual-exhibition button before it opens)
    virtualSee: 'See it in the virtual exhibition', // docs/05 §6
    frontView: 'Front view', // docs/05 §6 control
    galleryLight: 'Gallery light', // docs/05 §6 control
    size: 'Size', // [UI] print panel
    year: 'Year', // [UI] print panel
    edition: 'Edition', // [UI] print panel
    remaining: 'Remaining', // [UI] print panel
  },
} as const;

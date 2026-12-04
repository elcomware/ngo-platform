import type { RequiredDataFromCollectionSlug } from 'payload'
import { paragraphs } from './content'

export function demoPages(
  garden: number,
  learning: number,
): RequiredDataFromCollectionSlug<'pages'>[] {
  return [
    {
      slug: 'home',
      title: 'Home',
      summary: 'Community-led growing, learning and neighbourhood projects.',
      seo: {
        title: 'Common Ground',
        description:
          'Explore Common Ground’s fictional community-led programmes, field notes and practical guides.',
        image: garden,
      },
      layout: [
        {
          blockType: 'hero',
          variant: 'split',
          eyebrow: 'Rooted in community',
          heading: 'Good grows when we grow together.',
          body: 'We connect people, ideas and practical support to help communities shape a brighter future.',
          image: garden,
          primaryLabel: 'Explore our programmes',
          primaryHref: '/programmes',
          secondaryLabel: 'Get involved',
          secondaryHref: '/get-involved',
        },
        {
          blockType: 'contentFeed',
          eyebrow: 'Our work',
          heading: 'Programmes with local roots.',
          collection: 'programmes',
          limit: '3',
        },
        {
          blockType: 'imageText',
          eyebrow: 'Our approach',
          heading: 'Start with the people in the room.',
          body: 'A good idea can come from the person who knows which garden gate sticks, who has a spare folding table, or who remembers the last time the street got together. Our work starts by listening.',
          image: learning,
          imagePosition: 'left',
          linkLabel: 'How we work',
          linkHref: '/about',
        },
        {
          blockType: 'contentFeed',
          eyebrow: 'Field notes',
          heading: 'Stories from shared spaces.',
          collection: 'stories',
          limit: '3',
        },
        {
          blockType: 'callToAction',
          tone: 'primary',
          heading: 'What could grow on your street?',
          body: 'Bring a question, a skill or an idea you would like to explore with neighbours.',
          linkLabel: 'Get involved',
          linkHref: '/get-involved',
        },
        {
          blockType: 'faq',
          heading: 'A few common questions',
          items: [
            {
              question: 'Where can I find a practical starting point?',
              answer:
                'The resources section includes a first garden meeting agenda and notes for running a skill swap. Both guides are available to read online.',
            },
            {
              question: 'Can I attend one of the listed events?',
              answer:
                'Common Ground is a fictional demonstration organisation. The event listings show how future gatherings could be described. There are no real bookings or sessions.',
            },
          ],
        },
      ],
    },
    {
      slug: 'about',
      title: 'About Common Ground',
      summary: 'The ideas behind this example neighbourhood organisation.',
      layout: [
        {
          blockType: 'hero',
          variant: 'minimal',
          eyebrow: 'About us',
          heading: 'A neighbourhood knows what it needs.',
          body: 'Common Ground is a fictional community organisation built around a simple idea. People closest to a place should help decide what happens there.',
        },
        {
          blockType: 'imageText',
          eyebrow: 'Our mission',
          heading: 'Make room for local knowledge.',
          body: 'A shared garden can grow from a conversation at the gate. A learning circle can begin when someone offers to mend a neighbour’s coat. The example programmes on this site start with everyday skills and the spaces people already share.',
          image: garden,
          imagePosition: 'right',
          linkLabel: 'Explore our programmes',
          linkHref: '/programmes',
        },
        {
          blockType: 'featureGrid',
          eyebrow: 'Our practice',
          heading: 'How a project takes shape.',
          columns: 'three',
          items: [
            {
              title: 'Listen first',
              icon: 'users',
              description:
                'Invite people who use the space to describe what works and what gets in the way.',
            },
            {
              title: 'Start small',
              icon: 'leaf',
              description:
                'Try one bed, one shared meal or one learning session before making a longer commitment.',
            },
            {
              title: 'Share the learning',
              icon: 'book',
              description:
                'Leave notes, materials and decisions where the next person can find them.',
              href: '/resources',
            },
          ],
        },
        {
          blockType: 'richText',
          heading: 'About this demonstration',
          content: paragraphs(
            'Common Ground, its programmes, stories and events are fictional. The photographs are AI-generated illustrations. They do not depict participants in an actual organisation.',
          ),
        },
      ],
    },
    {
      slug: 'get-involved',
      title: 'Get involved',
      summary: 'Explore ways to contribute to a neighbourhood project.',
      layout: [
        {
          blockType: 'featureGrid',
          heading: 'Find your way in.',
          columns: 'three',
          items: [
            {
              title: 'Share a skill',
              icon: 'hand',
              description:
                'See how a learning circle brings people together around something practical.',
              href: '/programmes/learning-together',
            },
            {
              title: 'Grow together',
              icon: 'leaf',
              description:
                'Explore a first meeting for neighbours interested in a shared garden.',
              href: '/resources/first-garden-meeting',
            },
            {
              title: 'Bring an idea',
              icon: 'sparkles',
              description:
                'Use the contact page to try the example enquiry process.',
              href: '/contact',
            },
          ],
        },
        {
          blockType: 'contactForm',
          kind: 'volunteer',
          heading: 'Volunteer interest',
          body: 'Try the enquiry form with sample details. This fictional organisation does not run placements or live volunteering sessions.',
        },
      ],
    },
    {
      slug: 'contact',
      title: 'Contact',
      summary:
        'A place for questions about programmes, resources and getting involved.',
      layout: [
        {
          blockType: 'contactForm',
          kind: 'contact',
          heading: 'Send us a note.',
          body: 'This is a working demonstration form. Use sample details and keep private or sensitive information out of your message. Submitting a message saves an enquiry for authorised staff to review.',
        },
      ],
    },
    {
      slug: 'privacy',
      title: 'Privacy',
      summary: 'How this demonstration handles an enquiry.',
      layout: [
        {
          blockType: 'richText',
          content: paragraphs(
            'The enquiry form stores the name, email, message, enquiry type and consent you submit. The example site makes those records available to authorised staff.',
            'Use fictional contact details when trying this site. Please leave out private, safeguarding, medical or financial information.',
            'Submitting an enquiry records your request. It does not subscribe you to a mailing list or send a confirmation email.',
          ),
        },
      ],
    },
    {
      slug: 'accessibility',
      title: 'Accessibility',
      summary: 'Using the site with a keyboard or a small screen.',
      layout: [
        {
          blockType: 'richText',
          content: paragraphs(
            'Use the skip link at the start of the page to move to the main content. On smaller screens, open Menu to reach the main sections. Escape closes the menu.',
            'Programme, story, resource and event listings offer a labelled search field. Enquiry forms keep your entries on screen when there is a connection error so you can try again.',
          ),
        },
        {
          blockType: 'callToAction',
          tone: 'soft',
          heading: 'Report a barrier',
          body: 'Include the page address and what you were trying to do. Sample details are enough for this demonstration.',
          linkLabel: 'Open the contact form',
          linkHref: '/contact',
        },
      ],
    },
    ...[
      [
        'programmes',
        'Programmes',
        'Explore neighbourhood projects in food, learning and community connection.',
      ],
      [
        'stories',
        'Stories',
        'Fictional field notes on the everyday work of bringing neighbours together.',
      ],
      [
        'resources',
        'Resources',
        'Practical guides and facilitator notes to read, adapt and share.',
      ],
      [
        'events',
        'Events',
        'Illustrative dates and venues for neighbourhood gatherings. These example events are not open for booking.',
      ],
    ].map(([slug, title, summary]) => ({ slug, title, summary, layout: [] })),
  ]
}

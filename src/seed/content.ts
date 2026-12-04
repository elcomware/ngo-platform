import type { RequiredDataFromCollectionSlug } from 'payload'
import type { Programme } from '../payload-types'

export function paragraphs(...text: string[]): NonNullable<Programme['body']> {
  return {
    root: {
      type: 'root',
      version: 1,
      direction: 'ltr',
      format: '',
      indent: 0,
      children: text.map((value) => ({
        type: 'paragraph',
        version: 1,
        direction: 'ltr',
        format: '',
        indent: 0,
        textFormat: 0,
        textStyle: '',
        children: [
          {
            type: 'text',
            version: 1,
            text: value,
            detail: 0,
            format: 0,
            mode: 'normal',
            style: '',
          },
        ],
      })),
    },
  }
}

export function demoContent(
  garden: number,
  learning: number,
  worksheet: number,
) {
  const programmes: RequiredDataFromCollectionSlug<'programmes'>[] = [
    {
      slug: 'neighbourhood-tables',
      title: 'Neighbourhood tables',
      category: 'Connection',
      summary:
        'A shared meal gives neighbours a place to meet, swap recipes and plan what comes next.',
      body: paragraphs(
        'A neighbourhood table begins with a cook, a host and a few spare chairs. In this fictional programme, neighbours choose the menu together and make room for people who prefer to listen.',
        'A host’s first job is to ask about access, ingredients and the cost of taking part. A short debrief after the meal helps the group decide whether a second table would be welcome.',
      ),
    },
    {
      slug: 'learning-together',
      title: 'Learning together',
      category: 'Community learning',
      summary:
        'Small groups make space for people to teach a practical skill and learn one in return.',
      body: paragraphs(
        'In this example programme, each session starts with two questions. What would you like to learn, and what could you show someone else?',
        'A facilitator pairs people by interest, leaves time to practise, and checks whether the room, materials and pace work for everyone. A session might centre on mending a coat, reading a map or using a shared tool.',
      ),
    },
    {
      slug: 'shared-gardens',
      title: 'Shared gardens',
      category: 'Food & growing',
      summary:
        'Neighbours turn a patch of shared ground into a place to grow food, skills and friendships.',
      body: paragraphs(
        'Before anyone plants a seed, the group walks the site. Where does the afternoon light fall? Who can reach the beds? Who has time to water on a Tuesday?',
        'This example programme starts with one bed and a small rota. Gardeners choose crops with the people who will cook them, share tools and leave instructions for whoever comes next.',
      ),
    },
  ]
  const stories: RequiredDataFromCollectionSlug<'stories'>[] = [
    {
      slug: 'room-for-another-chair',
      title: 'Room for another chair',
      summary:
        'A place at the table can begin with a small change to how an invitation is written.',
      body: paragraphs(
        'In this fictional field note, a group planning a community meal notices that its invitation asks every guest to bring a dish. For someone short of money or time, the sentence reads like a condition.',
        'The group tries a different invitation. Bring a dish if you like, or bring yourself. At the next planning meeting they look again at the room, the timing and the route to the front door.',
      ),
    },
    {
      slug: 'what-a-skill-swap-can-teach',
      title: 'What a skill swap can teach',
      image: learning,
      summary:
        'A simple question helps a learning circle find the knowledge already in the room.',
      body: paragraphs(
        'This illustrative story starts with a blank sheet of paper. On one side, the facilitator writes “I can show someone how to…” On the other, “I would like to learn…”',
        'The list changes the shape of the session. A participant who came to learn can offer a useful skill of their own. The group picks one pairing to try and leaves the remaining ideas for another day.',
      ),
    },
    {
      slug: 'a-garden-starts-with-a-question',
      title: 'A garden starts with a question',
      image: garden,
      summary:
        'Before beds and planting plans, a growing group makes time to listen to its neighbours.',
      body: paragraphs(
        'In this fictional garden story, the first meeting happens by the gate. The group brings a sketch of the plot and invites neighbours to mark where they would sit, walk or work.',
        'A wide path and a bench make it onto the plan before the vegetable beds. The sketch stays on the noticeboard so people who missed the meeting can add their ideas.',
      ),
    },
  ]
  const resources: RequiredDataFromCollectionSlug<'resources'>[] = [
    {
      slug: 'first-garden-meeting',
      document: worksheet,
      title: 'Your first garden meeting',
      resourceType: 'Planning guide',
      summary:
        'A short agenda for a group exploring its first shared growing space.',
      body: paragraphs(
        'Walk the site together. Ask each person to name something they notice about access, shade, water or nearby neighbours. Make a shared sketch.',
        'Round the table, ask what people hope to grow, what time they can offer and which tools they already have. Record uncertainties alongside decisions.',
        'Before leaving, choose one small task for the next fortnight. Agree who will do it, who can help and how the group will hear what happened. This is an example planning guide.',
      ),
    },
    {
      slug: 'hosting-a-skill-swap',
      title: 'Hosting a skill swap',
      resourceType: 'Facilitator notes',
      summary:
        'An adaptable outline for a practical neighbourhood learning session.',
      body: paragraphs(
        'Invite participants to name a skill they can share and one they would like to practise. Let people speak, write or demonstrate their choices.',
        'Set up short practice rounds. Make sure everyone can reach the materials, ask for another demonstration and choose whether to take part.',
        'Close with one question. What would make it easier to try this skill again? Agree whether anyone wants to meet for a second session. These are example facilitator notes.',
      ),
    },
  ]
  const events: RequiredDataFromCollectionSlug<'events'>[] = [
    {
      slug: 'seed-sharing-morning',
      title: 'Seed-sharing morning',
      startsAt: '2027-03-13T10:00:00.000Z',
      endsAt: '2027-03-13T12:00:00.000Z',
      location: 'Demonstration garden',
      summary:
        'An illustrative spring gathering for swapping seeds and comparing planting plans.',
      body: paragraphs(
        'This fictional event shows how a neighbourhood seed exchange could be organised. A table for labelled seeds sits beside space to sketch beds and share growing notes.',
        'The date and venue are examples. There is no public event or registration.',
      ),
    },
    {
      slug: 'open-learning-circle',
      title: 'Open learning circle',
      startsAt: '2027-04-10T14:00:00.000Z',
      endsAt: '2027-04-10T16:00:00.000Z',
      location: 'Demonstration community room',
      summary:
        'An example afternoon of practical learning in pairs and small groups.',
      body: paragraphs(
        'This fictional gathering illustrates a skill-sharing session. The opening round matches interests, and the afternoon closes with time to practise a new skill.',
        'The date and venue are examples. There is no public event or registration.',
      ),
    },
  ]
  return { programmes, stories, resources, events }
}

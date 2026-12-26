/** Public identifiers, not secrets. Development builds talk to the test backend and release builds to the live one. */
const stages = {
  test: {
    graphql: 'https://lhr6w6nilbfovmfs5lt77v7bx4.appsync-api.eu-west-1.amazonaws.com/graphql',
    poolId: 'eu-west-1_FDo9Q79jx',
    clientId: '1s3rs9l9ajae05vtkt656m2eog',
    umami: null,
  },
  live: {
    graphql: 'https://f4dh5bnocvhj7p4vxdd3hol4ci.appsync-api.eu-west-1.amazonaws.com/graphql',
    poolId: 'eu-west-1_fhIlkXCTT',
    clientId: '2j5r5bt2qp3ft6hm6cksb8ioe2',
    umami: { url: 'https://analytics.scott12355.uk', websiteId: '3ee1bae2-8db0-413d-8112-0e9edb035d22' },
  },
};

const wanted = process.env.EXPO_PUBLIC_LUCEN_STAGE;
export const stage: keyof typeof stages = wanted === 'live' || wanted === 'test' ? wanted : __DEV__ ? 'test' : 'live';

/** Points a test build at the stand-in backend in e2e/server.mjs. Never set for a real build. */
const mockUrl = process.env.EXPO_PUBLIC_LUCEN_MOCK_URL || null;

export const config = {
  ...stages[stage],
  ...(mockUrl && { graphql: `${mockUrl}/graphql`, umami: null }),
  mockUrl,
  cognitoUrl: mockUrl ? `${mockUrl}/cognito` : undefined,
  /** Lucen+ in App Store Connect, under Subscriptions. */
  products: { year: 'com.lucen.subscription.year', month: 'com.lucen.subscription.month' },
  /**
   * The AI that is sent people's moods and notes to write their meditations. The backend decides which one it is, so change
   * both together. The website's terms and privacy policy name it too. Everyone is asked again when `id` changes, because they only agreed to the one before.
   */
  writer: { id: 'claude-bedrock', name: 'Anthropic’s Claude AI', about: 'which Amazon runs in the UK or EU', promise: 'Amazon says it doesn’t share this with Anthropic or use it to train AI.' },
  /** Free helplines by country, from a charity. */
  supportUrl: 'https://befrienders.org/find-support-now/',
  privacyUrl: 'https://lucen.uk/privacy-policy',
  termsUrl: 'https://lucen.uk/terms-and-conditions',
};

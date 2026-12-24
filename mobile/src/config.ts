/** Public identifiers, not secrets. Development builds talk to the test backend and release builds to the live one. */
const stages = {
  test: {
    graphql: 'https://lhr6w6nilbfovmfs5lt77v7bx4.appsync-api.eu-west-1.amazonaws.com/graphql',
    poolId: 'eu-west-1_FDo9Q79jx',
    clientId: '1s3rs9l9ajae05vtkt656m2eog',
  },
  live: {
    graphql: 'https://f4dh5bnocvhj7p4vxdd3hol4ci.appsync-api.eu-west-1.amazonaws.com/graphql',
    poolId: 'eu-west-1_fhIlkXCTT',
    clientId: '2j5r5bt2qp3ft6hm6cksb8ioe2',
  },
};

const wanted = process.env.EXPO_PUBLIC_LUCEN_STAGE;
export const stage: keyof typeof stages = wanted === 'live' || wanted === 'test' ? wanted : __DEV__ ? 'test' : 'live';

/** Points a test build at the stand-in backend in e2e/server.mjs. Never set for a real build. */
const mockUrl = process.env.EXPO_PUBLIC_LUCEN_MOCK_URL || null;

export const config = {
  ...stages[stage],
  ...(mockUrl && { graphql: `${mockUrl}/graphql` }),
  mockUrl,
  cognitoUrl: mockUrl ? `${mockUrl}/cognito` : undefined,
  revenueCatKey: 'appl_jOuHsNSjVHqUMcFuDJjBIqrePRv',
  privacyUrl: 'https://lucen.uk/privacy-policy',
  termsUrl: 'https://lucen.uk/terms-and-conditions',
};

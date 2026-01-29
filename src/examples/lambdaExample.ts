import { APIGatewayProxyEvent, Context } from 'aws-lambda';
import { handler } from '../handlers/arbitrageHandler';

// Example Lambda event for testing
const createTestEvent = (pairs: string[], options?: {
  minProfitPercentage?: number;
  maxPairsToAnalyze?: number;
}): APIGatewayProxyEvent => ({
  body: JSON.stringify({
    pairs,
    ...options
  }),
  headers: {
    'Content-Type': 'application/json'
  },
  multiValueHeaders: {},
  httpMethod: 'POST',
  isBase64Encoded: false,
  path: '/arbitrage',
  pathParameters: null,
  queryStringParameters: null,
  multiValueQueryStringParameters: null,
  stageVariables: null,
  requestContext: {
    accountId: '123456789012',
    apiId: 'test-api',
    authorizer: {},
    protocol: 'HTTP/1.1',
    httpMethod: 'POST',
    path: '/arbitrage',
    stage: 'test',
    requestId: 'test-request-id',
    requestTime: '01/Jan/2023:00:00:00 +0000',
    requestTimeEpoch: 1672531200,
    resourceId: 'test-resource',
    resourcePath: '/arbitrage',
    identity: {
      accessKey: null,
      accountId: null,
      apiKey: null,
      apiKeyId: null,
      caller: null,
      clientCert: null,
      cognitoAuthenticationProvider: null,
      cognitoAuthenticationType: null,
      cognitoIdentityId: null,
      cognitoIdentityPoolId: null,
      principalOrgId: null,
      sourceIp: '127.0.0.1',
      user: null,
      userAgent: null,
      userArn: null
    }
  } as any,
  resource: ''
});

const createTestContext = (): Context => ({
  callbackWaitsForEmptyEventLoop: false,
  functionName: 'arbitrage-handler',
  functionVersion: '1',
  invokedFunctionArn: 'arn:aws:lambda:us-east-1:123456789012:function:arbitrage-handler',
  memoryLimitInMB: '128',
  awsRequestId: 'test-request-id',
  logGroupName: '/aws/lambda/arbitrage-handler',
  logStreamName: '2023/01/01/[$LATEST]test-stream',
  getRemainingTimeInMillis: () => 30000,
  done: jest.fn(),
  fail: jest.fn(),
  succeed: jest.fn()
});

async function testLambdaHandler() {
  console.log('🧪 Testing AWS Lambda Handler\n');

  try {
    // Test 1: Basic arbitrage detection
    console.log('Test 1: Basic arbitrage detection');
    const event1 = createTestEvent(['EURUSD', 'GBPUSD', 'EURGBP']);
    const context1 = createTestContext();
    
    const result1 = await handler(event1, context1);
    console.log('Status:', result1.statusCode);
    console.log('Response:', JSON.parse(result1.body));
    console.log('');

    // Test 2: With custom configuration
    console.log('Test 2: With custom configuration');
    const event2 = createTestEvent(['BTCUSD', 'ETHUSD', 'BTCEUR'], {
      minProfitPercentage: 0.1,
      maxPairsToAnalyze: 10
    });
    const context2 = createTestContext();
    
    const result2 = await handler(event2, context2);
    console.log('Status:', result2.statusCode);
    console.log('Response:', JSON.parse(result2.body));
    console.log('');

    // Test 3: Error handling - invalid pairs
    console.log('Test 3: Error handling - invalid pairs');
    const event3 = createTestEvent(['INVALID', 'ALSOINVALID']);
    const context3 = createTestContext();
    
    const result3 = await handler(event3, context3);
    console.log('Status:', result3.statusCode);
    console.log('Response:', JSON.parse(result3.body));
    console.log('');

    // Test 4: Error handling - missing pairs
    console.log('Test 4: Error handling - missing pairs');
    const event4 = {
      ...createTestEvent([]),
      body: JSON.stringify({})
    };
    const context4 = createTestContext();
    
    const result4 = await handler(event4, context4);
    console.log('Status:', result4.statusCode);
    console.log('Response:', JSON.parse(result4.body));
    console.log('');

    console.log('✅ All Lambda handler tests completed');

  } catch (error: any) {
    console.error('❌ Error testing Lambda handler:', error.message);
    throw error;
  }
}

// Example of how to structure a Lambda event for production
export const exampleLambdaEvent = {
  pairs: ['EURUSD', 'GBPUSD', 'BTCUSD', 'ETHUSD'],
  minProfitPercentage: 0.1,
  maxPairsToAnalyze: 20
};

// Example of expected Lambda response
export const exampleLambdaResponse = {
  success: true,
  opportunities: [
    {
      base_currency: 'EUR',
      quote_currency: 'USD',
      theoretical_price: 1.0600,
      actual_price: 1.0500,
      profit_percentage: 0.95,
      profit_amount: 0.01,
      path: ['EURUSD', 'GBPUSD', 'BTCUSD']
    }
  ],
  totalOpportunities: 1,
  executionTime: 1250
};

// Run the test if this file is executed directly
if (require.main === module) {
  testLambdaHandler().catch(console.error);
}

export { testLambdaHandler, createTestEvent, createTestContext };

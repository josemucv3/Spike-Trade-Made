import { APIGatewayProxyEvent, Context } from 'aws-lambda';
import { handler, localHandler } from '../src/handlers/arbitrageHandler';

// Mock fetch globally
global.fetch = jest.fn();

// Mock the TraderMade client
jest.mock('../src/arbitrage/client');
jest.mock('../src/arbitrage/arbitrage');

describe('ArbitrageHandler', () => {
  let mockEvent: APIGatewayProxyEvent;
  let mockContext: Context;

  beforeEach(() => {
    mockEvent = {
      body: JSON.stringify({
        pairs: ['EURUSD', 'GBPUSD', 'BTCUSD']
      }),
      headers: {},
      multiValueHeaders: {},
      httpMethod: 'POST',
      isBase64Encoded: false,
      path: '/arbitrage',
      pathParameters: null,
      queryStringParameters: null,
      multiValueQueryStringParameters: null,
      stageVariables: null,
      requestContext: {} as any,
      resource: ''
    };

    mockContext = {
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
    };

    // Set environment variable
    process.env.TRADERMADE_API_KEY = 'test-api-key';
    
    // Mock fetch to return successful responses by default
    (global.fetch as jest.Mock).mockImplementation(() =>
      Promise.resolve({
        status: 200,
        json: () => Promise.resolve({
          endpoint: 'test',
          currencies: [
            { currency_code: 'USD', currency_name: 'US Dollar' },
            { currency_code: 'EUR', currency_name: 'Euro' },
            { currency_code: 'GBP', currency_name: 'British Pound' },
            { currency_code: 'BTC', currency_name: 'Bitcoin' }
          ],
          quotes: [],
          requested_time: '2023-01-01T00:00:00.000Z',
          timestamp: 1672531200
        })
      })
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('handler', () => {
    it('should return success response with opportunities', async () => {
      const mockOpportunities = [
        {
          base_currency: 'EUR',
          quote_currency: 'USD',
          theoretical_price: 1.0600,
          actual_price: 1.0500,
          profit_percentage: 0.95,
          profit_amount: 0.01,
          path: ['EURUSD', 'GBPUSD', 'BTCUSD']
        }
      ];

      // Mock the TraderMade client and ArbitrageDetector
      const mockDetectArbitrageOpportunities = jest.fn().mockResolvedValue(mockOpportunities);
      
      jest.doMock('../src/arbitrage/arbitrage', () => ({
        ArbitrageDetector: jest.fn().mockImplementation(() => ({
          detectArbitrageOpportunities: mockDetectArbitrageOpportunities
        }))
      }));

      const result = await handler(mockEvent, mockContext);

      expect(result.statusCode).toBe(200);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(true);
      expect(body.opportunities).toEqual(mockOpportunities);
      expect(body.totalOpportunities).toBe(1);
      expect(body.executionTime).toBeGreaterThan(0);
    });

    it('should return error for missing pairs', async () => {
      mockEvent.body = JSON.stringify({});

      const result = await handler(mockEvent, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('Missing or invalid pairs parameter');
    });

    it('should return error for invalid pairs format', async () => {
      mockEvent.body = JSON.stringify({
        pairs: 'not-an-array'
      });

      const result = await handler(mockEvent, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });

    it('should handle API errors', async () => {
      // Mock the TraderMade client to throw an error
      jest.doMock('../src/arbitrage/client', () => ({
        TraderMadeClient: jest.fn().mockImplementation(() => {
          throw new Error('API Error');
        })
      }));

      const result = await handler(mockEvent, mockContext);

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('API Error');
    });

    it('should handle empty pairs array', async () => {
      mockEvent.body = JSON.stringify({
        pairs: []
      });

      const result = await handler(mockEvent, mockContext);

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body.success).toBe(false);
    });

    it('should include CORS headers', async () => {
      const mockOpportunities: any[] = [];
      
      jest.doMock('../src/arbitrage/arbitrage', () => ({
        ArbitrageDetector: jest.fn().mockImplementation(() => ({
          detectArbitrageOpportunities: jest.fn().mockResolvedValue(mockOpportunities)
        }))
      }));

      const result = await handler(mockEvent, mockContext);

      expect(result.headers).toHaveProperty('Access-Control-Allow-Origin', '*');
      expect(result.headers).toHaveProperty('Access-Control-Allow-Headers', 'Content-Type');
      expect(result.headers).toHaveProperty('Access-Control-Allow-Methods', 'POST, OPTIONS');
    });
  });

  describe('localHandler', () => {
    it('should work for local development', async () => {
      const mockOpportunities = [
        {
          base_currency: 'EUR',
          quote_currency: 'USD',
          theoretical_price: 1.0600,
          actual_price: 1.0500,
          profit_percentage: 0.95,
          profit_amount: 0.01,
          path: ['EURUSD']
        }
      ];

      jest.doMock('../src/arbitrage/arbitrage', () => ({
        ArbitrageDetector: jest.fn().mockImplementation(() => ({
          detectArbitrageOpportunities: jest.fn().mockResolvedValue(mockOpportunities)
        }))
      }));

      const result = await localHandler(['EURUSD', 'GBPUSD']);

      expect(result.success).toBe(true);
      expect(result.opportunities).toEqual(mockOpportunities);
      expect(result.totalOpportunities).toBe(1);
      expect(result.executionTime).toBeGreaterThan(0);
    });

    it('should handle errors in local handler', async () => {
      jest.doMock('../src/arbitrage/client', () => ({
        TraderMadeClient: jest.fn().mockImplementation(() => {
          throw new Error('Local API Error');
        })
      }));

      const result = await localHandler(['EURUSD']);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Local API Error');
      expect(result.opportunities).toEqual([]);
      expect(result.totalOpportunities).toBe(0);
    });

    it('should accept configuration options', async () => {
      const mockOpportunities: any[] = [];
      
      jest.doMock('../src/arbitrage/arbitrage', () => ({
        ArbitrageDetector: jest.fn().mockImplementation(() => ({
          detectArbitrageOpportunities: jest.fn().mockResolvedValue(mockOpportunities)
        }))
      }));

      const result = await localHandler(['EURUSD'], {
        minProfitPercentage: 0.5,
        maxPairsToAnalyze: 20
      });

      expect(result.success).toBe(true);
    });
  });
});

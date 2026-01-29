import { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from 'aws-lambda';
import { TraderMadeClient } from '../arbitrage/client';
import { ArbitrageDetector } from '../arbitrage/arbitrage';
import { ArbitrageOpportunity } from '../arbitrage/types';

interface ArbitrageRequest {
  pairs: string[];
  minProfitPercentage?: number;
  maxPairsToAnalyze?: number;
}

interface ArbitrageResponse {
  success: boolean;
  opportunities: ArbitrageOpportunity[];
  totalOpportunities: number;
  executionTime: number;
  error?: string;
}

/**
 * AWS Lambda handler for arbitrage detection
 */
export const handler = async (
  event: APIGatewayProxyEvent,
  context: Context
): Promise<APIGatewayProxyResult> => {
  const startTime = Date.now();
  
  try {
    // Parse request body
    const requestBody: ArbitrageRequest = event.body ? JSON.parse(event.body) : {};
    
    // Validate required parameters
    if (!requestBody.pairs || !Array.isArray(requestBody.pairs) || requestBody.pairs.length === 0) {
      return createErrorResponse(400, 'Missing or invalid pairs parameter');
    }

    // Initialize TraderMade client
    const client = new TraderMadeClient();
    
    // Initialize arbitrage detector with configuration
    const detector = new ArbitrageDetector(client, {
      minProfitPercentage: requestBody.minProfitPercentage || 0.1,
      maxPairsToAnalyze: requestBody.maxPairsToAnalyze || 50
    });

    // Detect arbitrage opportunities
    const opportunities = await detector.detectArbitrageOpportunities(requestBody.pairs);
    
    const executionTime = Date.now() - startTime;
    
    const response: ArbitrageResponse = {
      success: true,
      opportunities,
      totalOpportunities: opportunities.length,
      executionTime
    };

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
      },
      body: JSON.stringify(response)
    };

  } catch (error: any) {
    console.error('Error in arbitrage handler:', error);
    
    const executionTime = Date.now() - startTime;
    
    const response: ArbitrageResponse = {
      success: false,
      opportunities: [],
      totalOpportunities: 0,
      executionTime,
      error: error.message
    };

    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify(response)
    };
  }
};

/**
 * Handle OPTIONS requests for CORS
 */
export const corsHandler = async (
  event: APIGatewayProxyEvent,
  context: Context
): Promise<APIGatewayProxyResult> => {
  return {
    statusCode: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'POST, OPTIONS'
    },
    body: ''
  };
};

/**
 * Create error response
 */
function createErrorResponse(statusCode: number, message: string): APIGatewayProxyResult {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    },
    body: JSON.stringify({
      success: false,
      error: message,
      opportunities: [],
      totalOpportunities: 0,
      executionTime: 0
    })
  };
}

/**
 * Local development handler for testing
 */
export async function localHandler(pairs: string[], options?: {
  minProfitPercentage?: number;
  maxPairsToAnalyze?: number;
}): Promise<ArbitrageResponse> {
  const startTime = Date.now();
  
  try {
    const client = new TraderMadeClient();
    const detector = new ArbitrageDetector(client, {
      minProfitPercentage: options?.minProfitPercentage || 0.1,
      maxPairsToAnalyze: options?.maxPairsToAnalyze || 50
    });

    const opportunities = await detector.detectArbitrageOpportunities(pairs);
    const executionTime = Date.now() - startTime;

    return {
      success: true,
      opportunities,
      totalOpportunities: opportunities.length,
      executionTime
    };
  } catch (error: any) {
    console.error('Error in local handler:', error);
    
    const executionTime = Date.now() - startTime;
    
    return {
      success: false,
      opportunities: [],
      totalOpportunities: 0,
      executionTime,
      error: error.message
    };
  }
}

// Export for local testing
export { TraderMadeClient, ArbitrageDetector };

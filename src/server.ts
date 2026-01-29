import express from 'express';
import dotenv from 'dotenv';
import { TraderMadeClient } from './arbitrage/client';
import { ArbitrageDetector } from './arbitrage/arbitrage';
import { ArbitrageOpportunity } from './arbitrage/types';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Initialize client
let client: TraderMadeClient;
let detector: ArbitrageDetector;

try {
  client = new TraderMadeClient();
  detector = new ArbitrageDetector(client, {
    minProfitPercentage: 0.1,
    maxPairsToAnalyze: 50
  });
  console.log('✅ TraderMade client initialized');
} catch (error: any) {
  console.error('❌ Error initializing client:', error.message);
  console.log('💡 Make sure TRADERMADE_API_KEY is set in your .env file');
}

/**
 * Health check endpoint
 */
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Arbitrage API is running',
    timestamp: new Date().toISOString()
  });
});

/**
 * Get available currencies (fiat and crypto)
 * GET /api/currencies
 */
app.get('/api/currencies', async (req, res) => {
  try {
    const { fiat, crypto } = await client.getAllCurrencies();
    
    res.json({
      success: true,
      data: {
        fiat: {
          count: fiat,
          currencies: fiat
        },
        crypto: {
          count: crypto,
          currencies: crypto
        }
      }
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Get live rates for currency pairs
 * POST /api/rates
 * Body: { "pairs": ["EURUSD", "GBPUSD"] }
 */
app.post('/api/rates', async (req, res) => {
  try {
    const { pairs } = req.body;
    
    if (!pairs || !Array.isArray(pairs)) {
      return res.status(400).json({
        success: false,
        error: 'pairs parameter is required and must be an array'
      });
    }

    const rates = await client.fetchLiveRates(pairs);
    const ratesArray = Array.from(rates.values());
    
    res.json({
      success: true,
      data: {
        rates: ratesArray,
        count: ratesArray.length
      }
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Validate currency pairs
 * POST /api/validate
 * Body: { "pairs": ["EURUSD", "GBPUSD"] }
 */
app.post('/api/validate', async (req, res) => {
  try {
    const { pairs } = req.body;
    
    if (!pairs || !Array.isArray(pairs)) {
      return res.status(400).json({
        success: false,
        error: 'pairs parameter is required and must be an array'
      });
    }

    const validation = await client.validatePairs(pairs);
    
    res.json({
      success: true,
      data: validation
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Detect arbitrage opportunities
 * POST /api/arbitrage
 * Body: { 
 *   "pairs": ["EURUSD", "GBPUSD", "EURGBP"],
 *   "minProfitPercentage": 0.1,
 *   "maxPairsToAnalyze": 50
 * }
 */
app.post('/api/arbitrage', async (req, res) => {
  const startTime = Date.now();
  
  try {
    const { pairs, minProfitPercentage, maxPairsToAnalyze } = req.body;
    
    if (!pairs || !Array.isArray(pairs)) {
      return res.status(400).json({
        success: false,
        error: 'pairs parameter is required and must be an array'
      });
    }

    // Update detector configuration if provided
    if (minProfitPercentage !== undefined || maxPairsToAnalyze !== undefined) {
      detector.updateConfig({
        minProfitPercentage: minProfitPercentage || 0.1,
        maxPairsToAnalyze: maxPairsToAnalyze || 50
      });
    }

    const opportunities = await detector.detectArbitrageOpportunities(pairs);
    const executionTime = Date.now() - startTime;
    
    res.json({
      success: true,
      data: {
        opportunities,
        totalOpportunities: opportunities.length,
        executionTime
      }
    });
  } catch (error: any) {
    const executionTime = Date.now() - startTime;
    
    res.status(500).json({
      success: false,
      error: error.message,
      executionTime
    });
  }
});

/**
 * Calculate direct arbitrage between two pairs
 * POST /api/arbitrage/direct
 * Body: { "pair1": "EURUSD", "pair2": "GBPUSD" }
 */
app.post('/api/arbitrage/direct', async (req, res) => {
  try {
    const { pair1, pair2 } = req.body;
    
    if (!pair1 || !pair2) {
      return res.status(400).json({
        success: false,
        error: 'pair1 and pair2 parameters are required'
      });
    }

    const opportunity = await detector.calculateDirectArbitrage(pair1, pair2);
    
    if (opportunity) {
      res.json({
        success: true,
        data: opportunity
      });
    } else {
      res.json({
        success: true,
        data: null,
        message: 'No arbitrage opportunity found between these pairs'
      });
    }
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📝 API Documentation:`);
  console.log(`   GET  http://localhost:${PORT}/health`);
  console.log(`   GET  http://localhost:${PORT}/api/currencies`);
  console.log(`   POST http://localhost:${PORT}/api/rates`);
  console.log(`   POST http://localhost:${PORT}/api/validate`);
  console.log(`   POST http://localhost:${PORT}/api/arbitrage`);
  console.log(`   POST http://localhost:${PORT}/api/arbitrage/direct`);
});

export default app;

import dotenv from 'dotenv';
import { TraderMadeClient } from '../arbitrage/client';
import { ArbitrageDetector } from '../arbitrage/arbitrage';
import { localHandler } from '../handlers/arbitrageHandler';

// Load environment variables
dotenv.config();

async function runLocalExample() {
  try {
    console.log('🚀 Starting Currency Arbitrage Detection Example\n');

    // Initialize client
    const client = new TraderMadeClient();
    console.log('✅ TraderMade client initialized');

    // Get available currencies
    console.log('\n📋 Fetching available currencies...');
    const { fiat, crypto } = await client.getAllCurrencies();
    console.log(`Found ${fiat.length} fiat currencies and ${crypto.length} crypto currencies`);

    // Show some examples
    console.log('\n💱 Sample fiat currencies:', fiat.slice(0, 5).map(c => c.currency_code).join(', '));
    console.log('₿ Sample crypto currencies:', crypto.slice(0, 5).map(c => c.currency_code).join(', '));

    // Test pairs for arbitrage detection
    const testPairs = [
      'EURUSD',
      'GBPUSD', 
      'EURGBP',
      'BTCUSD',
      'ETHUSD',
      'BTCEUR'
    ];

    console.log(`\n🔍 Analyzing arbitrage opportunities for pairs: ${testPairs.join(', ')}`);

    // Validate pairs
    const validation = await client.validatePairs(testPairs);
    console.log(`✅ Valid pairs: ${validation.valid.join(', ')}`);
    if (validation.invalid.length > 0) {
      console.log(`❌ Invalid pairs: ${validation.invalid.join(', ')}`);
    }

    // Detect arbitrage opportunities
    const detector = new ArbitrageDetector(client, {
      minProfitPercentage: 0.05, // 0.05% minimum profit
      maxPairsToAnalyze: 20
    });

    console.log('\n⚡ Detecting arbitrage opportunities...');
    const opportunities = await detector.detectArbitrageOpportunities(validation.valid);

    if (opportunities.length > 0) {
      console.log(`\n💰 Found ${opportunities.length} arbitrage opportunities:`);
      
      opportunities.forEach((opp, index) => {
        console.log(`\n${index + 1}. ${opp.base_currency}/${opp.quote_currency}`);
        console.log(`   Theoretical Price: ${opp.theoretical_price.toFixed(6)}`);
        console.log(`   Actual Price: ${opp.actual_price.toFixed(6)}`);
        console.log(`   Profit: ${opp.profit_percentage.toFixed(4)}% (${opp.profit_amount.toFixed(6)})`);
        console.log(`   Path: ${opp.path.join(' → ')}`);
      });
    } else {
      console.log('\n📊 No arbitrage opportunities found with current market conditions');
    }

    // Test direct arbitrage calculation
    console.log('\n🔄 Testing direct arbitrage calculation...');
    if (validation.valid.length >= 2) {
      const directOpp = await detector.calculateDirectArbitrage(
        validation.valid[0], 
        validation.valid[1]
      );
      
      if (directOpp) {
        console.log('Direct arbitrage found:', directOpp);
      } else {
        console.log('No direct arbitrage between the first two pairs');
      }
    }

    // Test Lambda handler locally
    console.log('\n🔧 Testing Lambda handler locally...');
    const handlerResult = await localHandler(validation.valid, {
      minProfitPercentage: 0.05,
      maxPairsToAnalyze: 10
    });

    console.log('Handler result:', {
      success: handlerResult.success,
      totalOpportunities: handlerResult.totalOpportunities,
      executionTime: `${handlerResult.executionTime}ms`
    });

    console.log('\n✅ Example completed successfully!');

  } catch (error: any) {
    console.error('\n❌ Error running example:', error.message);
    
    if (error.message.includes('TRADERMADE_API_KEY')) {
      console.log('\n💡 Make sure to set your TRADERMADE_API_KEY in the .env file');
      console.log('   Get your API key at: https://tradermade.com');
    }
    
    process.exit(1);
  }
}

// Run the example
if (require.main === module) {
  runLocalExample();
}

export { runLocalExample };

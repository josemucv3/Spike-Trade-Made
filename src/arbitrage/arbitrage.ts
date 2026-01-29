import { TraderMadeClient } from './client';
import { LiveRate, ArbitrageOpportunity } from './types';

export interface ArbitrageConfig {
  minProfitPercentage: number;
  maxPairsToAnalyze: number;
}

export class ArbitrageDetector {
  private client: TraderMadeClient;
  private config: ArbitrageConfig;

  constructor(client: TraderMadeClient, config: ArbitrageConfig = {
      minProfitPercentage: 0.1,
      maxPairsToAnalyze: 50,
  }) {
    this.client = client;
    this.config = config;
  }

  async detectArbitrageOpportunities(pairs: string[]): Promise<ArbitrageOpportunity[]> {
    try {
      const validation = await this.client.validatePairs(pairs);
      if (validation.invalid.length > 0) {
        console.warn(`Invalid pairs detected: ${validation.invalid.join(', ')}`);
      }

      if (validation.valid.length === 0) {
        return [];
      }

      const pairsToAnalyze = validation.valid.slice(0, this.config.maxPairsToAnalyze);
      
      const ratesMap = await this.client.fetchLiveRates(pairsToAnalyze);
      
      const opportunities: ArbitrageOpportunity[] = [];
      
      const triangularCombinations = this.generateTriangularCombinations(pairsToAnalyze);
      
      for (const combination of triangularCombinations) {
        const opportunity = this.calculateTriangularArbitrage(combination, ratesMap);
        if (opportunity && opportunity.profit_percentage >= this.config.minProfitPercentage) {
          opportunities.push(opportunity);
        }
      }

      return opportunities.sort((a, b) => b.profit_percentage - a.profit_percentage);
    } catch (error) {
      console.error('Error detecting arbitrage opportunities:', error);
      throw error;
    }
  }
private generateTriangularCombinations(pairs: string[]): string[][] {
  const currencyGraph = new Map();

  for (const pair of pairs) {
    const baseCurrency = pair.slice(0, 3);
    const quoteCurrency = pair.slice(3, 6);

    if (!currencyGraph.has(baseCurrency)) currencyGraph.set(baseCurrency, new Set());
    if (!currencyGraph.has(quoteCurrency)) currencyGraph.set(quoteCurrency, new Set());

    currencyGraph.get(baseCurrency)!.add(quoteCurrency);
  }

  const triangularCombinations: string[][] = [];

  for (const [fromCurrency, toCurrencies] of currencyGraph) {
    for (const middleCurrency of toCurrencies) {
      const possibleDestinations = currencyGraph.get(middleCurrency);
      if (!possibleDestinations) continue;

      for (const finalCurrency of possibleDestinations) {
        if (currencyGraph.get(finalCurrency)?.has(fromCurrency)) {
          const combination = [
            `${fromCurrency}${middleCurrency}`,
            `${middleCurrency}${finalCurrency}`,
            `${finalCurrency}${fromCurrency}`
          ];

          if (combination.every(pair => pairs.includes(pair))) {
            triangularCombinations.push(combination);
          }
        }
      }
    }
  }

  return triangularCombinations;
}

  

  private calculateTriangularArbitrage(
    combination: string[],
    ratesMap: Map<string, LiveRate>
  ): ArbitrageOpportunity | null {
    const [pair1, pair2, pair3] = combination;
    
    const rate1 = ratesMap.get(pair1);
    const rate2 = ratesMap.get(pair2);
    const rate3 = ratesMap.get(pair3);

    if (!rate1 || !rate2 || !rate3) {
      return null;
    }

    const [base1, quote1] = [pair1.substring(0, 3), pair1.substring(3, 6)];
    const [base2, quote2] = [pair2.substring(0, 3), pair2.substring(3, 6)];
    const [base3, quote3] = [pair3.substring(0, 3), pair3.substring(3, 6)];

    let theoreticalPrice: number;
    let actualPrice: number;
    let path: string[];

    const arbitragePaths = this.generateArbitragePaths(combination, ratesMap);
    
    for (const pathData of arbitragePaths) {
      if (pathData.theoreticalPrice > 0 && pathData.actualPrice > 0) {
        const profitPercentage = ((pathData.theoreticalPrice - pathData.actualPrice) / pathData.actualPrice) * 100;
        
        if (profitPercentage >= this.config.minProfitPercentage) {
          return {
            base_currency: pathData.baseCurrency,
            quote_currency: pathData.quoteCurrency,
            theoretical_price: pathData.theoreticalPrice,
            actual_price: pathData.actualPrice,
            profit_percentage: profitPercentage,
            profit_amount: pathData.theoreticalPrice - pathData.actualPrice,
            path: pathData.path
          };
        }
      }
    }

    return null;
  }

  private generateArbitragePaths(
    combination: string[],
    ratesMap: Map<string, LiveRate>
  ): Array<{
    theoreticalPrice: number;
    actualPrice: number;
    baseCurrency: string;
    quoteCurrency: string;
    path: string[];
  }> {
    const paths: Array<{
      theoreticalPrice: number;
      actualPrice: number;
      baseCurrency: string;
      quoteCurrency: string;
      path: string[];
    }> = [];

    const [pair1, pair2, pair3] = combination;
    const rate1 = ratesMap.get(pair1)!;
    const rate2 = ratesMap.get(pair2)!;
    const rate3 = ratesMap.get(pair3)!;

    const [base1, quote1] = [pair1.substring(0, 3), pair1.substring(3, 6)];
    const [base2, quote2] = [pair2.substring(0, 3), pair2.substring(3, 6)];
    const [base3, quote3] = [pair3.substring(0, 3), pair3.substring(3, 6)];

    if (quote1 === base2 && quote2 === base3 && quote3 === base1) {
      const theoreticalPrice = rate1.ask * rate2.ask * rate3.ask;
      const actualPrice = rate1.bid;
      
      paths.push({
        theoreticalPrice,
        actualPrice,
        baseCurrency: base1,
        quoteCurrency: quote1,
        path: [pair1, pair2, pair3]
      });
    }

    if (base1 === quote2 && base2 === quote3 && base3 === quote1) {
      const theoreticalPrice = (1 / rate1.bid) * (1 / rate2.bid) * (1 / rate3.bid);
      const actualPrice = rate1.ask;
      
      paths.push({
        theoreticalPrice,
        actualPrice,
        baseCurrency: quote1,
        quoteCurrency: base1,
        path: [pair1, pair2, pair3]
      });
    }

    return paths;
  }

  async calculateDirectArbitrage(pair1: string, pair2: string): Promise<ArbitrageOpportunity | null> {
    try {
      const ratesMap = await this.client.fetchLiveRates([pair1, pair2]);
      const rate1 = ratesMap.get(pair1);
      const rate2 = ratesMap.get(pair2);

      if (!rate1 || !rate2) {
        return null;
      }

      const [base1, quote1] = [pair1.substring(0, 3), pair1.substring(3, 6)];
      const [base2, quote2] = [pair2.substring(0, 3), pair2.substring(3, 6)];

      if (quote1 === base2) {
        const theoreticalPrice = rate1.ask * rate2.ask;
        const actualPrice = this.getDirectRate(base1, quote2, ratesMap);

        if (actualPrice > 0) {
          const profitPercentage = ((theoreticalPrice - actualPrice) / actualPrice) * 100;
          
          if (profitPercentage >= this.config.minProfitPercentage) {
            return {
              base_currency: base1,
              quote_currency: quote2,
              theoretical_price: theoreticalPrice,
              actual_price: actualPrice,
              profit_percentage: profitPercentage,
              profit_amount: theoreticalPrice - actualPrice,
              path: [pair1, pair2]
            };
          }
        }
      }

      return null;
    } catch (error) {
      console.error('Error calculating direct arbitrage:', error);
      return null;
    }
  }

  private getDirectRate(base: string, quote: string, ratesMap: Map<string, LiveRate>): number {
    const directPair = `${base}${quote}`;
    const directRate = ratesMap.get(directPair);
    
    if (directRate) {
      return directRate.bid;
    }

    const reversePair = `${quote}${base}`;
    const reverseRate = ratesMap.get(reversePair);
    
    if (reverseRate) {
        return 1 / reverseRate.ask;
    }

    return 0;
  }

  updateConfig(newConfig: Partial<ArbitrageConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }
}

import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class ExchangeRateService {
  private readonly logger = new Logger(ExchangeRateService.name);
  private readonly currencies = ['eur', 'gbp', 'brl', 'jpy', 'cad', 'aud', 'chf', 'cny', 'inr', 'mxn'];
  private readonly baseCurrency = 'usd';
  private cachedRates: Record<string, number> | null = null;
  private cacheTimestamp: number = 0;
  private readonly cacheDuration = 60 * 60 * 1000; // 1 hour

  async getExchangeRates(): Promise<Record<string, number>> {
    // Check cache
    if (this.cachedRates && Date.now() - this.cacheTimestamp < this.cacheDuration) {
      return this.cachedRates;
    }

    try {
      // Using the exchange-api from fawazahmed0
      // Primary API endpoint: https://github.com/fawazahmed0/exchange-api
      const apiUrl = `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/${this.baseCurrency}.json`;
      
      const response = await axios.get(apiUrl, { timeout: 10000 });
      const rates = response.data[this.baseCurrency];

      if (!rates) {
        throw new Error('Invalid API response');
      }

      // Extract only the currencies we need
      const filteredRates: Record<string, number> = {};
      for (const currency of this.currencies) {
        if (rates[currency]) {
          filteredRates[currency.toUpperCase()] = rates[currency];
        }
      }

      this.cachedRates = filteredRates;
      this.cacheTimestamp = Date.now();

      this.logger.log(`Exchange rates fetched successfully: ${Object.keys(filteredRates).join(', ')}`);
      return filteredRates;
    } catch (error) {
      this.logger.warn(`Primary API failed, trying fallback: ${error}`);
      
      try {
        // Fallback API endpoint
        const fallbackUrl = `https://latest.currency-api.pages.dev/v1/currencies/${this.baseCurrency}.json`;
        const response = await axios.get(fallbackUrl, { timeout: 10000 });
        const rates = response.data[this.baseCurrency];

        const filteredRates: Record<string, number> = {};
        for (const currency of this.currencies) {
          if (rates[currency]) {
            filteredRates[currency.toUpperCase()] = rates[currency];
          }
        }

        this.cachedRates = filteredRates;
        this.cacheTimestamp = Date.now();

        return filteredRates;
      } catch (fallbackError) {
        this.logger.error(`Fallback API also failed: ${fallbackError}`);
        
        // Return default/fallback rates if API fails
        return this.getDefaultRates();
      }
    }
  }

  private getDefaultRates(): Record<string, number> {
    // Fallback rates (approximate) in case API is unavailable
    return {
      EUR: 0.92,
      GBP: 0.79,
      BRL: 4.97,
      JPY: 149.50,
      CAD: 1.36,
      AUD: 1.53,
      CHF: 0.88,
      CNY: 7.24,
      INR: 83.12,
      MXN: 17.15,
    };
  }
}

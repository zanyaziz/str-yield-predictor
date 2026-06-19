import dotenv from 'dotenv';
dotenv.config();

export const CONFIG = {
  PORT: process.env.PORT || 3000,
  CENSUS_API_KEY: process.env.CENSUS_API_KEY || 'MOCK_KEY',
  HUD_API_KEY: process.env.HUD_API_KEY || 'MOCK_KEY',
  NPS_API_KEY: process.env.NPS_API_KEY || 'MOCK_KEY',
  FLIGHT_API_KEY: process.env.FLIGHT_API_KEY || 'MOCK_KEY',
  FLIGHT_API_BASE: process.env.FLIGHT_API_BASE || 'http://api.aviationstack.com/v1',
  DEFAULT_AIRPORT_IATA: process.env.DEFAULT_AIRPORT_IATA || 'JFK',
  LOCATION_CSV_PATH: process.env.LOCATION_CSV_PATH || './data/locations.csv',
  CSV_PATH: './data/historical_scans.csv'
};

// Algorithmic weights (Must sum to 1.0)
export const WEIGHTS = {
  TOURISM_GROWTH: 0.6,
  REAL_ESTATE_STAGNATION: 0.4
};
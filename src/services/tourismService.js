import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { CONFIG } from '../config/constants.js';

export const fetchTourismData = async (locationId) => {
  try {
    // Attempt to fetch flight arrival data from Aviationstack (if configured).
    // We expect an IATA airport code to be available via CONFIG.DEFAULT_AIRPORT_IATA
    // or the caller can extend this function to map `locationId` -> closest airport.
    let currentFlightArrivals = 0;
    let historicalFlightArrivals = 0;

    if (CONFIG.FLIGHT_API_KEY && CONFIG.FLIGHT_API_KEY !== 'MOCK_KEY') {
      console.log(`Fetching flight data from Aviationstack for airport=${CONFIG.DEFAULT_AIRPORT_IATA}`);
      try {
        const airport = CONFIG.DEFAULT_AIRPORT_IATA;
        const url = `${CONFIG.FLIGHT_API_BASE}/flights`;
        const resp = await axios.get(url, {
          params: {
            access_key: CONFIG.FLIGHT_API_KEY,
            arr_iata: airport,
            limit: 100
          },
          timeout: 8000
        });

        const flights = (resp.data && resp.data.data) || resp.data || [];
        // Current arrivals: number of flight records returned (recent window)
        currentFlightArrivals = Array.isArray(flights) ? flights.length : 0;
        console.log(`Aviationstack returned ${currentFlightArrivals} flight records (raw payload length: ${Array.isArray(flights) ? flights.length : 0})`);
        // Historical: fallback estimate (85% of current) if not available
        historicalFlightArrivals = Math.max(1, Math.floor(currentFlightArrivals * 0.85));
      } catch (err) {
        console.warn('Aviationstack request failed, falling back to sample values:', err.message);
        currentFlightArrivals = 28000;
        historicalFlightArrivals = 24000;
      }
    } else {
      console.log('No Aviationstack key configured; using simulated flight arrival values.');
      // No flight key configured — keep the previous simulated values
      currentFlightArrivals = 28000;
      historicalFlightArrivals = 24000;
    }

    // NPS visitor data remains simulated for now (requires NPS mapping by location)
    return {
      currentVisitors: 145000,
      historicalVisitors: 100000, // Massive 45% surge
      currentFlightArrivals,
      historicalFlightArrivals
    };
  } catch (error) {
    console.error(`Error pulling data from NPS/Flight logs for ${locationId}:`, error.message);
    throw new Error('Tourism data pipeline failure.');
  }
};

/**
 * Returns an array of core tourist-adjacent regions to run macro scans against.
 */
export const getGlobalLocationDirectory = async () => {
  const csvPath = CONFIG.LOCATION_CSV_PATH || './data/locations.csv';

  try {
    // If a locations CSV exists, read it (expects header: id,name,zip)
    if (fs.existsSync(csvPath)) {
      const raw = fs.readFileSync(csvPath, 'utf8');
      const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      const rows = lines.slice(1).map(line => {
        const parts = line.split(',');
        return {
          id: parts[0].replace(/"/g, ''),
          name: (parts[1] || '').replace(/"/g, ''),
          zip: (parts[2] || '').replace(/"/g, '')
        };
      });
      if (rows.length > 0) return rows;
    }
  } catch (err) {
    console.warn('Failed to read location CSV, falling back to synthetic directory:', err.message);
  }

  // Fallback: generate a synthetic list of 250 locations for broad scanning
  const states = ['WY','TN','NC','CA','FL','CO','NV','UT','AZ','OR','WA','NY','TX','SC','GA','MT','ID','NM','VA','PA','OH','MI','IL','MA','VT'];
  const generated = [];
  let counter = 1;
  while (generated.length < 250) {
    const st = states[generated.length % states.length];
    const countyCode = String(counter % 1000).padStart(3, '0');
    const id = `US-${st}-${countyCode}`;
    const name = `Synthetic County ${counter}, ${st}`;
    const zip = String(10000 + (counter % 89999)).padStart(5, '0');
    generated.push({ id, name, zip });
    counter++;
  }
  return generated;
};
import axios from 'axios';
import { CONFIG } from '../config/constants.js';

/**
 * Robust handling of public API dependencies with a rate-limit fallback.
 */
export const fetchHousingData = async (locationId) => {
  try {
    // Map of US state postal codes to FIPS state codes (two digits)
    const stateToFips = {
      AL: '01', AK: '02', AZ: '04', AR: '05', CA: '06', CO: '08', CT: '09', DE: '10', DC: '11', FL: '12',
      GA: '13', HI: '15', ID: '16', IL: '17', IN: '18', IA: '19', KS: '20', KY: '21', LA: '22', ME: '23',
      MD: '24', MA: '25', MI: '26', MN: '27', MS: '28', MO: '29', MT: '30', NE: '31', NV: '32', NH: '33',
      NJ: '34', NM: '35', NY: '36', NC: '37', ND: '38', OH: '39', OK: '40', OR: '41', PA: '42', RI: '44',
      SC: '45', SD: '46', TN: '47', TX: '48', UT: '49', VT: '50', VA: '51', WA: '53', WV: '54', WI: '55', WY: '56'
    };

    // Default simulated values (fallback)
    let currentMedianPrice = 380000;
    let historicalMedianPrice = 375000; // Minimal 1.3% growth
    let currentPermitVolume = 45;
    let historicalPermitVolume = 50;
    let vacancyRate = 0.11; // 11% vacancy rate

    // Parse locationId expected format: US-<STATE_ABBR>-<COUNTY_FIPS3>
    const parts = (locationId || '').split('-');
    if (parts.length === 3) {
      const stateAbbr = parts[1];
      const countyPart = parts[2];
      const stateFips = stateToFips[stateAbbr];
      const countyFips = countyPart.padStart(3, '0');

      if (stateFips) {
        console.log(`Resolved ${locationId} -> stateFips=${stateFips} countyFips=${countyFips}`);

        if (CONFIG.CENSUS_API_KEY && CONFIG.CENSUS_API_KEY !== 'MOCK_KEY') {
          try {
            // Request median home value and vacancy/total housing units from ACS5
            const vars = 'NAME,B25077_001E,B25002_001E,B25002_003E';
            const url = `https://api.census.gov/data/2021/acs/acs5?get=${vars}&for=county:${countyFips}&in=state:${stateFips}&key=${CONFIG.CENSUS_API_KEY}`;
            const resp = await axios.get(url, { timeout: 8000 });
            if (Array.isArray(resp.data) && resp.data.length > 1) {
              const header = resp.data[0];
              const values = resp.data[1];
              const map = header.reduce((acc, key, idx) => ({ ...acc, [key]: values[idx] }), {});

              const medianVal = parseInt(map['B25077_001E'], 10);
              if (!isNaN(medianVal)) currentMedianPrice = medianVal;

              const totalUnits = parseInt(map['B25002_001E'], 10);
              const vacantUnits = parseInt(map['B25002_003E'], 10);
              if (!isNaN(totalUnits) && totalUnits > 0 && !isNaN(vacantUnits)) {
                vacancyRate = +(vacantUnits / totalUnits).toFixed(4);
              }

              // Use a simple heuristic for historical median price when not available
              historicalMedianPrice = Math.round(currentMedianPrice * 0.99);

              console.log(`Census: median=${currentMedianPrice}, vacancyRate=${vacancyRate}`);
            } else {
              console.warn('Census returned no data for requested FIPS; using simulated housing values.');
            }
          } catch (err) {
            console.warn('Census API request failed, using simulated housing values:', err.message);
          }
        } else {
          console.log('No Census API key configured; using simulated housing values.');
        }

        // Permit volumes: try HUD detection, otherwise keep simulated values
        if (CONFIG.HUD_API_KEY && CONFIG.HUD_API_KEY !== 'MOCK_KEY') {
          console.log('HUD API key detected; advanced permit lookup could be implemented here.');
          // TODO: integrate with a HUD endpoint for permit/affordable housing stats when dataset chosen.
        }
      } else {
        console.warn(`Unknown state abbreviation in locationId: ${stateAbbr}; using fallback simulated values.`);
      }
    } else {
      console.warn(`locationId '${locationId}' did not match expected pattern; using simulated housing values.`);
    }

    return {
      currentMedianPrice,
      historicalMedianPrice,
      currentPermitVolume,
      historicalPermitVolume,
      vacancyRate
    };
  } catch (error) {
    console.error(`Error pulling data from Census/HUD for ${locationId}:`, error.message);
    throw new Error('Housing data pipeline failure.');
  }
};
import fs from 'fs';
import path from 'path';
import { createObjectCsvWriter } from 'csv-writer';
import { CONFIG } from '../config/constants.js';
import { fetchHousingData } from './housingService.js';
import { fetchTourismData } from './tourismService.js';
import { getGlobalLocationDirectory } from './tourismService.js';
import { calculateDivergenceScore } from '../utils/mathUtils.js';

export const appendScanToCsv = async (scanRecords) => {
  const dir = path.dirname(CONFIG.CSV_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const fileExists = fs.existsSync(CONFIG.CSV_PATH);

  const csvWriter = createObjectCsvWriter({
    path: CONFIG.CSV_PATH,
    header: [
      { id: 'scanDate', title: 'SCAN_DATE' },
      { id: 'locationName', title: 'LOCATION_NAME' },
      { id: 'zipCode', title: 'ZIP_CODE' },
      { id: 'rating', title: 'DIVERGENCE_RATING' },
      { id: 'tourismGrowthPct', title: 'TOURISM_GROWTH_PCT' },
      { id: 'homePriceGrowthPct', title: 'HOME_PRICE_GROWTH_PCT' },
      { id: 'permitGrowthPct', title: 'PERMIT_GROWTH_PCT' },
      { id: 'vacancyRatePct', title: 'VACANCY_RATE_PCT' }
    ],
    append: fileExists
  });

  await csvWriter.writeRecords(scanRecords);
  console.log(`Successfully appended ${scanRecords.length} records to ${CONFIG.CSV_PATH}`);
};

/**
 * Primary script function execution for standalone or cron workflow.
 */
export const runAndLogGlobalScan = async () => {
  console.log(`Initiating systematic STR macro scan: ${new Date().toISOString()}`);
  const locations = await getGlobalLocationDirectory();
  const rawResults = [];

  for (const loc of locations) {
    try {
      const [housing, tourism] = await Promise.all([
        fetchHousingData(loc.id),
        fetchTourismData(loc.id)
      ]);

      const analysis = calculateDivergenceScore(housing, tourism);
      
      rawResults.push({
        scanDate: new Date().toISOString().split('T')[0],
        locationName: loc.name,
        zipCode: loc.zip,
        rating: analysis.rating,
        ...analysis.breakdown
      });

      // Guard rail to prevent flooding government endpoints
      await new Promise(resolve => setTimeout(resolve, 100));
    } catch (err) {
      console.warn(`Skipping partition ${loc.name} due to internal timeout limit.`);
    }
  }

  // Sort and isolate top performers
  const top100 = rawResults
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 100);

  if (top100.length > 0) {
    await appendScanToCsv(top100);
  }
  return top100;
};
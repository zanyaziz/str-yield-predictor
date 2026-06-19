import { fetchHousingData } from '../services/housingService.js';
import { fetchTourismData } from '../services/tourismService.js';
import { runAndLogGlobalScan } from '../services/csvService.js';
import { calculateDivergenceScore } from '../utils/mathUtils.js';

export const getTop100 = async (req, res, next) => {
  try {
    const opportunities = await runAndLogGlobalScan();
    res.status(200).json({ success: true, count: opportunities.length, data: opportunities });
  } catch (error) {
    next(error);
  }
};

export const scoreLocation = async (req, res, next) => {
  try {
    const { location } = req.params;
    // Parallelize processing to slash round-trip delay time
    const [housing, tourism] = await Promise.all([
      fetchHousingData(location),
      fetchTourismData(location)
    ]);

    const evaluation = calculateDivergenceScore(housing, tourism);

    // If caller requests debugging, include raw service outputs to help diagnose
    if (req.query && req.query.debug === 'true') {
      return res.status(200).json({
        success: true,
        location,
        investmentRating: evaluation.rating,
        metricsBreakdown: evaluation.breakdown,
        raw: { housing, tourism }
      });
    }

    res.status(200).json({
      success: true,
      location,
      investmentRating: evaluation.rating,
      metricsBreakdown: evaluation.breakdown
    });
  } catch (error) {
    next(error);
  }
};
/**
 * Normalizes a value to a 0-1 scale using Min-Max scaling.
 */
export const minMaxNormalize = (value, min, max) => {
  if (max === min) return 0;
  return (value - min) / (max - min);
};

/**
 * Calculates the percentage change between two periods.
 */
export const calculateGrowthRate = (current, historical) => {
  if (!historical || historical === 0) return 0;
  return (current - historical) / historical;
};

/**
 * Core Divergence Metric Algorithm
 * Compares accelerating tourism traffic against flat/declining real estate indicators.
 */
export const calculateDivergenceScore = (housingData, tourismData) => {
  // 1. Calculate Tourism Growth Metric (Higher growth = Higher score)
  const visitorGrowth = calculateGrowthRate(tourismData.currentVisitors, tourismData.historicalVisitors);
  const flightGrowth = calculateGrowthRate(tourismData.currentFlightArrivals, tourismData.historicalFlightArrivals);
  const compositeTourismGrowth = (visitorGrowth * 0.7) + (flightGrowth * 0.3);

  // 2. Calculate Real Estate Stagnation Metric 
  // We want LOW home price growth, LOW permit growth, but HIGH vacancy stability
  const priceGrowth = calculateGrowthRate(housingData.currentMedianPrice, housingData.historicalMedianPrice);
  const permitGrowth = calculateGrowthRate(housingData.currentPermitVolume, housingData.historicalPermitVolume);
  
  // Inverse price and permit growth because stagnation is positive for our arbitrage play
  const priceStagnationFactor = priceGrowth <= 0 ? 1 : Math.max(0, 1 - priceGrowth);
  const permitStagnationFactor = permitGrowth <= 0 ? 1 : Math.max(0, 1 - permitGrowth);
  const vacancyFactor = Math.min(1, housingData.vacancyRate / 0.15); // Benchmark against a healthy 15% cap

  const compositeHousingStagnation = (priceStagnationFactor * 0.5) + (permitStagnationFactor * 0.3) + (vacancyFactor * 0.2);

  // 3. Normalize components to bounds [0, 1] for safety
  const safeTourism = Math.max(0, Math.min(1, compositeTourismGrowth));
  const safeHousing = Math.max(0, Math.min(1, compositeHousingStagnation));

  // 4. Compute Weighted Cap Rate Potential Score
  // High tourism growth (e.g., 0.9) + High housing stagnation (e.g., 0.8) = Prime Arbitrage
  const rawScore = (safeTourism * 0.6) + (safeHousing * 0.4);
  
  // Scale to a clean 0-10 rating
  const finalRating = (rawScore * 10).toFixed(1);

  return {
    rating: parseFloat(finalRating),
    breakdown: {
      tourismGrowthPct: (compositeTourismGrowth * 100).toFixed(1) + '%',
      homePriceGrowthPct: (priceGrowth * 100).toFixed(1) + '%',
      permitGrowthPct: (permitGrowth * 100).toFixed(1) + '%',
      vacancyRatePct: (housingData.vacancyRate * 100).toFixed(1) + '%'
    }
  };
};
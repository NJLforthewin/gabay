/**
 * History Stats Response Interface
 */
export interface HistoryStatsResponse {
  peakActivityTime: {
    hour: string;
    label: string;
    eventCount: number;
  };
  avgDailyDistance: {
    value: number;
    unit: string;
    totalDistance: number;
    avgDailyDistance: number;
    display: string;
  };
  mostFrequentLocation: {
    name: string;
    visits: number;
    percentage: number;
    display: string;
  };
  deviceUptime: {
    percentage: number;
    activeDays: number;
    totalDays: number;
    display: string;
  };
  metadata?: {
    startDate: string;
    endDate: string;
    deviceId: number;
    calculatedAt: string;
  };
}

/**
 * Formatted stats for UI display
 */
export interface FormattedHistoryStats {
  peakActivity: {
    value: string;
    label: string;
    subtitle: string;
  };
  avgDistance: {
    value: string;
    label: string;
    subtitle: string;
  };
  frequentLocation: {
    value: string;
    label: string;
    subtitle: string;
  };
  uptime: {
    value: string;
    label: string;
    subtitle: string;
  };
}

/**
 * Format history stats response for UI display
 * @param stats - Raw history stats response from backend
 * @returns Formatted stats ready for display
 */
export function formatHistoryStats(stats: HistoryStatsResponse): FormattedHistoryStats {
  // Defensive checks for missing data
  const peakTime = stats?.peakActivityTime || { hour: '--', label: '--', eventCount: 0 };
  const distances = stats?.avgDailyDistance || { value: 0, unit: 'km', totalDistance: 0, avgDailyDistance: 0, display: '0 km' };
  const locations = stats?.mostFrequentLocation || { name: '--', visits: 0, percentage: 0, display: '--' };
  const uptime = stats?.deviceUptime || { percentage: 0, activeDays: 0, totalDays: 0, display: '0%' };

  return {
    peakActivity: {
      value: peakTime?.label || '--',
      label: 'Peak Activity Time',
      subtitle: `(${peakTime?.eventCount || 0} events)`,
    },
    avgDistance: {
      value: distances?.display || '0 km',
      label: 'Avg Daily Distance',
      subtitle: `(${distances?.totalDistance || 0} km total)`,
    },
    frequentLocation: {
      value: locations?.name || '--',
      label: 'Most Frequent Location',
      subtitle: `(${locations?.visits || 0} visits)`,
    },
    uptime: {
      value: uptime?.display || '0%',
      label: 'Device Uptime',
      subtitle: `(${uptime?.activeDays || 0}/${uptime?.totalDays || 0} days)`,
    },
  };
}

/**
 * Create a summary card data from formatted stats
 * @param formatted - Formatted stats
 * @returns Array of card data for summary section
 */
export function createSummaryCards(formatted: FormattedHistoryStats) {
  return [
    {
      num: formatted.peakActivity.value,
      label: formatted.peakActivity.label,
      subtitle: formatted.peakActivity.subtitle,
    },
    {
      num: formatted.avgDistance.value,
      label: formatted.avgDistance.label,
      subtitle: formatted.avgDistance.subtitle,
    },
    {
      num: formatted.frequentLocation.value,
      label: formatted.frequentLocation.label,
      subtitle: formatted.frequentLocation.subtitle,
    },
    {
      num: formatted.uptime.value,
      label: formatted.uptime.label,
      subtitle: formatted.uptime.subtitle,
    },
  ];
}

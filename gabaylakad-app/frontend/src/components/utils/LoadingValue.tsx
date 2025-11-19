import React from 'react';
import ShimmerValue from './ShimmerValue';

interface LoadingValueProps {
  loading: boolean;
  value: React.ReactNode;
  className?: string;
  title?: string;
  compact?: boolean;
  height?: string;
}

const LoadingValue: React.FC<LoadingValueProps> = ({ loading, value, className = '', title, compact = false, height }) => (
  <div className={className} title={title}>
    <div className="loading-value-inner">
{loading ? <ShimmerValue width="0" height={height} /> : value}    </div>
  </div>
);

export default LoadingValue;
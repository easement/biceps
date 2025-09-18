import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import BicepsRadarChart from '../../components/BicepsRadarChart';

// Mock Recharts to avoid canvas issues in tests
vi.mock('recharts', () => ({
  RadarChart: ({ children, data }: any) => (
    <div data-testid="radar-chart" data-chart-data={JSON.stringify(data)}>
      {children}
    </div>
  ),
  PolarGrid: () => <div data-testid="polar-grid" />,
  PolarAngleAxis: ({ dataKey }: any) => <div data-testid="polar-angle-axis" data-key={dataKey} />,
  PolarRadiusAxis: () => <div data-testid="polar-radius-axis" />,
  Radar: ({ name, dataKey }: any) => <div data-testid="radar" data-name={name} data-key={dataKey} />,
  ResponsiveContainer: ({ children }: any) => <div data-testid="responsive-container">{children}</div>,
  Legend: () => <div data-testid="legend" />,
}));

describe('BicepsRadarChart', () => {
  const mockRatings = [
    {
      principle: 'BELONGING',
      subCategory: 'COMMUNITY',
      currentRating: 'HIGH',
      importance: 'HIGH',
      alignment: 'HIGH'
    },
    {
      principle: 'BELONGING',
      subCategory: 'CONNECTION',
      currentRating: 'MEDIUM',
      importance: 'HIGH',
      alignment: 'MEDIUM'
    },
    {
      principle: 'IMPROVEMENT',
      subCategory: 'PERSONAL_GROWTH',
      currentRating: 'HIGH',
      importance: 'MEDIUM',
      alignment: 'HIGH'
    }
  ];

  it('should render radar chart with title', () => {
    render(
      <BicepsRadarChart 
        ratings={mockRatings} 
        title="Test BICEPS Chart" 
      />
    );

    expect(screen.getByText('Test BICEPS Chart')).toBeInTheDocument();
    expect(screen.getByTestId('radar-chart')).toBeInTheDocument();
    expect(screen.getByTestId('responsive-container')).toBeInTheDocument();
  });

  it('should render radar chart without title when not provided', () => {
    render(<BicepsRadarChart ratings={mockRatings} />);

    expect(screen.queryByText('Test BICEPS Chart')).not.toBeInTheDocument();
    expect(screen.getByTestId('radar-chart')).toBeInTheDocument();
  });

  it('should render legend when showLegend is true', () => {
    render(
      <BicepsRadarChart 
        ratings={mockRatings} 
        showLegend={true}
      />
    );

    expect(screen.getByTestId('legend')).toBeInTheDocument();
  });

  it('should not render legend when showLegend is false', () => {
    render(
      <BicepsRadarChart 
        ratings={mockRatings} 
        showLegend={false}
      />
    );

    expect(screen.queryByTestId('legend')).not.toBeInTheDocument();
  });

  it('should aggregate ratings by principle correctly', () => {
    render(<BicepsRadarChart ratings={mockRatings} />);

    const chartElement = screen.getByTestId('radar-chart');
    const chartData = JSON.parse(chartElement.getAttribute('data-chart-data') || '[]');

    // Should have 2 principles (BELONGING and IMPROVEMENT)
    expect(chartData).toHaveLength(2);
    
    // Check if principles are correctly formatted
    const belongingData = chartData.find((item: any) => item.principle === 'Belonging');
    const improvementData = chartData.find((item: any) => item.principle === 'Improvement');
    
    expect(belongingData).toBeDefined();
    expect(improvementData).toBeDefined();
  });
});

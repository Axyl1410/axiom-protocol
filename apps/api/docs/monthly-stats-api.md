# Transfer History API - Monthly Stats

## New Endpoints

### 1. Monthly Statistics

Get aggregated lock/burn statistics by month for a specific year.

**Endpoint:** `GET /transfer-history/stats/monthly`

**Query Parameters:**

- `year` (optional): Year to get statistics for (default: current year)
- `bridgeAddress` (optional): Filter by specific bridge contract
- `chainId` (optional): Filter by specific chain ID
- `token` (optional): Filter by specific token address

**Response:**

```json
{
  "year": 2024,
  "data": [
    {
      "month": 1,
      "monthName": "January",
      "totalLocked": "1000000000000000000000",
      "totalBurned": "500000000000000000000",
      "lockedCount": 25,
      "burnedCount": 12
    }
    // ... other months
  ],
  "summary": {
    "totalLocked": "12000000000000000000000",
    "totalBurned": "8000000000000000000000",
    "totalLockedCount": 300,
    "totalBurnedCount": 150
  }
}
```

### 2. Chart Data

Get formatted data optimized for charting libraries (amounts converted to ether).

**Endpoint:** `GET /transfer-history/stats/chart`

**Query Parameters:** Same as monthly stats

**Response:**

```json
{
  "chartData": [
    {
      "month": "Jan",
      "locked": 1000.5,
      "burned": 500.25,
      "year": 2024,
      "monthNumber": 1
    }
    // ... other months
  ],
  "totalStats": {
    "totalLocked": "12000000000000000000000",
    "totalBurned": "8000000000000000000000",
    "totalLockedCount": 300,
    "totalBurnedCount": 150,
    "netLocked": "4000000000000000000000"
  }
}
```

### 3. Total Statistics

Get all-time statistics (no date filtering).

**Endpoint:** `GET /transfer-history/stats/total`

**Query Parameters:**

- `bridgeAddress` (optional): Filter by specific bridge contract
- `chainId` (optional): Filter by specific chain ID
- `token` (optional): Filter by specific token address

**Response:**

```json
{
  "totalLocked": "50000000000000000000000",
  "totalBurned": "30000000000000000000000",
  "totalLockedCount": 1200,
  "totalBurnedCount": 800,
  "netLocked": "20000000000000000000000"
}
```

## Usage Examples

### React Chart.js Integration

```typescript
import { useEffect, useState } from 'react';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

interface ChartData {
  chartData: Array<{
    month: string;
    locked: number;
    burned: number;
    year: number;
    monthNumber: number;
  }>;
  totalStats: {
    totalLocked: string;
    totalBurned: string;
    totalLockedCount: number;
    totalBurnedCount: number;
    netLocked: string;
  };
}

export function BridgeStatsChart() {
  const [data, setData] = useState<ChartData | null>(null);
  const [year, setYear] = useState(2024);

  useEffect(() => {
    fetch(`/api/transfer-history/stats/chart?year=${year}`)
      .then(res => res.json())
      .then(setData);
  }, [year]);

  if (!data) return <div>Loading...</div>;

  const chartData = {
    labels: data.chartData.map(d => d.month),
    datasets: [
      {
        label: 'Locked',
        data: data.chartData.map(d => d.locked),
        backgroundColor: 'rgba(53, 162, 235, 0.8)',
      },
      {
        label: 'Burned',
        data: data.chartData.map(d => d.burned),
        backgroundColor: 'rgba(255, 99, 132, 0.8)',
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: true,
        text: `Bridge Activity ${year}`,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: 'Amount (ETH)',
        },
      },
    },
  };

  return (
    <div>
      <div className="mb-4">
        <select value={year} onChange={(e) => setYear(Number(e.target.value))}>
          {[2024, 2023, 2022].map(y => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      <Bar data={chartData} options={options} />

      <div className="mt-4 p-4 bg-gray-100 rounded">
        <h3>Total Statistics</h3>
        <p>Total Locked: {(Number(data.totalStats.totalLocked) / 1e18).toFixed(2)} ETH</p>
        <p>Total Burned: {(Number(data.totalStats.totalBurned) / 1e18).toFixed(2)} ETH</p>
        <p>Net Locked: {(Number(data.totalStats.netLocked) / 1e18).toFixed(2)} ETH</p>
        <p>Transactions: {data.totalStats.totalLockedCount + data.totalStats.totalBurnedCount}</p>
      </div>
    </div>
  );
}
```

### Recharts Integration

```typescript
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export function BridgeStatsLineChart({ data }: { data: ChartData }) {
  return (
    <ResponsiveContainer width="100%" height={400}>
      <LineChart data={data.chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="month" />
        <YAxis />
        <Tooltip formatter={(value, name) => [`${value} ETH`, name]} />
        <Legend />
        <Line
          type="monotone"
          dataKey="locked"
          stroke="#8884d8"
          strokeWidth={2}
          name="Locked"
        />
        <Line
          type="monotone"
          dataKey="burned"
          stroke="#82ca9d"
          strokeWidth={2}
          name="Burned"
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
```

## Amount Format Notes

- All amounts in the database are stored as strings representing wei (10^18 smallest unit)
- The `/stats/monthly` endpoint returns raw wei amounts as strings
- The `/stats/chart` endpoint converts to ether (divided by 10^18) for easier charting
- Frontend should handle BigInt conversion for precise calculations when needed

import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { RevenueSummary } from "./RevenueSummary";
import { SecureAPI } from "../lib/secureApi";

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];
const FIRST_YEAR = 2024;
const YEARS = Array.from({ length: new Date().getFullYear() - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i);

const Dashboard: React.FC = () => {
  const [properties, setProperties] = useState<{ id: string; name: string }[]>([]);
  const [selectedProperty, setSelectedProperty] = useState('');
  // The sample data only has bookings in March 2024
  const [month, setMonth] = useState(3);
  const [year, setYear] = useState(2024);
  const [status, setStatus] = useState('Loading properties...');

  useEffect(() => {
    SecureAPI.getDashboardProperties()
      .then((list) => {
        setProperties(list);
        setSelectedProperty(list[0]?.id ?? '');
        setStatus('No properties found');
      })
      .catch((err) => {
        console.error(err);
        setStatus('Failed to load properties');
      });
  }, []);

  const stepMonth = (delta: number) => {
    const next = new Date(year, month - 1 + delta, 1);
    setMonth(next.getMonth() + 1);
    setYear(next.getFullYear());
  };

  return (
    <div className="p-4 lg:p-6 min-h-full">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold mb-6 text-gray-900">Property Management Dashboard</h1>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 lg:p-6">
          <div className="mb-6">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
              <div>
                <h2 className="text-lg lg:text-xl font-medium text-gray-900 mb-2">Revenue Overview</h2>
                <p className="text-sm lg:text-base text-gray-600">
                  Monthly performance insights for your properties
                </p>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-4">
                {/* Month Selector */}
                <div className="flex flex-col">
                  <span className="text-xs font-medium text-gray-700 mb-1">Period</span>
                  <div className="flex items-stretch border border-gray-300 rounded-md shadow-sm overflow-hidden">
                    <button
                      type="button"
                      aria-label="Previous month"
                      disabled={year === YEARS[0] && month === 1}
                      onClick={() => stepMonth(-1)}
                      className="px-2 py-2 text-gray-500 hover:bg-gray-50 hover:text-gray-900 disabled:opacity-40 disabled:pointer-events-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <select
                      id="revenue-month"
                      aria-label="Month"
                      value={month}
                      onChange={(e) => setMonth(Number(e.target.value))}
                      className="flex-1 sm:flex-none py-2 px-1 bg-transparent border-0 text-sm font-medium text-gray-900 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
                    >
                      {MONTHS.map((name, i) => (
                        <option key={name} value={i + 1}>{name}</option>
                      ))}
                    </select>
                    <select
                      id="revenue-year"
                      aria-label="Year"
                      value={year}
                      onChange={(e) => setYear(Number(e.target.value))}
                      className="flex-1 sm:flex-none py-2 px-1 bg-transparent border-0 text-sm font-medium text-gray-900 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
                    >
                      {YEARS.map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      aria-label="Next month"
                      disabled={year === YEARS[YEARS.length - 1] && month === 12}
                      onClick={() => stepMonth(1)}
                      className="px-2 py-2 text-gray-500 hover:bg-gray-50 hover:text-gray-900 disabled:opacity-40 disabled:pointer-events-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Property Selector */}
                <div className="flex flex-col sm:items-end">
                  <label className="text-xs font-medium text-gray-700 mb-1">Select Property</label>
                  <select
                    value={selectedProperty}
                    onChange={(e) => setSelectedProperty(e.target.value)}
                    className="block w-full sm:w-auto min-w-[200px] px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
                  >
                    {properties.map((property) => (
                      <option key={property.id} value={property.id}>
                        {property.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            {selectedProperty ? (
              <RevenueSummary propertyId={selectedProperty} month={month} year={year} />
            ) : (
              <p className="text-sm text-gray-600">{status}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

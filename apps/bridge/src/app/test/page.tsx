"use client";

import { useState } from "react";

import { testParseUnits } from "@/lib/test-utils";

export default function TestPage() {
  const [results, setResults] = useState<any>(null);

  const runTest = () => {
    const testResults = testParseUnits();

    setResults(testResults);
  };

  return (
    <div className="container mx-auto p-8">
      <h1 className="mb-4 text-2xl font-bold">ParseUnits Test Page</h1>

      <button
        className="mb-4 rounded bg-blue-500 px-4 py-2 text-white"
        onClick={runTest}
      >
        Run Test
      </button>

      {results && (
        <div className="space-y-4">
          <div className="rounded border p-4">
            <h2 className="font-bold">ETH Test (18 decimals)</h2>
            <p>Input: {results.eth.input}</p>
            <p>Output: {results.eth.output}</p>
            <p>Expected: {results.eth.expected}</p>
            <p
              className={results.eth.match ? "text-green-600" : "text-red-600"}
            >
              Match: {results.eth.match ? "✓" : "✗"}
            </p>
            <p>Formatted back: {results.eth.formatted}</p>
          </div>

          <div className="rounded border p-4">
            <h2 className="font-bold">USDC Test (6 decimals)</h2>
            <p>Input: {results.usdc.input}</p>
            <p>Output: {results.usdc.output}</p>
            <p>Expected: {results.usdc.expected}</p>
            <p
              className={results.usdc.match ? "text-green-600" : "text-red-600"}
            >
              Match: {results.usdc.match ? "✓" : "✗"}
            </p>
            <p>Formatted back: {results.usdc.formatted}</p>
          </div>

          <div className="rounded border p-4">
            <h2 className="font-bold">Decimal Test (10.5)</h2>
            <p>Input: {results.decimal.input}</p>
            <p>Output: {results.decimal.output}</p>
            <p>Expected: {results.decimal.expected}</p>
            <p
              className={
                results.decimal.match ? "text-green-600" : "text-red-600"
              }
            >
              Match: {results.decimal.match ? "✓" : "✗"}
            </p>
          </div>

          <div className="rounded border p-4">
            <h2 className="font-bold">Small Amount Test (0.1)</h2>
            <p>Input: {results.small.input}</p>
            <p>Output: {results.small.output}</p>
            <p>Expected: {results.small.expected}</p>
            <p
              className={
                results.small.match ? "text-green-600" : "text-red-600"
              }
            >
              Match: {results.small.match ? "✓" : "✗"}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

import { NextRequest, NextResponse } from "next/server";

// Set API_BASE_URL environment variable to point to your backend API
// Default: http://localhost:3001
const API_BASE_URL = process.env.API_BASE_URL || "http://localhost:3001";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const address = searchParams.get("address");

    if (!address) {
      return NextResponse.json(
        { error: "Address parameter is required" },
        { status: 400 },
      );
    }

    // Proxy request to backend API
    const backendUrl = `${API_BASE_URL}/transfer-history/${address}`;
    const backendResponse = await fetch(backendUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!backendResponse.ok) {
      throw new Error(
        `Backend API error: ${backendResponse.status} + ${backendResponse.statusText}`,
      );
    }

    const data = await backendResponse.json();

    // Transform the response to match the expected format in wallet-action.tsx
    const transformedData = transformTransferHistoryResponse(data);

    return NextResponse.json(transformedData);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch transfer history" + error },
      { status: 500 },
    );
  }
}

// Transform backend response to match frontend interface
function transformTransferHistoryResponse(backendData: any) {
  const { lockedEvents = [], burnEvents = [] } = backendData;

  const transformedEvents = [
    ...lockedEvents.map((event: any) => ({
      id: event.id || `${event.transactionHash}-${event.logIndex}`,
      amount: event.amount || "0",
      tokenSymbol: event.tokenSymbol || "ETH",
      fromChain: event.fromChain || "Ethereum",
      toChain: event.toChain || "Pione",
      operation: "lock",
      status: getStatusFromEvent(event),
      timestamp: event.timestamp || new Date().toISOString(),
      txHash: event.transactionHash || "",
    })),
    ...burnEvents.map((event: any) => ({
      id: event.id || `${event.transactionHash}-${event.logIndex}`,
      amount: event.amount || "0",
      tokenSymbol: event.tokenSymbol || "PZO",
      fromChain: event.fromChain || "Pione",
      toChain: event.toChain || "Ethereum",
      operation: "burn",
      status: getStatusFromEvent(event),
      timestamp: event.timestamp || new Date().toISOString(),
      txHash: event.transactionHash || "",
    })),
  ];

  // Sort by timestamp descending
  return transformedEvents.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  );
}

function getStatusFromEvent(event: any): string {
  // This is a simplified status mapping
  // You might want to implement more sophisticated status logic based on your requirements
  if (event.status) {
    return event.status;
  }

  // Default to completed if no status is provided
  return "completed";
}

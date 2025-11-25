// app/api/datasets/route.ts
import { NextRequest, NextResponse } from 'next/server';

// Basit bir in-memory storage (gerçek uygulamada database kullan)
let datasets: any[] = [];

export async function GET() {
  return NextResponse.json({ datasets });
}

export async function POST(request: NextRequest) {
  try {
    const { name, data, type } = await request.json();
    
    const newDataset = {
      id: Date.now().toString(),
      name,
      data,
      type,
      createdAt: new Date().toISOString(),
      size: JSON.stringify(data).length
    };
    
    datasets.push(newDataset);
    
    return NextResponse.json({ 
      success: true, 
      dataset: newDataset,
      totalDatasets: datasets.length 
    });
    
  } catch (error) {
    return NextResponse.json(
      { error: 'Dataset eklenemedi' },
      { status: 500 }
    );
  }
}
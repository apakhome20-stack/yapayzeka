// app/api/learn/route.ts
import { NextRequest, NextResponse } from 'next/server';

let learnedData: any[] = [];

export async function GET() {
  return NextResponse.json({ learnedData });
}

export async function POST(request: NextRequest) {
  try {
    const { question, answer, context } = await request.json();
    
    const newLearning = {
      id: Date.now().toString(),
      question: question.toLowerCase(),
      answer,
      context,
      learnedAt: new Date().toISOString(),
      confidence: 0.8 // Başlangıç güven skoru
    };
    
    learnedData.push(newLearning);
    
    return NextResponse.json({ 
      success: true, 
      learning: newLearning,
      totalLearned: learnedData.length 
    });
    
  } catch (error) {
    return NextResponse.json(
      { error: 'Öğrenme kaydedilemedi' },
      { status: 500 }
    );
  }
}
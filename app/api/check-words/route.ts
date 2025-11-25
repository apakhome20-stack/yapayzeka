// app/api/check-text/route.ts
import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

// Türkçe kelimeleri bellekte tutmak için
let turkishWords: Set<string>;

function loadTurkishWords() {
  if (!turkishWords) {
    try {
      const filePath = path.join(process.cwd(), 'public', 'ALL_TURKISH_WORDS.txt');
      const fileContent = fs.readFileSync(filePath, 'utf-8');
      const words = fileContent.split('\n')
        .map(word => word.trim().toLowerCase())
        .filter(word => word.length > 1);
      
      turkishWords = new Set(words);
      console.log(`Türkçe kelime dataset'i yüklendi: ${turkishWords.size} kelime`);
    } catch (error) {
      console.error('Dataset yükleme hatası:', error);
      turkishWords = new Set(); // Boş set ile devam et
    }
  }
  return turkishWords;
}

export async function POST(request: NextRequest) {
  try {
    const { text, mode = 'quality' } = await request.json();
    
    if (!text || typeof text !== 'string') {
      return NextResponse.json({ error: 'Geçersiz metin' }, { status: 400 });
    }

    const wordSet = loadTurkishWords();
    
    // Metni temizle ve kelimelere ayır
    const cleanText = text.toLowerCase()
      .replace(/[^\wğüşıöçĞÜŞİÖÇ\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    
    const words = cleanText.split(/\s+/).filter(word => word.length > 1);
    
    if (words.length === 0) {
      return NextResponse.json({
        confidence: 0,
        unknownWords: [],
        suggestions: [],
        totalWords: 0,
        knownWords: 0
      });
    }

    // Bilinmeyen kelimeleri bul
    const unknownWords = words.filter(word => !wordSet.has(word));
    const confidence = 1 - (unknownWords.length / words.length);
    
    // Öneriler oluştur (basit bir öneri sistemi)
    const suggestions = unknownWords.map(unknownWord => {
      const similarWords = Array.from(wordSet).filter(word => 
        word.startsWith(unknownWord.slice(0, 3)) || 
        word.includes(unknownWord)
      ).slice(0, 5); // En fazla 5 öneri
      
      return {
        original: unknownWord,
        suggestions: similarWords
      };
    });

    return NextResponse.json({
      confidence: Math.max(0, Math.min(1, confidence)), // 0-1 arası
      unknownWords,
      suggestions,
      totalWords: words.length,
      knownWords: words.length - unknownWords.length,
      quality: confidence > 0.8 ? 'mükemmel' : 
               confidence > 0.6 ? 'iyi' : 
               confidence > 0.4 ? 'orta' : 'zayıf'
    });
    
  } catch (error) {
    console.error('Metin kontrol hatası:', error);
    return NextResponse.json(
      { error: 'Metin kontrolü başarısız' },
      { status: 500 }
    );
  }
}
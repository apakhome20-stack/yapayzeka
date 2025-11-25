// app/api/chat/route.ts
import { NextRequest, NextResponse } from 'next/server';

// Basit bir AI motoru simülasyonu
class TurkishHistoryAI {
  private datasets: any[] = [];
  private learnings: any[] = [];

  constructor() {
    this.loadInitialData();
  }

  private loadInitialData() {
    // Ana Türk tarihi dataseti
    this.datasets = [
      {
        id: 'main_history',
        name: 'Türk Tarihi Ana Dataset',
        data: [
          {
            question: "osmanlı imparatorluğu ne zaman kuruldu",
            answer: "Osmanlı İmparatorluğu 1299 yılında Osman Gazi tarafından Söğüt'te kurulmuştur. Kuruluş, Anadolu Selçuklu Devleti'nin zayıflamasıyla ortaya çıkan beylikler döneminde gerçekleşmiştir."
          },
          {
            question: "istanbul ne zaman fethedildi",
            answer: "İstanbul 29 Mayıs 1453 tarihinde Fatih Sultan Mehmet tarafından fethedilmiştir. Bu fetihle birlikte Orta Çağ kapanmış ve Yeni Çağ başlamıştır."
          },
          {
            question: "malazgirt savaşı ne zaman oldu",
            answer: "Malazgirt Savaşı 26 Ağustos 1071 tarihinde Büyük Selçuklu Sultanı Alparslan ile Bizans İmparatoru Romen Diyojen arasında gerçekleşmiştir. Bu savaş Anadolu'nun kapılarını Türklere açmıştır."
          },
          {
            question: "mete han kimdir",
            answer: "Mete Han, MÖ 209-174 yılları arasında hüküm süren Hun İmparatorluğu'nun kurucusudur. Tarihte ilk düzenli Türk ordusunu kurmuş ve onlu sistemi getirmiştir."
          },
          {
            question: "kurtuluş savaşı ne zaman başladı",
            answer: "Kurtuluş Savaşı 19 Mayıs 1919'da Mustafa Kemal Atatürk'ün Samsun'a çıkışıyla başlamış, 29 Ekim 1923'te Cumhuriyet'in ilanıyla sona ermiştir."
          },
          {
            question: "cumhuriyet ne zaman ilan edildi",
            answer: "Türkiye Cumhuriyeti 29 Ekim 1923 tarihinde Mustafa Kemal Atatürk önderliğinde ilan edilmiştir."
          },
          {
            question: "atatürk kimdir",
            answer: "Mustafa Kemal Atatürk, Türkiye Cumhuriyeti'nin kurucusu ve ilk cumhurbaşkanıdır. 1881-1938 yılları arasında yaşamış, Kurtuluş Savaşı'nı yönetmiş ve modern Türkiye'yi kurmuştur."
          },
          {
            question: "çanakkale savaşı ne zaman oldu",
            answer: "Çanakkale Savaşı I. Dünya Savaşı sırasında 1915-1916 yılları arasında gerçekleşmiştir. Osmanlı İmparatorluğu'nun zaferiyle sonuçlanmıştır."
          }
        ],
        active: true
      }
    ];
  }

  // Türkçe metin işleme
  private preprocessText(text: string): string {
    return text
      .toLowerCase()
      .replace(/[^\wğüşıöçĞÜŞİÖÇ\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Benzerlik hesaplama
  private calculateSimilarity(text1: string, text2: string): number {
    const words1 = new Set(this.preprocessText(text1).split(' '));
    const words2 = new Set(this.preprocessText(text2).split(' '));
    
    const intersection = new Set([...words1].filter(x => words2.has(x)));
    const union = new Set([...words1, ...words2]);
    
    return intersection.size / union.size;
  }

  // AI yanıtı oluştur
  async generateResponse(question: string): Promise<{answer: string, source: string, confidence: number}> {
    const processedQuestion = this.preprocessText(question);
    
    // Önce öğrenilmiş cevaplarda ara
    for (const learning of this.learnings) {
      const similarity = this.calculateSimilarity(processedQuestion, learning.question);
      if (similarity > 0.6) {
        return {
          answer: learning.answer,
          source: `🧠 Öğrenilmiş Bilgi (%${Math.round(similarity * 100)} benzerlik)`,
          confidence: similarity
        };
      }
    }

    // Sonra datasetlerde ara
    let bestMatch = { answer: '', source: '', confidence: 0 };
    
    for (const dataset of this.datasets.filter(d => d.active)) {
      for (const item of dataset.data) {
        const similarity = this.calculateSimilarity(processedQuestion, item.question);
        
        if (similarity > bestMatch.confidence) {
          bestMatch = {
            answer: item.answer,
            source: `📚 ${dataset.name} (%${Math.round(similarity * 100)} benzerlik)`,
            confidence: similarity
          };
        }
      }
    }

    // Yeterli benzerlik bulunamazsa
    if (bestMatch.confidence < 0.3) {
      return {
        answer: `🤔 "${question}" sorusunun cevabını henüz bilmiyorum. Bu konuyu bana öğretmek ister misiniz?`,
        source: '❌ Bilinmeyen Soru',
        confidence: 0
      };
    }

    return bestMatch;
  }

  // Yeni bilgi öğren
  learn(question: string, answer: string): void {
    this.learnings.push({
      question: this.preprocessText(question),
      answer,
      learnedAt: new Date().toISOString()
    });
  }

  // Dataset ekle
  addDataset(name: string, data: any[]): void {
    this.datasets.push({
      id: Date.now().toString(),
      name,
      data,
      active: true,
      addedAt: new Date().toISOString()
    });
  }
}

// Global AI instance
const ai = new TurkishHistoryAI();

export async function POST(request: NextRequest) {
  try {
    const { action, question, answer, dataset } = await request.json();

    switch (action) {
      case 'chat':
        const response = await ai.generateResponse(question);
        return NextResponse.json(response);
      
      case 'learn':
        ai.learn(question, answer);
        return NextResponse.json({ success: true, message: 'Başarıyla öğrenildi' });
      
      case 'add-dataset':
        ai.addDataset(dataset.name, dataset.data);
        return NextResponse.json({ success: true, message: 'Dataset eklendi' });
      
      default:
        return NextResponse.json({ error: 'Geçersiz aksiyon' }, { status: 400 });
    }
  } catch (error) {
    return NextResponse.json({ error: 'İşlem başarısız' }, { status: 500 });
  }
}
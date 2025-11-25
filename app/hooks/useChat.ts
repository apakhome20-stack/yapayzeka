// app/hooks/useChat.ts
import { useState, useCallback } from 'react';

interface Message {
  text: string;
  sender: 'user' | 'ai';
  timestamp: Date;
  quality?: {
    confidence: number;
    unknownWords: string[];
    quality: string;
  };
}

interface TextAnalysis {
  confidence: number;
  unknownWords: string[];
  suggestions: Array<{
    original: string;
    suggestions: string[];
  }>;
  totalWords: number;
  knownWords: number;
  quality: string;
}

export function useChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Metin analizi yap
  const analyzeText = useCallback(async (text: string): Promise<TextAnalysis> => {
    try {
      const response = await fetch('/api/check-text', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text }),
      });

      if (!response.ok) {
        throw new Error('Analiz başarısız');
      }

      return await response.json();
    } catch (error) {
      console.error('Metin analiz hatası:', error);
      return {
        confidence: 1,
        unknownWords: [],
        suggestions: [],
        totalWords: 0,
        knownWords: 0,
        quality: 'bilinmiyor'
      };
    }
  }, []);

  // Mesaj gönder
  const sendMessage = useCallback(async (text: string, sender: 'user' | 'ai' = 'user') => {
    if (!text.trim()) return;

    const message: Message = {
      text: text.trim(),
      sender,
      timestamp: new Date()
    };

    // Kullanıcı mesajı ise analiz et
    if (sender === 'user') {
      setIsAnalyzing(true);
      try {
        const analysis = await analyzeText(text);
        message.quality = {
          confidence: analysis.confidence,
          unknownWords: analysis.unknownWords,
          quality: analysis.quality
        };
      } catch (error) {
        console.error('Mesaj analiz hatası:', error);
      }
      setIsAnalyzing(false);
    }

    setMessages(prev => [...prev, message]);
    return message;
  }, [analyzeText]);

  // AI yanıtı simüle et (gerçek AI entegrasyonu için hazır)
  const simulateAIResponse = useCallback(async (userMessage: string) => {
    // Basit yanıtlar - gerçek AI entegrasyonu buraya gelecek
    const responses = [
      "Bu konu hakkında daha fazla bilgi verebilirim!",
      "Türk tarihinde bu önemli bir dönüm noktasıdır.",
      "Bu sorunuz için detaylı bir açıklama yapabilirim.",
      "Tarihimizde bu olayın önemi büyüktür."
    ];
    
    const randomResponse = responses[Math.floor(Math.random() * responses.length)];
    await sendMessage(randomResponse, 'ai');
  }, [sendMessage]);

  return {
    messages,
    sendMessage,
    simulateAIResponse,
    isAnalyzing
  };
}
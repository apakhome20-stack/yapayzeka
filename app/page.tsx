// app/page.tsx
'use client';

import React, { useState, useEffect, useRef } from 'react';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  timestamp: Date;
  type?: 'question' | 'learning';
  confidence?: number;
}

interface Dataset {
  id: string;
  name: string;
  data: any[];
  active: boolean;
  addedAt: string;
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'datasets'>('chat');
  const [isLoading, setIsLoading] = useState(false);
  
  // Admin state'leri
  const [newDataset, setNewDataset] = useState({ 
    name: '', 
    data: '',
    url: '' 
  });
  const [pendingQuestion, setPendingQuestion] = useState<{question: string} | null>(null);
  const [answerInput, setAnswerInput] = useState('');
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // API ile konuşma
  const sendToAI = async (action: string, data: any) => {
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action, ...data }),
      });

      if (!response.ok) throw new Error('API hatası');
      return await response.json();
    } catch (error) {
      console.error('API hatası:', error);
      return null;
    }
  };

  // Mesaj gönderme
  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: input,
      sender: 'user',
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, userMessage]);
    const currentInput = input;
    setInput('');
    setIsLoading(true);

    const response = await sendToAI('chat', { question: currentInput });
    
    if (response) {
      const aiMessage: Message = {
        id: Date.now().toString(),
        text: response.answer,
        sender: 'ai',
        timestamp: new Date(),
        confidence: response.confidence
      };
      
      // Eğer bilinmeyen bir soruysa, öğrenme moduna geç
      if (response.confidence === 0) {
        aiMessage.type = 'question';
        setPendingQuestion({ question: currentInput });
      }
      
      setMessages(prev => [...prev, aiMessage]);
    } else {
      const errorMessage: Message = {
        id: Date.now().toString(),
        text: '❌ Üzgünüm, bir hata oluştu. Lütfen tekrar deneyin.',
        sender: 'ai',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    }
    
    setIsLoading(false);
  };

  // Öğrenme cevabını gönder
  const sendLearningAnswer = async () => {
    if (!pendingQuestion || !answerInput.trim()) return;

    const success = await sendToAI('learn', {
      question: pendingQuestion.question,
      answer: answerInput
    });

    if (success) {
      const learningMessage: Message = {
        id: Date.now().toString(),
        text: `✅ Teşekkürler! "${pendingQuestion.question}" sorusunun cevabını öğrendim. Artık bu soruya cevap verebilirim.`,
        sender: 'ai',
        timestamp: new Date(),
        type: 'learning'
      };
      
      setMessages(prev => [...prev, learningMessage]);
      setPendingQuestion(null);
      setAnswerInput('');
    }
  };

  // Dataset ekle
  const addDataset = async () => {
    if (!newDataset.name) {
      alert('Lütfen dataset adı girin!');
      return;
    }

    try {
      let datasetData = [];

      if (newDataset.url) {
        // API'den veri çek
        datasetData = await fetchDatasetFromAPI(newDataset.url);
      } else if (newDataset.data) {
        // Manuel JSON
        datasetData = JSON.parse(newDataset.data);
      } else {
        alert('Lütfen veri girin!');
        return;
      }

      const success = await sendToAI('add-dataset', {
        dataset: {
          name: newDataset.name,
          data: datasetData
        }
      });

      if (success) {
        alert('Dataset başarıyla eklendi!');
        setNewDataset({ name: '', data: '', url: '' });
      }
    } catch (error) {
      alert('Dataset eklenirken hata oluştu: ' + error);
    }
  };

  // API'den dataset çek
  const fetchDatasetFromAPI = async (url: string): Promise<any[]> => {
    const response = await fetch(url);
    if (!response.ok) throw new Error('API yanıt vermedi');
    
    const data = await response.json();
    
    // Hugging Face formatını işle
    if (data.rows && Array.isArray(data.rows)) {
      return data.rows.map((row: any) => {
        if (row.row?.instruction && row.row?.response) {
          return {
            question: row.row.instruction,
            answer: row.row.response
          };
        } else if (row.row?.text) {
          return {
            question: row.row.text.substring(0, 100) + '...',
            answer: row.row.text
          };
        }
        return row.row || row;
      }).filter((item: any) => item?.question && item?.answer);
    }
    
    return data;
  };

  // Admin girişi
  const handleAdminLogin = () => {
    if (adminPassword === 'efeapak') {
      setIsAdmin(true);
      setShowAdminLogin(false);
      setAdminPassword('');
    } else {
      alert('Şifre yanlış!');
    }
  };

  // Klavye kısayolları
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (pendingQuestion) {
        sendLearningAnswer();
      } else {
        sendMessage();
      }
    }
  };

  // Örnek API URL'leri
  const exampleAPIs = [
    {
      name: "Türkçe Talimatlar",
      url: "https://datasets-server.huggingface.co/rows?dataset=merve%2Fturkish_instructions&config=default&split=train&offset=0&length=100"
    },
    {
      name: "Türk Ceza Kanunu", 
      url: "https://datasets-server.huggingface.co/rows?dataset=muhammetakkurt%2Fmevzuat-gov-dataset&config=default&split=train&offset=0&length=100"
    }
  ];

  return (
    <div className="app">
      {/* Header */}
      <header className="app-header">
        <div className="header-content">
          <h1>🇹🇷 Türk Tarihi AI Asistanı</h1>
          <div className="header-info">
            <span className="stats">
              🤖 Profesyonel AI • 📚 Türk Tarihi
            </span>
            <button 
              className="admin-btn"
              onClick={() => setShowAdminLogin(!showAdminLogin)}
            >
              {isAdmin ? '🔓 Admin' : '🔐 Admin'}
            </button>
          </div>
        </div>
      </header>

      {/* Admin Giriş Modal */}
      {showAdminLogin && !isAdmin && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Admin Girişi</h3>
            <input
              type="password"
              placeholder="Admin şifresi"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleAdminLogin()}
            />
            <div className="modal-actions">
              <button onClick={handleAdminLogin}>Giriş Yap</button>
              <button onClick={() => setShowAdminLogin(false)}>İptal</button>
            </div>
          </div>
        </div>
      )}

      <div className="main-content">
        {/* Admin Panel */}
        {isAdmin && (
          <div className="admin-panel">
            <div className="admin-tabs">
              <button 
                className={activeTab === 'chat' ? 'tab-active' : ''}
                onClick={() => setActiveTab('chat')}
              >
                💬 Sohbet
              </button>
              <button 
                className={activeTab === 'datasets' ? 'tab-active' : ''}
                onClick={() => setActiveTab('datasets')}
              >
                📁 Dataset Ekle
              </button>
            </div>

            {activeTab === 'datasets' && (
              <div className="dataset-section">
                <h3>Yeni Dataset Ekle</h3>
                
                <div className="dataset-form">
                  <input
                    type="text"
                    placeholder="Dataset adı"
                    value={newDataset.name}
                    onChange={(e) => setNewDataset({...newDataset, name: e.target.value})}
                  />
                  
                  <div className="input-group">
                    <label>API URL (İsteğe bağlı):</label>
                    <input
                      type="text"
                      placeholder="https://..."
                      value={newDataset.url}
                      onChange={(e) => setNewDataset({...newDataset, url: e.target.value})}
                    />
                  </div>

                  <div className="api-examples">
                    <p>Örnek API'ler:</p>
                    {exampleAPIs.map((api, index) => (
                      <button
                        key={index}
                        type="button"
                        className="api-example-btn"
                        onClick={() => setNewDataset({
                          ...newDataset,
                          name: api.name,
                          url: api.url
                        })}
                      >
                        {api.name}
                      </button>
                    ))}
                  </div>

                  <div className="input-group">
                    <label>Veya JSON verisi:</label>
                    <textarea
                      placeholder={`Örnek format:\n[\n  {\n    "question": "soru",\n    "answer": "cevap"\n  }\n]`}
                      value={newDataset.data}
                      onChange={(e) => setNewDataset({...newDataset, data: e.target.value})}
                      rows={6}
                    />
                  </div>
                  
                  <button onClick={addDataset} className="primary-btn">
                    Dataset Ekle
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Chat Area */}
        <div className="chat-area">
          <div className="messages-container">
            {messages.length === 0 ? (
              <div className="welcome-message">
                <h3>🤖 Türk Tarihi AI Asistanına Hoş Geldiniz!</h3>
                <p>Profesyonel yapay zeka ile Türk tarihi hakkında sorular sorabilirsiniz.</p>
                <div className="features">
                  <div className="feature">
                    <span>🎯</span> Akıllı Türkçe Anlama
                  </div>
                  <div className="feature">
                    <span>📚</span> Zengin Tarih Bilgisi
                  </div>
                  <div className="feature">
                    <span>🧠</span> Sürekli Öğrenme
                  </div>
                </div>
              </div>
            ) : (
              messages.map((message) => (
                <div key={message.id} className={`message ${message.sender}`}>
                  <div className="message-bubble">
                    <div className="message-text">
                      {message.text.split('\n').map((line, i) => (
                        <p key={i}>{line}</p>
                      ))}
                    </div>
                    <div className="message-meta">
                      <span className="time">
                        {message.timestamp.toLocaleTimeString('tr-TR', { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </span>
                      {message.confidence !== undefined && message.confidence > 0 && (
                        <span className="confidence">
                          %{Math.round(message.confidence * 100)} güven
                        </span>
                      )}
                      {message.type === 'learning' && (
                        <span className="learning-badge">🧠 Yeni Öğrenme</span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Öğrenme Modu */}
          {pendingQuestion && (
            <div className="learning-mode">
              <div className="learning-header">
                <h4>💡 Öğretme Modu</h4>
                <p>"{pendingQuestion.question}"</p>
              </div>
              <div className="input-group">
                <textarea
                  value={answerInput}
                  onChange={(e) => setAnswerInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Bu sorunun cevabını yazın..."
                  rows={3}
                />
                <div className="action-buttons">
                  <button onClick={sendLearningAnswer} className="primary-btn">
                    ✅ Öğret
                  </button>
                  <button 
                    onClick={() => setPendingQuestion(null)} 
                    className="secondary-btn"
                  >
                    ❌ İptal
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Normal Giriş */}
          {!pendingQuestion && (
            <div className="input-area">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Türk tarihi hakkında soru sorun..."
                rows={2}
                disabled={isLoading}
              />
              <button 
                onClick={sendMessage} 
                disabled={!input.trim() || isLoading}
                className="send-btn"
              >
                {isLoading ? '⏳' : '📤 Gönder'}
              </button>
            </div>
          )}

          {/* Hızlı Erişim */}
          <div className="quick-actions">
            <button onClick={() => setInput('Osmanlı İmparatorluğu ne zaman kuruldu?')}>
              🏛️ Osmanlı
            </button>
            <button onClick={() => setInput('Malazgirt Savaşı ne zaman oldu?')}>
              ⚔️ Malazgirt  
            </button>
            <button onClick={() => setInput('İstanbul ne zaman fethedildi?')}>
              🏰 İstanbul
            </button>
            <button onClick={() => setInput('Atatürk kimdir?')}>
              👤 Atatürk
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
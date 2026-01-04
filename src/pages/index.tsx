"use client";
import { useState, useEffect, useRef } from "react";

export default function AIDashboard() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<{ role: string; text: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto scroll ke bawah setiap ada pesan baru
  useEffect(() => {
    scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight);
  }, [messages]);

  // --- 1. STOP VOICE (Fungsi Berhenti) ---
  const stopSpeaking = () => {
    if (typeof window !== "undefined") {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  // --- 2. TEXT TO SPEECH (AI Bicara) ---
  const speak = (text: string) => {
    stopSpeaking(); // Matikan suara sebelumnya jika ada
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "id-ID";
    utterance.rate = 1.1;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    
    window.speechSynthesis.speak(utterance);
  };

  // --- 3. SPEECH TO TEXT (User Bicara) ---
  const startVoiceInput = () => {
    stopSpeaking(); // Matikan suara AI saat user mulai bicara
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      alert("Browser Anda tidak mendukung Voice Recognition.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "id-ID";
    
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInput(transcript);
      handleSendMessage(transcript);
    };

    recognition.start();
  };

  // --- 4. KIRIM PESAN KE GEMINI ---
  const handleSendMessage = async (textToSend?: string) => {
    const messageText = textToSend || input;
    if (!messageText.trim()) return;

    setLoading(true);
    setMessages((prev) => [...prev, { role: "user", text: messageText }]);
    setInput("");

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: messageText }),
      });
      const data = await res.json();

      if (data.text) {
        setMessages((prev) => [...prev, { role: "ai", text: data.text }]);
        speak(data.text); // AI langsung ngomong
      }
    } catch (err) {
      console.error("Chat Error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50 font-sans">
      {/* Header */}
      <header className="p-4 bg-white border-b shadow-sm flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold text-blue-600">Bale Assistant</h1>
          <p className="text-[10px] text-gray-400">With Gemini 2.5 Flash Stable</p>
        </div>
        {isSpeaking && (
          <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 rounded-full">
            <span className="w-2 h-2 bg-blue-500 rounded-full animate-ping"></span>
            <span className="text-xs text-blue-600 font-medium">AI sedang bicara...</span>
          </div>
        )}
      </header>

      {/* Chat Area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] px-5 py-3 rounded-2xl shadow-sm ${
              msg.role === "user" 
                ? "bg-blue-600 text-white rounded-tr-none" 
                : "bg-white text-gray-800 border rounded-tl-none"
            }`}>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex gap-1 items-center text-blue-500 text-xs">
            <span className="animate-bounce">●</span>
            <span className="animate-bounce [animation-delay:0.2s]">●</span>
            <span className="animate-bounce [animation-delay:0.4s]">●</span>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white border-t">
        <div className="max-w-4xl mx-auto flex items-center gap-3">
          
          {/* Tombol Mikrofon */}
          <button
            onClick={startVoiceInput}
            className={`p-4 rounded-full transition-all ${
              isListening ? "bg-red-500 scale-110 text-white animate-pulse" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>
          </button>

          {/* Input Text */}
          <input
            type="text"
            className="flex-1 bg-gray-100 border-none rounded-full px-6 py-3 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
            placeholder={isListening ? "Mendengarkan..." : "Tulis pesan..."}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
          />

          {/* Tombol Stop Suara (Hanya muncul jika AI sedang bicara) */}
          {isSpeaking && (
            <button
              onClick={stopSpeaking}
              className="bg-red-100 text-red-600 p-4 rounded-full hover:bg-red-200 transition-all"
              title="Berhenti bicara"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="6" y="6" width="12" height="12"></rect></svg>
            </button>
          )}

          {/* Tombol Kirim */}
          <button
            onClick={() => handleSendMessage()}
            disabled={loading || !input.trim()}
            className="bg-blue-600 text-white p-4 rounded-full hover:bg-blue-700 disabled:bg-gray-300 transition-all shadow-lg shadow-blue-200"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
          </button>
        </div>
      </div>
    </div>
  );
}
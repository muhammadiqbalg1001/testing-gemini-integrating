// src/pages/api/chat.ts
import type { NextApiRequest, NextApiResponse } from 'next';
import { GoogleGenerativeAI } from "@google/generative-ai";

// Inisialisasi Gemini (Bisa ditaruh di sini untuk testing cepat)
const genAI = new GoogleGenerativeAI(process.env.NEXT_PUBLIC_GEMINI_API_KEY || "");
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');
  
    const { message } = req.body;
    // Pastikan nama variabel ini SAMA PERSIS dengan di .env.local
    const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
  
    if (!apiKey) {
      return res.status(500).json({ error: "API Key tidak ditemukan di environment variable" });
    }
  
    try {
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{ parts: [{ text: message }] }]
              })
            }
        );
  
      const data = await response.json();
  
      // Jika Google memberikan error (bukan 200 OK)
      if (!response.ok) {
        console.error("Error dari Google API:", data);
        return res.status(response.status).json({ 
          error: "Google API Error", 
          details: data.error?.message || "Unknown error" 
        });
      }
  
      // Ambil teks dari respon sukses
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (!text) {
        return res.status(500).json({ error: "Format respon Google tidak sesuai", raw: data });
      }
  
      return res.status(200).json({ text });
    } catch (error: any) {
      console.error("Fetch Catch Error:", error);
      return res.status(500).json({ error: "Koneksi ke Google gagal", details: error.message });
    }
}
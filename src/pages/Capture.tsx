import React, { useState, useRef, useCallback } from "react";
import Webcam from "react-webcam";
import { Camera, Image as ImageIcon, Loader2, Save } from "lucide-react";
import { Button } from "../components/ui/Button";
import { db } from "../lib/db";
import { Card, CardContent } from "../components/ui/Card";

interface ExtractedWord {
  english: string;
  arabic: string;
  example: string;
}

export default function CaptureScreen() {
  const webcamRef = useRef<Webcam>(null);
  const [image, setImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState<ExtractedWord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const capture = useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc) {
      setImage(imageSrc);
    }
  }, [webcamRef]);
  
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const processImage = async () => {
    if (!image) return;
    setIsProcessing(true);
    setError(null);
    setResults(null);
    
    try {
      const res = await fetch("/api/extract-vocabulary", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ imageBase64: image }),
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to process image");
      
      if (Array.isArray(data)) {
        setResults(data);
      } else {
        throw new Error("Invalid response format");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setIsProcessing(false);
    }
  };

  const saveWord = async (word: ExtractedWord) => {
    try {
      await db.flashcards.add({
        english: word.english,
        arabic: word.arabic,
        example: word.example,
        status: "new",
        repetition: 0,
        interval: 0,
        easeFactor: 2.5,
        nextReviewDate: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      });
      // Remove it from the list after saving
      setResults(prev => prev ? prev.filter(w => w.english !== word.english) : null);
    } catch (err) {
      console.error("Failed to save word:", err);
    }
  };
  
  const saveAll = async () => {
    if (!results) return;
    for (const word of results) {
      await saveWord(word);
    }
  };

  return (
    <div className="space-y-4 pb-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Extract Words</h1>
        <p className="text-slate-500 text-sm">Take a photo of English text</p>
      </div>
      
      {!image ? (
        <div className="space-y-4">
          <div className="relative rounded-2xl overflow-hidden bg-slate-900 aspect-[3/4] flex items-center justify-center border border-slate-200 shadow-sm">
            {/* @ts-ignore - React 19 type mismatch for Webcam */}
            <Webcam
              audio={false}
              ref={webcamRef}
              screenshotFormat="image/jpeg"
              videoConstraints={{ facingMode: "environment" }}
              className="absolute inset-0 w-full h-full object-cover"
            />
          </div>
          <div className="flex gap-4">
            <Button size="lg" className="flex-1 rounded-full h-14 bg-slate-900 text-white hover:bg-slate-800" onClick={capture}>
              <Camera className="mr-2 w-5 h-5" />
              Capture
            </Button>
            <label className="flex-1 cursor-pointer">
              <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
              <div className="flex items-center justify-center h-14 rounded-full border-2 border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium transition-colors">
                <ImageIcon className="mr-2 w-5 h-5 text-slate-500" />
                Upload
              </div>
            </label>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative rounded-2xl overflow-hidden bg-slate-100 aspect-[3/4] border border-slate-200">
            <img src={image} alt="Captured" className="absolute inset-0 w-full h-full object-contain" />
          </div>
          
          <div className="flex gap-4 pt-2">
            <Button variant="outline" className="flex-1 rounded-full border-slate-200" onClick={() => {setImage(null); setResults(null);}}>
              Retake
            </Button>
            <Button className="flex-1 rounded-full bg-slate-900 text-white shadow-sm" onClick={processImage} disabled={isProcessing}>
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Extracting...
                </>
              ) : (
                "Extract Words"
              )}
            </Button>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 text-red-600 rounded-lg text-sm">{error}</div>
      )}

      {results && (
        <div className="space-y-4 pt-6 border-t border-slate-200">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">Found {results.length} words</h3>
            {results.length > 0 && (
              <Button size="sm" variant="outline" onClick={saveAll} className="h-8 rounded-full border-slate-200 text-xs">
                Save All
              </Button>
            )}
          </div>
          
          <div className="space-y-3">
            {results.map((word, idx) => (
              <Card key={idx} className="overflow-hidden shadow-sm border-slate-200">
                <CardContent className="p-4">
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <div className="text-xl font-bold">{word.english}</div>
                      <div className="text-emerald-700 font-medium">{word.arabic}</div>
                    </div>
                    <Button size="icon" variant="secondary" className="h-8 w-8 rounded-full shrink-0 bg-blue-50 text-blue-600 hover:bg-blue-100" onClick={() => saveWord(word)}>
                      <Save className="w-4 h-4" />
                    </Button>
                  </div>
                  {word.example && (
                    <div className="mt-3 pt-3 border-t border-slate-100 text-sm text-slate-500 italic">
                      "{word.example}"
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
            {results.length === 0 && (
              <div className="text-center py-8 text-slate-500">
                No English words found in this image.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

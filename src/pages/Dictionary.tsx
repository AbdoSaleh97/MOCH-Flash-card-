import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../lib/db";
import { Input } from "../components/ui/Input";
import { Card, CardContent } from "../components/ui/Card";
import { Search, Volume2, Calendar } from "lucide-react";
import { format } from "date-fns";

export default function DictionaryScreen() {
  const [search, setSearch] = useState("");
  
  const flashcards = useLiveQuery(() => 
    db.flashcards
      .filter(card => card.english.toLowerCase().includes(search.toLowerCase()) || card.arabic.includes(search))
      .reverse()
      .sortBy("createdAt")
  , [search]);

  const playAudio = (text: string) => {
    if ("speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <div className="space-y-6 pb-6">
      <div className="sticky top-0 z-10 bg-slate-50 pt-2 pb-4">
        <h1 className="text-2xl font-bold tracking-tight mb-4">Vocabulary</h1>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <Input 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 h-12 rounded-full border-slate-200 bg-white shadow-sm"
            placeholder="Search in English or Arabic..."
          />
        </div>
      </div>

      <div className="space-y-3">
        {flashcards?.map(card => (
          <Card key={card.id} className="overflow-hidden border-slate-200 shadow-sm">
            <CardContent className="p-4">
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-slate-900">{card.english}</h3>
                    <button 
                      onClick={() => playAudio(card.english)}
                      className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-colors"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-emerald-600 font-medium" dir="rtl">{card.arabic}</p>
                </div>
                <div className="flex flex-col items-end text-xs text-slate-400 gap-1">
                  <span className={`px-2 py-0.5 rounded-full font-medium ${
                    card.status === 'new' ? 'bg-blue-50 text-blue-700' :
                    card.status === 'learning' ? 'bg-amber-50 text-amber-700' :
                    'bg-emerald-50 text-emerald-700'
                  }`}>
                    {card.status}
                  </span>
                  <div className="flex items-center gap-1 mt-1 text-[10px]">
                    <Calendar className="w-3 h-3" />
                    {format(new Date(card.nextReviewDate), 'MMM d, yyyy')}
                  </div>
                </div>
              </div>
              {card.example && (
                <div className="mt-3 pt-3 border-t border-slate-100 text-sm text-slate-500 italic">
                  "{card.example}"
                </div>
              )}
            </CardContent>
          </Card>
        ))}
        {flashcards?.length === 0 && (
          <div className="text-center py-10 text-slate-500">
            {search ? "No words found matching your search." : "Your dictionary is empty. Go extract some words!"}
          </div>
        )}
      </div>
    </div>
  );
}

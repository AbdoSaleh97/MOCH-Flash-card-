import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { db, type Flashcard } from "../lib/db";
import { updateFlashcardSRS, type Grade } from "../lib/srs";
import { Button } from "../components/ui/Button";
import { Card, CardContent } from "../components/ui/Card";
import { Volume2 } from "lucide-react";
import { isBefore, startOfDay, addDays } from "date-fns";

export default function ReviewScreen() {
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadDueCards();
  }, []);

  const loadDueCards = async () => {
    setIsLoading(true);
    const today = startOfDay(new Date()).toISOString();
    const allCards = await db.flashcards.toArray();
    
    // Sort and filter: new ones first, then due ones
    const dueCards = allCards.filter(
      (c) => c.status === "new" || isBefore(new Date(c.nextReviewDate), addDays(new Date(today), 1))
    ).sort((a, b) => new Date(a.nextReviewDate).getTime() - new Date(b.nextReviewDate).getTime());

    setCards(dueCards);
    setCurrentIndex(0);
    setIsFlipped(false);
    setIsLoading(false);
  };

  const playAudio = (text: string) => {
    if ("speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      
      // Try to find a good voice
      const voices = window.speechSynthesis.getVoices();
      const enVoice = voices.find(v => v.lang.startsWith("en-") && v.name.includes("Google")) || voices.find(v => v.lang.startsWith("en-"));
      if (enVoice) utterance.voice = enVoice;
      
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleGrade = async (grade: Grade) => {
    const currentCard = cards[currentIndex];
    const updatedCard = updateFlashcardSRS(currentCard, grade);
    
    // Update in DB
    await db.flashcards.put(updatedCard);
    
    // Move to next card
    if (currentIndex < cards.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setIsFlipped(false);
    } else {
      // Done for the day
      setCards([]);
    }
  };

  if (isLoading) {
    return <div className="text-center py-20 text-slate-500">Loading your cards...</div>;
  }

  if (cards.length === 0) {
    return (
      <div className="text-center py-20 space-y-4">
        <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto">
          <span className="text-3xl text-emerald-600">🎉</span>
        </div>
        <h2 className="text-2xl font-bold">You're all caught up!</h2>
        <p className="text-slate-500 max-w-[250px] mx-auto">You've reviewed all your pending cards for today.</p>
        <div className="pt-4">
          <Link to="/capture">
            <Button className="rounded-full bg-slate-900 shadow-sm px-6">Extract More Words</Button>
          </Link>
        </div>
      </div>
    );
  }

  const currentCard = cards[currentIndex];

  return (
    <div className="space-y-4 h-[calc(100vh-140px)] flex flex-col pt-4">
      <div className="flex justify-between items-center px-2">
        <span className="text-sm font-medium text-slate-400">Card {currentIndex + 1} of {cards.length}</span>
        {currentCard.status === "new" && (
          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-semibold uppercase tracking-wider">New</span>
        )}
      </div>

      <div className="flex-1 relative perspective-1000 w-full max-w-sm mx-auto">
        <div 
          className={`relative w-full h-full transition-transform duration-500 transform-style-3d cursor-pointer ${isFlipped ? "rotate-y-180" : ""}`}
          onClick={() => !isFlipped && setIsFlipped(true)}
        >
          {/* Front (English) */}
          <Card className="absolute inset-0 backface-hidden bg-white shadow-md border-slate-200 rounded-3xl flex flex-col">
            <CardContent className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <h2 className="text-4xl font-bold text-slate-900 tracking-tight">{currentCard.english}</h2>
              <p className="mt-8 text-sm text-slate-400 font-medium tracking-wide uppercase">Tap to reveal translation</p>
            </CardContent>
          </Card>

          {/* Back (Arabic + Details) */}
          <Card className="absolute inset-0 backface-hidden rotate-y-180 bg-white shadow-md border-slate-200 rounded-3xl flex flex-col">
            <CardContent className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-6">
              <div className="space-y-2">
                <Button size="icon" variant="ghost" className="rounded-full text-blue-500 hover:text-blue-600 hover:bg-blue-50 absolute top-4 right-4" onClick={(e) => { e.stopPropagation(); playAudio(currentCard.english); }}>
                  <Volume2 className="w-5 h-5" />
                </Button>
                <h2 className="text-4xl font-bold text-slate-900 tracking-tight">{currentCard.english}</h2>
                <h3 className="text-3xl text-emerald-600 font-medium py-2" dir="rtl">{currentCard.arabic}</h3>
              </div>
              
              {currentCard.example && (
                <div className="w-full pt-6 border-t border-slate-100 mt-2">
                  <p className="text-sm text-slate-500 italic max-w-[250px] mx-auto text-balance leading-relaxed">
                    "{currentCard.example}"
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Controls */}
      <div className="pt-6 pb-2 h-24">
        {isFlipped ? (
          <div className="grid grid-cols-4 gap-2">
            <Button variant="outline" className="flex-col h-16 rounded-2xl border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700" onClick={() => handleGrade(1)}>
              <span className="font-bold">Again</span>
              <span className="text-[10px] font-normal opacity-80">&lt; 1m</span>
            </Button>
            <Button variant="outline" className="flex-col h-16 rounded-2xl border-orange-200 bg-orange-50 hover:bg-orange-100 text-orange-700" onClick={() => handleGrade(3)}>
              <span className="font-bold">Hard</span>
              <span className="text-[10px] font-normal opacity-80">1d</span>
            </Button>
            <Button variant="outline" className="flex-col h-16 rounded-2xl border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700" onClick={() => handleGrade(4)}>
              <span className="font-bold">Good</span>
              <span className="text-[10px] font-normal opacity-80">3d</span>
            </Button>
            <Button variant="outline" className="flex-col h-16 rounded-2xl border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 hover:text-emerald-800" onClick={() => handleGrade(5)}>
              <span className="font-bold">Easy</span>
              <span className="text-[10px] font-normal opacity-80">4d</span>
            </Button>
          </div>
        ) : (
          <Button className="w-full h-16 rounded-2xl bg-blue-600 shadow-md text-lg font-semibold" onClick={() => setIsFlipped(true)}>
            Show Answer
          </Button>
        )}
      </div>
    </div>
  );
}

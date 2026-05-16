import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { BookOpen, Trophy, Flame } from "lucide-react";
import { isBefore, startOfDay, addDays } from "date-fns";

export default function DashboardScreen() {
  const stats = useLiveQuery(async () => {
    const today = startOfDay(new Date()).toISOString();
    const flashcards = await db.flashcards.toArray();
    const settings = await db.settings.get("global");

    const total = flashcards.length;
    let dueCount = 0;
    
    for (const card of flashcards) {
      if (card.status === "new" || isBefore(new Date(card.nextReviewDate), addDays(new Date(today), 1))) {
        dueCount++;
      }
    }

    return { total, dueCount, streak: settings?.streak || 0, dailyGoal: settings?.dailyGoal || 20 };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Dashboard</h1>
        <p className="text-slate-500 mt-1">Ready to learn some new words?</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-0 shadow-md">
          <CardHeader className="pb-2">
            <BookOpen className="w-6 h-6 text-blue-100" />
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold tracking-tighter">{stats?.dueCount || 0}</div>
            <p className="text-sm text-blue-100 font-medium">Due for review</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-400 to-orange-500 text-white border-0 shadow-md">
          <CardHeader className="pb-2">
            <Flame className="w-6 h-6 text-orange-100" />
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold tracking-tighter">{stats?.streak || 0}</div>
            <p className="text-sm text-orange-100 font-medium">Day Streak</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <Trophy className="w-5 h-5 text-emerald-500" />
            Learning Progress
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4 pt-2">
            <div className="flex justify-between items-center text-sm">
              <span className="text-slate-500">Total Words Learned</span>
              <span className="font-semibold text-slate-900 text-xl">{stats?.total || 0}</span>
            </div>
            
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-medium text-slate-500">
                <span>Daily Goal</span>
                <span>0 / {stats?.dailyGoal || 20}</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                <div className="bg-blue-500 h-full w-[0%]" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

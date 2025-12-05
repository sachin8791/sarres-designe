'use client';

import { TabManager } from './TabManager';
import { SessionContent } from './SessionContent';
import { Header } from './Header';
import { useSessionStore } from '@/stores/sessionStore';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { Button } from './ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';

export function DashboardLayout() {
  const { sessions, activeSessionId } = useSessionStore();
  const { data: session } = useSession();
  const activeSession = sessions.find(s => s.id === activeSessionId);

  return (
    <div className="h-screen flex flex-col bg-white overflow-hidden">
      <Header />
      <TabManager />

      <div className="flex-1 overflow-hidden bg-white">
        {activeSession ? (
          <SessionContent session={activeSession} />
        ) : (
          <div className="h-full flex items-center justify-center p-4 sm:p-6 lg:p-8 bg-white">
            <Card className="w-full max-w-2xl bg-white border-gray-200 shadow-md">
              <CardHeader className="text-center pb-4 bg-gray-50/50">
                <CardTitle className="text-xl sm:text-2xl lg:text-3xl mb-2 text-gray-900">
                  Welcome to Jhalak AI
                </CardTitle>
                <CardDescription className="text-sm sm:text-base text-gray-600">
                  Create a new session to start trying on sarees virtually for your customers.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 bg-white">
                <Button
                  onClick={() => {
                    const element = document.querySelector('[data-create-tab]')
                    if (element instanceof HTMLElement) {
                      element.click()
                    }
                  }}
                  size="lg"
                  className="w-full sm:w-auto min-w-[200px] bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-md"
                >
                  Create Your First Session
                </Button>
                {session?.user?.role === 'ADMIN' && (
                  <Link href="/admin" className="w-full sm:w-auto">
                    <Button variant="outline" size="lg" className="w-full sm:w-auto min-w-[200px] border-gray-300 text-gray-700 hover:bg-gray-50">
                      Admin Panel
                    </Button>
                  </Link>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}

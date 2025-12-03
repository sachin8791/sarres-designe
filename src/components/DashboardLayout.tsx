'use client';

import { TabManager } from './TabManager';
import { SessionContent } from './SessionContent';
import { Header } from './Header';
import { useSessionStore } from '@/stores/sessionStore';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { Button } from './ui/Button';

export function DashboardLayout() {
  const { sessions, activeSessionId } = useSessionStore();
  const { data: session } = useSession();
  const activeSession = sessions.find(s => s.id === activeSessionId);

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      <Header />
      <TabManager />

      <div className="flex-1 overflow-hidden">
        {activeSession ? (
          <SessionContent session={activeSession} />
        ) : (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                Welcome to Virtual Saree Try-On
              </h2>
              <p className="text-gray-600 mb-6">
                Create a new session to start trying on sarees virtually for your customers.
              </p>
              <div className="flex items-center justify-center space-x-4">
                <button
                  onClick={() => document.querySelector('[data-create-tab]')?.click()}
                  className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Create Your First Session
                </button>
                {session?.user?.role === 'ADMIN' && (
                  <Link href="/admin">
                    <Button variant="outline" className="px-6 py-3">
                      Admin Panel
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

'use client';

import { useState } from 'react';
import { CustomerSession } from '@/types';
import { ImageUploader } from './ImageUploader';
import { ProcessingSection } from './ProcessingSection';
import { ResultsShowcase } from './ResultsShowcase';

interface SessionContentProps {
  session: CustomerSession;
}

export function SessionContent({ session }: SessionContentProps) {
  const [activeTab, setActiveTab] = useState<'upload' | 'process' | 'results'>('upload');

  return (
    <div className="h-full flex flex-col">
      {/* Session Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <h1 className="text-xl font-semibold text-gray-900">{session.name}</h1>
        <p className="text-sm text-gray-600 mt-1">
          Created: {session.createdAt.toLocaleDateString()} at {session.createdAt.toLocaleTimeString()}
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white border-b border-gray-200">
        <nav className="flex space-x-8 px-6">
          {[
            { id: 'upload', label: 'Upload Images', count: (session.modelImages.length + session.sareeImages.length) },
            { id: 'process', label: 'Process', disabled: Math.min(session.modelImages.length, session.sareeImages.length) === 0 },
            { id: 'results', label: 'Results', count: session.results.length },
          ].map((tab) => {
            if (tab.id === 'process') {
              console.log('🔍 Process tab: disabled =', tab.disabled, 'pairs =', Math.min(session.modelImages.length, session.sareeImages.length));
            }
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                disabled={tab.disabled}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : tab.disabled
                    ? 'border-transparent text-gray-400 cursor-not-allowed'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
              {tab.label}
              {'count' in tab && tab.count > 0 && (
                <span className="ml-2 bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-xs">
                  {tab.count}
                </span>
              )}
            </button>
            );
          })}
        </nav>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-auto">
        {activeTab === 'upload' && <ImageUploader session={session} />}
        {activeTab === 'process' && <ProcessingSection session={session} />}
        {activeTab === 'results' && <ResultsShowcase session={session} />}
      </div>
    </div>
  );
}

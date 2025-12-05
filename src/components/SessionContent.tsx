'use client';

import { useState } from 'react';
import { CustomerSession } from '@/types';
import { ImageUploader } from './ImageUploader';
import { ResultsShowcase } from './ResultsShowcase';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface SessionContentProps {
  session: CustomerSession;
}

export function SessionContent({ session }: SessionContentProps) {
  const uploadCount = session.modelImages.length + session.sareeImages.length;
  const resultsCount = session.results.length;
  const [showResultsPopup, setShowResultsPopup] = useState(false);
  const [activeTab, setActiveTab] = useState('upload');

  const handleResultsTabClick = () => {
    if (session.results.length > 0) {
      setShowResultsPopup(true);
    } else {
      setActiveTab('results');
    }
  };

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Session Header */}
      <Card className="rounded-none border-x-0 border-t-0 shadow-none bg-white">
        <CardHeader className="pb-3 sm:pb-4 px-4 sm:px-6 bg-gray-50/50">
          <CardTitle className="text-lg sm:text-xl text-gray-900">{session.name}</CardTitle>
        </CardHeader>
      </Card>

      {/* Tab Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden bg-white">
        <div className="border-b bg-white px-2 sm:px-4 lg:px-6">
          <TabsList className="grid w-full grid-cols-2 max-w-md h-auto bg-transparent p-0">
            <TabsTrigger
              value="upload"
              className="data-[state=active]:bg-white data-[state=active]:shadow-none rounded-none border-b-2 border-transparent data-[state=active]:border-blue-600 data-[state=active]:text-blue-600 text-gray-500 py-3 sm:py-4 text-xs sm:text-sm font-medium"
            >
              Upload Images
              {uploadCount > 0 && (
                <Badge variant="secondary" className="ml-2 text-[10px] sm:text-xs bg-blue-100 text-blue-800 border-blue-200">
                  {uploadCount}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="results"
              onClick={handleResultsTabClick}
              className="data-[state=active]:bg-white data-[state=active]:shadow-none rounded-none border-b-2 border-transparent data-[state=active]:border-blue-600 data-[state=active]:text-blue-600 text-gray-500 py-3 sm:py-4 text-xs sm:text-sm font-medium"
            >
              Results
              {resultsCount > 0 && (
                <Badge variant="secondary" className="ml-2 text-[10px] sm:text-xs bg-blue-100 text-blue-800 border-blue-200">
                  {resultsCount}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-auto">
          <TabsContent value="upload" className="mt-0 h-full data-[state=active]:flex data-[state=active]:flex-col">
            <ImageUploader session={session} />
          </TabsContent>
          <TabsContent value="results" className="mt-0 h-full data-[state=active]:flex data-[state=active]:flex-col">
            <ResultsShowcase session={session} />
          </TabsContent>
        </div>
      </Tabs>

      {/* Full Screen Results Popup */}
      {showResultsPopup && (
        <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center">
          <div className="relative w-full h-full flex flex-col">
            <button
              onClick={() => {
                setShowResultsPopup(false);
                setActiveTab('upload');
              }}
              className="absolute top-4 right-4 z-10 bg-white/90 hover:bg-white text-gray-700 hover:text-gray-900 rounded-full p-2 shadow-lg transition-colors"
              aria-label="Close"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <div className="flex-1 w-full h-full">
              <ResultsShowcase session={session} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

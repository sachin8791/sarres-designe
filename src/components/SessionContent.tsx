'use client';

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

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Session Header */}
      <Card className="rounded-none border-x-0 border-t-0 shadow-none bg-white">
        <CardHeader className="pb-3 sm:pb-4 px-4 sm:px-6 bg-gray-50/50">
          <CardTitle className="text-lg sm:text-xl text-gray-900">{session.name}</CardTitle>
        </CardHeader>
      </Card>

      {/* Tab Navigation */}
      <Tabs defaultValue="upload" className="flex-1 flex flex-col overflow-hidden bg-white">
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
    </div>
  );
}

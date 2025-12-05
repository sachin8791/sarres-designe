'use client';

import React, { useState, useMemo } from 'react';
import { Play, Loader, CheckCircle, AlertCircle } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { CustomerSession } from '@/types';
import { useSessionStore } from '@/stores/sessionStore';
import { Button } from '@/components/ui/Button';
import { generateVirtualTryOn, fileToBase64, OpenRouterAPIError } from '@/lib/openrouter';

interface ProcessingSectionProps {
  session: CustomerSession;
}

interface ProcessingBatch {
  id: string;
  sareeImage: File;
  modelImage: File;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  result?: string; // Single result URL or base64 string
}

export function ProcessingSection({ session }: ProcessingSectionProps) {
  const { addResults } = useSessionStore();
  const { data: authSession } = useSession();
  const [batchStatuses, setBatchStatuses] = useState<Record<string, ProcessingBatch['status']>>({});
  const [batchResults, setBatchResults] = useState<Record<string, string>>({});
  const [isProcessing, setIsProcessing] = useState(false);

  // Derive batches from session data using useMemo instead of effect
  // Create as many 1:1 pairs as possible (up to the minimum count)
  const batches = useMemo(() => {
    const modelCount = session.modelImages.length;
    const sareeCount = session.sareeImages.length;
    const pairCount = Math.min(modelCount, sareeCount);

    console.log('🔍 ProcessingSection: modelCount =', modelCount, 'sareeCount =', sareeCount, 'pairCount =', pairCount);

    // Create batches for available pairs
    if (pairCount > 0) {
      const newBatches: ProcessingBatch[] = Array.from({ length: pairCount }, (_, index) => {
        const batchId = `batch-${index}`;
        return {
          id: batchId,
          modelImage: session.modelImages[index],
          sareeImage: session.sareeImages[index],
          status: batchStatuses[batchId] || ('pending' as const),
          result: batchResults[batchId],
        };
      });
      console.log('✅ Created', pairCount, 'batches for processing');
      return newBatches;
    } else {
      console.log('❌ No pairs available, batches cleared');
      return [];
    }
  }, [session.modelImages, session.sareeImages, batchStatuses, batchResults]);

  const startProcessing = async () => {
    setIsProcessing(true);

    // Process batches sequentially
    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i];

      // Update batch status to processing
      setBatchStatuses(prev => ({ ...prev, [batch.id]: 'processing' }));

      try {
        // Generate virtual try-on for this model-saree pair
        const result = await processVirtualTryOn(batch.modelImage, batch.sareeImage);

        // Update batch with result
        setBatchStatuses(prev => ({ ...prev, [batch.id]: 'completed' }));
        setBatchResults(prev => ({ ...prev, [batch.id]: result }));

        // Add result to session store
        const virtualResult = {
          id: `${batch.id}-result`,
          modelImage: batch.modelImage,
          sareeImage: batch.sareeImage,
          resultImage: result,
          createdAt: new Date(),
        };

        addResults(session.id, [virtualResult]);

        // Track usage
        if (authSession?.user?.id) {
          // Each processed batch counts as a single request.
          // Call server API route so Prisma runs on the server, not in the browser.
          try {
            await fetch('/api/usage/track', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                userId: authSession.user.id,
                requestsCount: 1,
              }),
            });
          } catch (usageError) {
            console.error('Failed to track usage from client:', usageError);
          }
        }

      } catch (error) {
        console.error(`Failed to process batch ${batch.id}:`, error);
        setBatchStatuses(prev => ({ ...prev, [batch.id]: 'failed' }));
      }

      // Add delay between batches to avoid overwhelming the API
      if (i < batches.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    setIsProcessing(false);
  };

  // Process virtual try-on using OpenRouter Gemini API
  // Make sure to set OPENROUTER_API_KEY in .env.local
  // Test the integration with: npm run test:openrouter
  const processVirtualTryOn = async (modelImage: File, sareeImage: File): Promise<string> => {
    try {
      // Convert images to base64
      const [modelBase64, sareeBase64] = await Promise.all([
        fileToBase64(modelImage),
        fileToBase64(sareeImage)
      ]);

      // Generate virtual try-on analysis
      const result = await generateVirtualTryOn(modelBase64, sareeBase64);

      return result;
    } catch (error) {
      console.error('Virtual try-on processing failed:', error);

      if (error instanceof OpenRouterAPIError) {
        throw new Error(`Virtual try-on analysis failed: ${error.message}`);
      }

      throw new Error('Virtual try-on analysis failed. Please try again.');
    }
  };

  const getStatusIcon = (status: ProcessingBatch['status']) => {
    switch (status) {
      case 'pending':
        return <div className="w-4 h-4 rounded-full bg-gray-300" />;
      case 'processing':
        return <Loader className="w-4 h-4 text-blue-500 animate-spin" />;
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'failed':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
    }
  };

  const completedBatches = batches.filter(b => b.status === 'completed').length;
  const totalBatches = batches.length;

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Process Virtual Try-On</h2>
        <p className="text-gray-600">
          Ready to generate {Math.min(session.modelImages.length, session.sareeImages.length)} virtual try-on result{Math.min(session.modelImages.length, session.sareeImages.length) > 1 ? 's' : ''} using available image pairs.
        </p>
      </div>

      {batches.length > 0 && (
        <>
          {/* Progress Summary */}
          <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">Processing Progress</span>
              <span className="text-sm text-gray-500">{completedBatches}/{totalBatches} completed</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${(completedBatches / totalBatches) * 100}%` }}
              />
            </div>
          </div>

          {/* Batch List */}
          <div className="space-y-3 mb-6">
            {batches.map((batch, index) => (
              <div key={batch.id} className="bg-white rounded-lg border border-gray-200 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    {getStatusIcon(batch.status)}
                    <div>
                      <p className="font-medium text-gray-900">
                        Try-On {index + 1}: {batch.modelImage.name.split('.')[0]} + {batch.sareeImage.name.split('.')[0]}
                      </p>
                      <p className="text-sm text-gray-600">
                        Model + Saree pair analysis
                      </p>
                    </div>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    batch.status === 'completed' ? 'bg-green-100 text-green-800' :
                    batch.status === 'processing' ? 'bg-blue-100 text-blue-800' :
                    batch.status === 'failed' ? 'bg-red-100 text-red-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {batch.status.charAt(0).toUpperCase() + batch.status.slice(1)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Action Button */}
      <div className="flex justify-center">
        <Button
          onClick={startProcessing}
          disabled={isProcessing || batches.length === 0}
          size="lg"
          className="flex items-center space-x-2"
        >
          {isProcessing ? (
            <>
              <Loader className="w-5 h-5 animate-spin" />
              <span>Processing...</span>
            </>
          ) : (
            <>
              <Play className="w-5 h-5" />
              <span>Start Virtual Try-On</span>
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

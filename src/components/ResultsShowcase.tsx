'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CustomerSession } from '@/types';

interface ResultsShowcaseProps {
  session: CustomerSession;
}

export function ResultsShowcase({ session }: ResultsShowcaseProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  const results = session.results;

  const nextResult = () => {
    setCurrentIndex((prev) => (prev + 1) % results.length);
  };

  const prevResult = () => {
    setCurrentIndex((prev) => (prev - 1 + results.length) % results.length);
  };

  if (results.length === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Results Yet</h3>
          <p className="text-gray-600">
            Generate virtual try-on results to see them here.
          </p>
        </div>
      </div>
    );
  }

  const currentResult = results[currentIndex];

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Main display area */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="relative max-w-4xl w-full">
          <img
            src={currentResult.resultImage}
            alt="Virtual try-on result"
            className="w-full h-auto object-contain rounded-lg shadow-lg"
          />

          {/* Navigation arrows */}
          {results.length > 1 && (
            <>
              <button
                onClick={prevResult}
                className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white rounded-full p-3 shadow-lg transition-colors"
                aria-label="Previous result"
              >
                <ChevronLeft className="w-6 h-6 text-gray-700" />
              </button>
              <button
                onClick={nextResult}
                className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white rounded-full p-3 shadow-lg transition-colors"
                aria-label="Next result"
              >
                <ChevronRight className="w-6 h-6 text-gray-700" />
              </button>
            </>
          )}

          {/* Image counter */}
          {results.length > 1 && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/50 text-white px-4 py-2 rounded-full text-sm">
              {currentIndex + 1} / {results.length}
            </div>
          )}
        </div>
      </div>

      {/* Thumbnail grid */}
      {results.length > 1 && (
        <div className="bg-white border-t border-gray-200 p-4">
          <div className="flex justify-center space-x-2 overflow-x-auto">
            {results.map((result, index) => (
              <button
                key={result.id}
                onClick={() => setCurrentIndex(index)}
                className={`flex-shrink-0 rounded-lg overflow-hidden border-2 transition-all ${
                  currentIndex === index
                    ? 'border-blue-500 ring-2 ring-blue-200 scale-105'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <img
                  src={result.resultImage}
                  alt={`Result ${index + 1}`}
                  className="w-20 h-20 object-cover"
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

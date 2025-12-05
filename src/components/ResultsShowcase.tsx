'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Share2 } from 'lucide-react';
import { CustomerSession } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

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

  const downloadImage = async () => {
    try {
      const response = await fetch(currentResult.resultImage);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `virtual-tryon-result-${currentIndex + 1}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading image:', error);
      alert('Failed to download image. Please try again.');
    }
  };

  const isMobileDevice = () => {
    const userAgent = navigator.userAgent || navigator.vendor;
    return /android|iphone|ipad|ipod/i.test(userAgent);
  };

  const shareOnWhatsApp = async () => {
    const message = 'Check out my virtual try-on result!';
    const imageUrl = currentResult.resultImage;
    
    // Try Web Share API first (works best on mobile)
    if (navigator.share && navigator.canShare) {
      try {
        // Try sharing with file
        const response = await fetch(imageUrl);
        const blob = await response.blob();
        const file = new File([blob], `virtual-tryon-${currentIndex + 1}.jpg`, { 
          type: 'image/jpeg',
          lastModified: new Date().getTime()
        });
        
        const shareData = {
          files: [file],
          title: 'Virtual Try-On Result',
          text: message
        };
        
        if (navigator.canShare(shareData)) {
          await navigator.share(shareData);
          return;
        }
      } catch (error) {
        console.log('File sharing failed, trying URL method:', error);
      }
    }
    
    // Fallback: Open WhatsApp with text and image URL
    // This will show the image as a preview if the URL is publicly accessible
    const text = encodeURIComponent(`${message} ${imageUrl}`);
    const whatsappUrl = `https://api.whatsapp.com/send?text=${text}`;
    window.open(whatsappUrl, '_blank');
  };

  if (results.length === 0) {
    return (
      <div className="h-full flex items-center justify-center p-4 sm:p-6 lg:p-8 bg-white">
        <Card className="w-full max-w-md bg-white border-gray-200 shadow-sm">
          <CardContent className="pt-6 text-center bg-white">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
              No Results Yet
            </h3>
            <p className="text-sm sm:text-base text-gray-600">
              Generate virtual try-on results to see them here.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const currentResult = results[currentIndex];
  const showWhatsApp = isMobileDevice();

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Main display area */}
      <div className="flex-1 flex items-center justify-center p-3 sm:p-4 lg:p-6 xl:p-8 overflow-hidden bg-white">
        <div className="relative w-full h-full max-w-5xl flex items-center justify-center">
          <Card className="w-full h-full border-0 shadow-none bg-white">
            <CardContent className="p-2 sm:p-4 h-full flex items-center justify-center">
              <div className="relative w-full h-full flex items-center justify-center">
                <img
                  src={currentResult.resultImage}
                  alt="Virtual try-on result"
                  className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg shadow-lg"
                />

                {/* Navigation arrows */}
                {results.length > 1 && (
                  <>
                    <Button
                      onClick={prevResult}
                      variant="outline"
                      size="icon"
                      className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 bg-white/95 hover:bg-white border-gray-300 shadow-lg h-8 w-8 sm:h-10 sm:w-10 text-gray-700"
                      aria-label="Previous result"
                    >
                      <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                    </Button>
                    <Button
                      onClick={nextResult}
                      variant="outline"
                      size="icon"
                      className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 bg-white/95 hover:bg-white border-gray-300 shadow-lg h-8 w-8 sm:h-10 sm:w-10 text-gray-700"
                      aria-label="Next result"
                    >
                      <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                    </Button>
                  </>
                )}

                {/* Image counter */}
                {results.length > 1 && (
                  <div className="absolute bottom-2 sm:bottom-4 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur-sm text-gray-900 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm shadow-lg border border-gray-200">
                    <Badge variant="secondary" className="bg-gray-100 text-gray-800 border-gray-200">
                      {currentIndex + 1} / {results.length}
                    </Badge>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Action buttons - Below the image */}
      <div className="bg-white border-t border-gray-200 p-3 sm:p-4">
        <div className="flex justify-center gap-3">
          <Button
            onClick={downloadImage}
            variant="outline"
            className="bg-white hover:bg-gray-50 border-gray-300 text-gray-700 px-6 py-2"
            aria-label="Download image"
          >
            <Download className="w-4 h-4 mr-2" />
            Download
          </Button>
        </div>
      </div>

      {/* Thumbnail grid */}
      {results.length > 1 && (
        <div className="bg-white border-t border-gray-200 p-2 sm:p-3 lg:p-4">
          <div className="flex justify-center gap-2 sm:gap-3 overflow-x-auto scrollbar-hide px-2">
            {results.map((result, index) => (
              <button
                key={result.id}
                onClick={() => setCurrentIndex(index)}
                className={cn(
                  "shrink-0 rounded-lg overflow-hidden border-2 transition-all",
                  currentIndex === index
                    ? 'border-blue-600 ring-2 ring-blue-200 scale-105'
                    : 'border-gray-300 hover:border-blue-400'
                )}
                aria-label={`View result ${index + 1}`}
              >
                <img
                  src={result.resultImage}
                  alt={`Result ${index + 1}`}
                  className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 object-cover"
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
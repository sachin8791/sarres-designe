'use client';

import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, X, User, Shirt, Loader, CheckCircle, AlertCircle } from 'lucide-react';
import { CustomerSession } from '@/types';
import { useSessionStore } from '@/stores/sessionStore';
import { useSession } from 'next-auth/react';
import { fileToBase64 } from '@/lib/openrouter';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface ImageUploaderProps {
  session: CustomerSession;
}

export function ImageUploader({ session }: ImageUploaderProps) {
  const { addModelImages, removeModelImage, addSareeImages, removeSareeImage, addResults } = useSessionStore();
  const { data: authSession } = useSession();
  const [isGenerating, setIsGenerating] = useState(false);
  const [popupMessage, setPopupMessage] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  const onModelDrop = useCallback((acceptedFiles: File[]) => {
    const remainingSlots = 3 - session.modelImages.length;
    if (remainingSlots > 0) {
      addModelImages(session.id, acceptedFiles.slice(0, remainingSlots));
    }
  }, [session.id, session.modelImages.length, addModelImages]);

  const onSareeDrop = useCallback((acceptedFiles: File[]) => {
    const currentCount = session.sareeImages.length;
    const remainingSlots = 10 - currentCount;
    if (remainingSlots > 0) {
      addSareeImages(session.id, acceptedFiles.slice(0, remainingSlots));
    }
  }, [session.id, session.sareeImages.length, addSareeImages]);

  const showPopup = (type: 'success' | 'error', message: string) => {
    setPopupMessage({ type, message });
    setTimeout(() => {
      setPopupMessage(null);
    }, 5000);
  };

  const handleGenerate = async () => {
    if (session.modelImages.length === 0 || session.sareeImages.length === 0) {
      showPopup('error', 'Please upload at least one model image and one saree image');
      return;
    }

    setIsGenerating(true);

    try {
      // Use the first model image for all sarees
      const modelImage = session.modelImages[0];
      const results: Array<{ id: string; modelImage: File; sareeImage: File; resultImage: string; createdAt: Date }> = [];

      // Process each saree with the model sequentially
      for (let i = 0; i < session.sareeImages.length; i++) {
        const sareeImage = session.sareeImages[i];
        
        try {
          const [modelBase64, sareeBase64] = await Promise.all([
            fileToBase64(modelImage),
            fileToBase64(sareeImage)
          ]);

          // Call server API route that uses user's API key
          const response = await fetch('/api/generate', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              modelImageBase64: modelBase64,
              sareeImageBase64: sareeBase64,
            }),
          });

          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
            const errorMessage = errorData.error || 'Failed to generate virtual try-on';
            
            // If API key is missing, show a more helpful message
            if (errorMessage.includes('API key')) {
              throw new Error('Your API key is not configured. Please contact your administrator.');
            }
            
            throw new Error(errorMessage);
          }

          const data = await response.json();
          const resultImage = data.resultImage;

          results.push({
            id: `result-${Date.now()}-${i}`,
            modelImage,
            sareeImage,
            resultImage,
            createdAt: new Date(),
          });

          // Track usage
          if (authSession?.user?.id) {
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
              console.error('Failed to track usage:', usageError);
            }
          }

          // Small delay between requests
          if (i < session.sareeImages.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 1000));
          }
        } catch (error) {
          console.error(`Failed to process saree ${i + 1}:`, error);
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          
          // If it's an API key error, stop processing and show error
          if (errorMessage.includes('API key')) {
            showPopup('error', errorMessage);
            break; // Stop processing remaining sarees
          }
          
          // Show error for this specific saree but continue with others
          if (i === 0 && session.sareeImages.length === 1) {
            // If it's the only saree, show the error
            showPopup('error', `Failed to generate: ${errorMessage}`);
          }
          // Continue with next saree even if one fails
        }
      }

      if (results.length > 0) {
        addResults(session.id, results);
        showPopup('success', `Successfully generated ${results.length} virtual try-on result${results.length > 1 ? 's' : ''}`);
      } else {
        showPopup('error', 'Failed to generate any results. Please try again.');
      }
    } catch (error) {
      console.error('Generation failed:', error);
      showPopup('error', 'Failed to generate virtual try-on. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const { getRootProps: getModelRootProps, getInputProps: getModelInputProps, isDragActive: isModelDragActive } = useDropzone({
    onDrop: onModelDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.webp']
    },
    multiple: true,
    maxFiles: 3,
    disabled: session.modelImages.length >= 3,
  });

  const { getRootProps: getSareeRootProps, getInputProps: getSareeInputProps, isDragActive: isSareeDragActive } = useDropzone({
    onDrop: onSareeDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.webp']
    },
    multiple: true,
    maxFiles: 10,
    disabled: session.sareeImages.length >= 10,
  });

  const renderImagePreview = (file: File, index: number, type: 'model' | 'saree') => (
    <div key={index} className="relative group">
      <img
        src={URL.createObjectURL(file)}
        alt={`${type} ${index + 1}`}
        className="w-full h-full object-cover rounded-lg border-2 border-border"
      />
      <button
        onClick={() => type === 'model' ? removeModelImage(session.id, index) : removeSareeImage(session.id, index)}
        className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg hover:bg-destructive/90"
        aria-label={`Remove ${type} image ${index + 1}`}
      >
        <X className="w-3 h-3" />
      </button>
    </div>
  );

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-6 lg:space-y-8 max-w-7xl mx-auto w-full bg-background">
      {/* Model Images Section */}
      <Card className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="pb-3 sm:pb-4 bg-gray-50/50">
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            <User className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
            <CardTitle className="text-base sm:text-lg text-gray-900">Model Images</CardTitle>
            <Badge variant="secondary" className="text-xs bg-blue-100 text-blue-800 border-blue-200">
              {session.modelImages.length}/3
            </Badge>
          </div>
          <CardDescription className="text-xs sm:text-sm text-gray-600">
            Upload images of the same model (up to 3)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 bg-white">
          {/* Model Images Grid */}
          {session.modelImages.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {session.modelImages.map((file, index) => (
                <div key={index} className="aspect-square">
                  {renderImagePreview(file, index, 'model')}
                </div>
              ))}
            </div>
          )}

          {/* Model Dropzone */}
          {session.modelImages.length < 3 && (
            <div
              {...getModelRootProps()}
              className={cn(
                "border-2 border-dashed rounded-lg p-4 sm:p-6 lg:p-8 text-center cursor-pointer transition-all bg-gray-50",
                isModelDragActive
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-300 hover:border-blue-400 hover:bg-blue-50/50'
              )}
            >
              <input {...getModelInputProps()} />
              <Upload className={cn(
                "mx-auto mb-2 sm:mb-3 transition-colors",
                isModelDragActive ? "w-8 h-8 sm:w-10 sm:h-10 text-blue-600" : "w-6 h-6 sm:w-8 sm:h-8 text-gray-400"
              )} />
              <p className="text-xs sm:text-sm text-gray-700 font-medium mb-1">
                {isModelDragActive
                  ? 'Drop the model images here...'
                  : 'Drag & drop model images, or click to select'}
              </p>
              <p className="text-[10px] sm:text-xs text-gray-500">
                PNG, JPG, JPEG, WebP up to 10MB each (max 3 images)
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Saree Images Section */}
      <Card className="bg-white border-gray-200 shadow-sm">
        <CardHeader className="pb-3 sm:pb-4 bg-gray-50/50">
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            <Shirt className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600" />
            <CardTitle className="text-base sm:text-lg text-gray-900">Saree Images</CardTitle>
            <Badge variant="secondary" className="text-xs bg-purple-100 text-purple-800 border-purple-200">
              {session.sareeImages.length}/10
            </Badge>
          </div>
          <CardDescription className="text-xs sm:text-sm text-gray-600">
            Upload different saree images (up to 10)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 bg-white">
          {/* Saree Images Grid */}
          {session.sareeImages.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
              {session.sareeImages.map((file, index) => (
                <div key={index} className="aspect-square">
                  {renderImagePreview(file, index, 'saree')}
                </div>
              ))}
            </div>
          )}

          {/* Saree Dropzone */}
          {session.sareeImages.length < 10 && (
            <div
              {...getSareeRootProps()}
              className={cn(
                "border-2 border-dashed rounded-lg p-4 sm:p-6 lg:p-8 text-center cursor-pointer transition-all bg-gray-50",
                isSareeDragActive
                  ? 'border-purple-500 bg-purple-50'
                  : 'border-gray-300 hover:border-purple-400 hover:bg-purple-50/50'
              )}
            >
              <input {...getSareeInputProps()} />
              <Upload className={cn(
                "mx-auto mb-2 sm:mb-3 transition-colors",
                isSareeDragActive ? "w-8 h-8 sm:w-10 sm:h-10 text-purple-600" : "w-6 h-6 sm:w-8 sm:h-8 text-gray-400"
              )} />
              <p className="text-xs sm:text-sm text-gray-700 font-medium mb-1">
                {isSareeDragActive
                  ? 'Drop the saree images here...'
                  : 'Drag & drop saree images, or click to select'}
              </p>
              <p className="text-[10px] sm:text-xs text-gray-500">
                PNG, JPG, JPEG, WebP up to 10MB each (max 10 images)
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Generate Button */}
      {session.modelImages.length > 0 && session.sareeImages.length > 0 && (
        <div className="flex justify-center pt-2 sm:pt-4">
          <Button
            onClick={handleGenerate}
            disabled={isGenerating}
            size="lg"
            className="flex items-center gap-2 min-w-[200px] sm:min-w-[240px] w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-md"
          >
            {isGenerating ? (
              <>
                <Loader className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
                <span className="text-sm sm:text-base">Generating...</span>
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="text-sm sm:text-base">Generate Virtual Try-On</span>
              </>
            )}
          </Button>
        </div>
      )}

      {/* Popup Notification */}
      {popupMessage && (
        <Alert
          variant={popupMessage.type === 'success' ? 'default' : 'destructive'}
          className="fixed top-4 right-4 z-50 max-w-sm sm:max-w-md shadow-lg animate-in slide-in-from-top-5"
        >
          {popupMessage.type === 'success' ? (
            <CheckCircle className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4" />
          )}
          <AlertTitle className="text-xs sm:text-sm">
            {popupMessage.type === 'success' ? 'Success' : 'Error'}
          </AlertTitle>
          <AlertDescription className="text-xs sm:text-sm">
            {popupMessage.message}
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}

/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useState, useRef, useEffect } from 'react';
import { Upload, X, User, Shirt, Loader, CheckCircle, AlertCircle, Camera, Image as ImageIcon } from 'lucide-react';
import { CustomerSession } from '@/types';
import { useSessionStore } from '@/stores/sessionStore';
import { useSession } from 'next-auth/react';
import { fileToBase64 } from '@/lib/gemini';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface ImageUploaderProps {
  session: CustomerSession;
}

// Helper function to detect mobile devices
const isMobileDevice = (): boolean => {
  if (typeof window === 'undefined') return false;
  
  const userAgent = navigator.userAgent || navigator.vendor || (window as any).opera;
  
  // Check for mobile devices
  const mobileRegex = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i;
  const isMobile = mobileRegex.test(userAgent.toLowerCase());
  
  // Also check for touch support (tablets)
  const hasTouchScreen = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  
  // Check screen width (additional check for tablets)
  const isSmallScreen = window.innerWidth <= 1024;
  
  return isMobile || (hasTouchScreen && isSmallScreen);
};

// Helper function to check if file is HEIC
const isHEIC = (file: File): boolean => {
  return file.type === 'image/heic' || 
         file.type === 'image/heif' || 
         file.name.toLowerCase().endsWith('.heic') || 
         file.name.toLowerCase().endsWith('.heif');
};

// Helper function to generate unique key for file
const getFileKey = (file: File): string => {
  return `${file.name}_${file.size}_${file.lastModified}`;
};

// Helper function to convert HEIC to preview (no caching)
const convertHEICToPreview = async (file: File): Promise<string> => {
  try {
    const heic2any = (await import('heic2any')).default;
    
    const convertedBlob = await heic2any({
      blob: file,
      toType: 'image/jpeg',
      quality: 0.6 // Lower quality for preview only
    });

    const blob = Array.isArray(convertedBlob) ? convertedBlob[0] : convertedBlob;
    
    // Return object URL instead of base64
    return URL.createObjectURL(blob);
  } catch (error) {
    console.error('HEIC conversion failed:', error);
    throw new Error('Failed to convert HEIC image.');
  }
};

export function ImageUploader({ session }: ImageUploaderProps) {
  const { addModelImages, removeModelImage, addSareeImages, removeSareeImage, addResults } = useSessionStore();
  const { data: authSession } = useSession();
  const [isGenerating, setIsGenerating] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [popupMessage, setPopupMessage] = useState<{ type: 'success' | 'error', message: string } | null>(null);
  const [showUploadDialog, setShowUploadDialog] = useState<'model' | 'saree' | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  
  // Store HEIC preview data URLs (kept in memory across navigation)
  const [heicPreviews, setHeicPreviews] = useState<Map<string, string>>(new Map());
  // Track which HEIC files are currently being converted
  const [convertingHEIC, setConvertingHEIC] = useState<Set<string>>(new Set());
  
  const modelFileInputRef = useRef<HTMLInputElement>(null);
  const sareeFileInputRef = useRef<HTMLInputElement>(null);

  // Check if device is mobile on mount
  useEffect(() => {
    setIsMobile(isMobileDevice());
  }, []);

  // Load HEIC previews (generate them if not already in state)
  useEffect(() => {
    const loadHeicPreviews = async () => {
      const newPreviews = new Map<string, string>();
      const converting = new Set<string>();
      const allFiles = [...session.modelImages, ...session.sareeImages];
      
      for (const file of allFiles) {
        if (isHEIC(file)) {
          const fileKey = getFileKey(file);
          
          // Check if we already have it in state (persists across navigation)
          if (heicPreviews.has(fileKey)) {
            newPreviews.set(fileKey, heicPreviews.get(fileKey)!);
            continue;
          }

          // Mark as converting
          converting.add(fileKey);
          
          // Convert to preview (no localStorage caching)
          try {
            const previewUrl = await convertHEICToPreview(file);
            newPreviews.set(fileKey, previewUrl);
            converting.delete(fileKey);
          } catch (error) {
            console.error(`Failed to process HEIC file ${file.name}:`, error);
            converting.delete(fileKey);
          }
        }
      }
      
      // Update converting state
      setConvertingHEIC(converting);
      
      // Only update if we have new previews
      if (newPreviews.size > 0) {
        setHeicPreviews(prev => {
          const merged = new Map(prev);
          newPreviews.forEach((value, key) => merged.set(key, value));
          return merged;
        });
      }
    };

    loadHeicPreviews();
  }, [session.modelImages, session.sareeImages]);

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
      // Use the first model image for all sarees (ORIGINAL FILE - not converted)
      const modelImage = session.modelImages[0];
      const results: Array<{ id: string; modelImage: File; sareeImage: File; resultImage: string; createdAt: Date }> = [];

      // Process each saree with the model sequentially
      for (let i = 0; i < session.sareeImages.length; i++) {
        const sareeImage = session.sareeImages[i];
        
        try {
          // Convert original files (including HEIC) to base64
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

  const handleCameraCapture = (type: 'model' | 'saree') => {
    const input = type === 'model' ? modelFileInputRef.current : sareeFileInputRef.current;
    if (input) {
      input.setAttribute('capture', 'environment');
      input.click();
    }
    setShowUploadDialog(null);
  };

  const handleGallerySelect = (type: 'model' | 'saree') => {
    const input = type === 'model' ? modelFileInputRef.current : sareeFileInputRef.current;
    if (input) {
      input.removeAttribute('capture');
      input.click();
    }
    setShowUploadDialog(null);
  };

  const handleUploadClick = (type: 'model' | 'saree', e: React.MouseEvent) => {
    e.stopPropagation();
    
    // Only show dialog on mobile devices
    if (isMobile) {
      setShowUploadDialog(type);
    } else {
      // On desktop, directly trigger file input
      const input = type === 'model' ? modelFileInputRef.current : sareeFileInputRef.current;
      if (input) {
        input.click();
      }
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>, type: 'model' | 'saree') => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsProcessing(true);

    try {
      // Show processing message for HEIC files
      const heicFiles = files.filter(isHEIC);
      if (heicFiles.length > 0) {
        showPopup('success', `Processing ${heicFiles.length} HEIC image${heicFiles.length > 1 ? 's' : ''}...`);
      }

      // Add original files to state (conversion happens in useEffect)
      if (type === 'model') {
        const remainingSlots = 3 - session.modelImages.length;
        if (remainingSlots > 0) {
          addModelImages(session.id, files.slice(0, remainingSlots));
        }
      } else {
        const currentCount = session.sareeImages.length;
        const remainingSlots = 10 - currentCount;
        if (remainingSlots > 0) {
          addSareeImages(session.id, files.slice(0, remainingSlots));
        }
      }
    } catch (error) {
      console.error('File processing error:', error);
      showPopup('error', 'Failed to process images. Please try again.');
    } finally {
      setIsProcessing(false);
      // Reset input value to allow selecting the same file again
      e.target.value = '';
    }
  };

  const handleRemoveImage = (index: number, type: 'model' | 'saree') => {
    // Get the file being removed
    const file = type === 'model' ? session.modelImages[index] : session.sareeImages[index];
    
    // If it's a HEIC file, cleanup its preview URL
    if (file && isHEIC(file)) {
      const fileKey = getFileKey(file);
      const previewUrl = heicPreviews.get(fileKey);
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
      
      // Remove from previews map
      setHeicPreviews(prev => {
        const newMap = new Map(prev);
        newMap.delete(fileKey);
        return newMap;
      });
    }
    
    // Remove from state
    if (type === 'model') {
      removeModelImage(session.id, index);
    } else {
      removeSareeImage(session.id, index);
    }
  };

  const getPreviewUrl = (file: File): string | null => {
    // If HEIC and we have a preview, use the cached object URL
    if (isHEIC(file)) {
      const fileKey = getFileKey(file);
      const preview = heicPreviews.get(fileKey);
      if (preview) {
        return preview;
      }
      // If converting, return null to show loader
      if (convertingHEIC.has(fileKey)) {
        return null;
      }
    }
    // Otherwise use standard blob URL
    return URL.createObjectURL(file);
  };

  const renderImagePreview = (file: File, index: number, type: 'model' | 'saree') => {
    const previewUrl = getPreviewUrl(file);
    const isConverting = isHEIC(file) && !previewUrl;

    return (
      <div key={index} className="relative group">
        {isConverting ? (
          // Show loader while converting HEIC
          <div className="w-full h-full flex items-center justify-center bg-gray-100 rounded-lg border-2 border-border">
            <div className="flex flex-col items-center gap-2">
              <Loader className="w-8 h-8 text-blue-600 animate-spin" />
              <span className="text-xs text-gray-600">Converting...</span>
            </div>
          </div>
        ) : (
          <img
            src={previewUrl!}
            alt={`${type} ${index + 1}`}
            className="w-full h-full object-cover rounded-lg border-2 border-border"
          />
        )}
        {isHEIC(file) && !isConverting && (
          <Badge className="absolute top-2 left-2 text-xs bg-blue-500 text-white">
            HEIC
          </Badge>
        )}
        <button
          onClick={() => handleRemoveImage(index, type)}
          className={`absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1.5 shadow-lg hover:bg-destructive/90 transition-opacity ${
            isMobile ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
          aria-label={`Remove ${type} image ${index + 1}`}
        >
          <X className="w-3 h-3 sm:w-4 sm:h-4" />
        </button>
      </div>
    );
  };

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
            Upload images of the same model (up to 3) • HEIC format supported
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

          {/* Model Upload Button */}
          {session.modelImages.length < 3 && (
            <div className="flex flex-col items-center justify-center py-6">
              <Button
                type="button"
                onClick={(e) => handleUploadClick('model', e)}
                variant="outline"
                size="lg"
                disabled={isProcessing}
                className="flex items-center gap-3 px-8 py-6 text-base font-medium border-2 border-blue-300 hover:border-blue-500 hover:bg-blue-50 transition-colors"
              >
                {isProcessing ? (
                  <>
                    <Loader className="w-5 h-5 text-blue-600 animate-spin" />
                    <span className="text-gray-700">Processing...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-5 h-5 text-blue-600" />
                    <span className="text-gray-700">Upload Model Images</span>
                  </>
                )}
              </Button>
              <p className="text-xs text-gray-500 mt-3">
                PNG, JPG, JPEG, WebP, HEIC up to 10MB each (max 3 images)
              </p>
              <input
                ref={modelFileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handleFileInputChange(e, 'model')}
              />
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
            Upload different saree images (up to 10) • HEIC format supported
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

          {/* Saree Upload Button */}
          {session.sareeImages.length < 10 && (
            <div className="flex flex-col items-center justify-center py-6">
              <Button
                type="button"
                onClick={(e) => handleUploadClick('saree', e)}
                variant="outline"
                size="lg"
                disabled={isProcessing}
                className="flex items-center gap-3 px-8 py-6 text-base font-medium border-2 border-purple-300 hover:border-purple-500 hover:bg-purple-50 transition-colors"
              >
                {isProcessing ? (
                  <>
                    <Loader className="w-5 h-5 text-purple-600 animate-spin" />
                    <span className="text-gray-700">Processing...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-5 h-5 text-purple-600" />
                    <span className="text-gray-700">Upload Saree Images</span>
                  </>
                )}
              </Button>
              <p className="text-xs text-gray-500 mt-3">
                PNG, JPG, JPEG, WebP, HEIC up to 10MB each (max 10 images)
              </p>
              <input
                ref={sareeFileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handleFileInputChange(e, 'saree')}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Generate Button */}
      {session.modelImages.length > 0 && session.sareeImages.length > 0 && (
        <div className="flex justify-center pt-2 sm:pt-4">
          <Button
            onClick={handleGenerate}
            disabled={isGenerating || isProcessing}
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

      {/* Upload Dialog */}
      <Dialog open={showUploadDialog !== null} onOpenChange={(open) => !open && setShowUploadDialog(null)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Upload {showUploadDialog === 'model' ? 'Model' : 'Saree'} Image</DialogTitle>
            <DialogDescription>
              Choose how you want to upload the image
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-4">
            <Button
              onClick={() => showUploadDialog && handleCameraCapture(showUploadDialog)}
              variant="outline"
              className="flex flex-col items-center justify-center h-24 gap-2"
            >
              <Camera className="w-6 h-6" />
              <span>Camera</span>
            </Button>
            <Button
              onClick={() => showUploadDialog && handleGallerySelect(showUploadDialog)}
              variant="outline"
              className="flex flex-col items-center justify-center h-24 gap-2"
            >
              <ImageIcon className="w-6 h-6" />
              <span>Gallery</span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>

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
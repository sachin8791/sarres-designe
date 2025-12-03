'use client';

import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, X, User, Shirt, Loader, CheckCircle, AlertCircle } from 'lucide-react';
import { CustomerSession } from '@/types';
import { useSessionStore } from '@/stores/sessionStore';
import { useSession } from 'next-auth/react';
import { fileToBase64 } from '@/lib/openrouter';
import { Button } from '@/components/ui/Button';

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
        className="w-24 h-24 object-cover rounded-lg border border-gray-200"
      />
      <button
        onClick={() => type === 'model' ? removeModelImage(session.id, index) : removeSareeImage(session.id, index)}
        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
      >
        <X className="w-3 h-3" />
      </button>
    </div>
  );

  return (
    <div className="p-6 space-y-8">
      {/* Upload Instructions */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-blue-800">
              Upload Instructions
            </h3>
            <div className="mt-2 text-sm text-blue-700">
              <p>Upload up to 3 images of the same model and up to 10 different saree images. The system will generate virtual try-on results for each saree with the model.</p>
            </div>
          </div>
        </div>
      </div>
      {/* Model Images Section */}
      <div>
        <div className="flex items-center space-x-2 mb-4">
          <User className="w-5 h-5 text-blue-600" />
          <h2 className="text-lg font-semibold text-gray-900">Model Images</h2>
          <span className="text-sm text-gray-500">
            ({session.modelImages.length}/3 uploaded)
          </span>
        </div>

        {/* Model Images Grid */}
        {session.modelImages.length > 0 && (
          <div className="grid grid-cols-4 gap-4 mb-4">
            {session.modelImages.map((file, index) => renderImagePreview(file, index, 'model'))}
          </div>
        )}

        {/* Model Dropzone */}
        {session.modelImages.length < 3 && (
          <div
            {...getModelRootProps()}
            className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
              isModelDragActive
                ? 'border-blue-400 bg-blue-50'
                : 'border-gray-300 hover:border-gray-400'
            }`}
          >
            <input {...getModelInputProps()} />
            <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
            <p className="text-sm text-gray-600">
              {isModelDragActive
                ? 'Drop the model images here...'
                : 'Drag & drop model images, or click to select'}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              PNG, JPG, JPEG, WebP up to 10MB each (max 3 images)
            </p>
          </div>
        )}
      </div>

      {/* Saree Images Section */}
      <div>
        <div className="flex items-center space-x-2 mb-4">
          <Shirt className="w-5 h-5 text-purple-600" />
          <h2 className="text-lg font-semibold text-gray-900">Saree Images</h2>
          <span className="text-sm text-gray-500">
            ({session.sareeImages.length}/10 uploaded)
          </span>
        </div>

        {/* Saree Images Grid */}
        {session.sareeImages.length > 0 && (
          <div className="grid grid-cols-6 gap-4 mb-4">
            {session.sareeImages.map((file, index) => renderImagePreview(file, index, 'saree'))}
          </div>
        )}

        {/* Saree Dropzone */}
        {session.sareeImages.length < 10 && (
          <div
            {...getSareeRootProps()}
            className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
              isSareeDragActive
                ? 'border-purple-400 bg-purple-50'
                : 'border-gray-300 hover:border-gray-400'
            }`}
          >
            <input {...getSareeInputProps()} />
            <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
            <p className="text-sm text-gray-600">
              {isSareeDragActive
                ? 'Drop the saree images here...'
                : 'Drag & drop saree images, or click to select'}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              PNG, JPG, JPEG, WebP up to 10MB each (max 10 images)
            </p>
          </div>
        )}
      </div>

      {/* Generate Button */}
      {session.modelImages.length > 0 && session.sareeImages.length > 0 && (
        <div className="mt-8 flex justify-center">
          <Button
            onClick={handleGenerate}
            disabled={isGenerating}
            size="lg"
            className="flex items-center space-x-2 min-w-[200px]"
          >
            {isGenerating ? (
              <>
                <Loader className="w-5 h-5 animate-spin" />
                <span>Generating...</span>
              </>
            ) : (
              <>
                <Upload className="w-5 h-5" />
                <span>Generate Virtual Try-On</span>
              </>
            )}
          </Button>
        </div>
      )}

      {/* Popup Notification */}
      {popupMessage && (
        <div className={`fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg flex items-center space-x-3 ${
          popupMessage.type === 'success' ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
        }`}>
          {popupMessage.type === 'success' ? (
            <CheckCircle className="w-5 h-5 text-green-600" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-600" />
          )}
          <p className={`text-sm font-medium ${
            popupMessage.type === 'success' ? 'text-green-800' : 'text-red-800'
          }`}>
            {popupMessage.message}
          </p>
        </div>
      )}
    </div>
  );
}

'use client';

import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, X, User, Shirt } from 'lucide-react';
import { CustomerSession } from '@/types';
import { useSessionStore } from '@/stores/sessionStore';

interface ImageUploaderProps {
  session: CustomerSession;
}

export function ImageUploader({ session }: ImageUploaderProps) {
  const { addModelImages, removeModelImage, addSareeImages, removeSareeImage } = useSessionStore();

  const onModelDrop = useCallback((acceptedFiles: File[]) => {
    const remainingSlots = 2 - session.modelImages.length;
    if (remainingSlots > 0) {
      addModelImages(session.id, acceptedFiles.slice(0, remainingSlots));
    }
  }, [session.id, session.modelImages.length, addModelImages]);

  const onSareeDrop = useCallback((acceptedFiles: File[]) => {
    addSareeImages(session.id, acceptedFiles);
  }, [session.id, addSareeImages]);

  const { getRootProps: getModelRootProps, getInputProps: getModelInputProps, isDragActive: isModelDragActive } = useDropzone({
    onDrop: onModelDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.webp']
    },
    multiple: true,
    maxFiles: undefined, // Allow unlimited uploads
  });

  const { getRootProps: getSareeRootProps, getInputProps: getSareeInputProps, isDragActive: isSareeDragActive } = useDropzone({
    onDrop: onSareeDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.webp']
    },
    multiple: true,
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
      {/* Pairing Requirement Notice */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-blue-800">
              1:1 Image Pairing Available
            </h3>
            <div className="mt-2 text-sm text-blue-700">
              <p>Upload model images and saree images. The system will create as many pairs as possible for virtual try-on analysis.</p>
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
            ({session.modelImages.length} uploaded)
          </span>
        </div>

        {/* Model Images Grid */}
        {session.modelImages.length > 0 && (
          <div className="grid grid-cols-4 gap-4 mb-4">
            {session.modelImages.map((file, index) => renderImagePreview(file, index, 'model'))}
          </div>
        )}

        {/* Model Dropzone */}
        {true && (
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
              PNG, JPG, JPEG, WebP up to 10MB each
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
            ({session.sareeImages.length} uploaded)
          </span>
        </div>

        {/* Saree Images Grid */}
        {session.sareeImages.length > 0 && (
          <div className="grid grid-cols-6 gap-4 mb-4">
            {session.sareeImages.map((file, index) => renderImagePreview(file, index, 'saree'))}
          </div>
        )}

        {/* Saree Dropzone */}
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
            PNG, JPG, JPEG, WebP up to 10MB each (multiple allowed)
          </p>
        </div>
      </div>

      {/* Pairing Summary */}
      {Math.min(session.modelImages.length, session.sareeImages.length) > 0 && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-green-800">
                {Math.min(session.modelImages.length, session.sareeImages.length)} Pair{Math.min(session.modelImages.length, session.sareeImages.length) > 1 ? 's' : ''} Ready
              </h3>
              <div className="mt-2 text-sm text-green-700">
                <p>Ready to generate virtual try-on analysis for {Math.min(session.modelImages.length, session.sareeImages.length)} image pair{Math.min(session.modelImages.length, session.sareeImages.length) > 1 ? 's' : ''}.</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

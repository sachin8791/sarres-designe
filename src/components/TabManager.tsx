'use client';

import { useState } from 'react';
import { X, Plus, Edit2 } from 'lucide-react';
import { useSessionStore } from '@/stores/sessionStore';
import { Button } from '@/components/ui/Button';

export function TabManager() {
  const { sessions, activeSessionId, createSession, switchSession, closeSession, updateSessionName } = useSessionStore();
  const [editingTabId, setEditingTabId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const handleCreateTab = () => {
    const name = prompt('Enter customer/session name:');
    if (name?.trim()) {
      createSession(name.trim());
    }
  };

  const handleEditTab = (sessionId: string, currentName: string) => {
    setEditingTabId(sessionId);
    setEditingName(currentName);
  };

  const handleSaveEdit = (sessionId: string) => {
    if (editingName.trim()) {
      updateSessionName(sessionId, editingName.trim());
    }
    setEditingTabId(null);
    setEditingName('');
  };

  const handleCloseTab = (sessionId: string) => {
    const confirmed = confirm('Are you sure you want to close this session? This action cannot be undone.');
    if (confirmed) {
      const doubleConfirmed = confirm('This will permanently delete all data for this customer session. Are you absolutely sure?');
      if (doubleConfirmed) {
        closeSession(sessionId);
      }
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent, sessionId: string) => {
    if (e.key === 'Enter') {
      handleSaveEdit(sessionId);
    } else if (e.key === 'Escape') {
      setEditingTabId(null);
      setEditingName('');
    }
  };

  return (
    <div className="bg-white border-b border-gray-200">
      <div className="flex items-center space-x-1 px-4 py-2 overflow-x-auto">
        {sessions.map((session) => (
          <div
            key={session.id}
            className={`flex items-center min-w-0 flex-shrink-0 border-r border-gray-200 ${
              activeSessionId === session.id
                ? 'bg-blue-50 border-b-2 border-b-blue-500'
                : 'bg-gray-50 hover:bg-gray-100'
            }`}
          >
            <button
              onClick={() => switchSession(session.id)}
              className={`flex items-center px-4 py-2 text-sm font-medium truncate max-w-48 ${
                activeSessionId === session.id
                  ? 'text-blue-700'
                  : 'text-gray-700 hover:text-gray-900'
              }`}
            >
              {editingTabId === session.id ? (
                <input
                  type="text"
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                  onBlur={() => handleSaveEdit(session.id)}
                  onKeyDown={(e) => handleKeyPress(e, session.id)}
                  className="bg-white border border-gray-300 rounded px-1 py-0.5 text-sm w-full"
                  autoFocus
                />
              ) : (
                <span className="truncate">{session.name}</span>
              )}
            </button>

            <div className="flex items-center space-x-1 pr-2">
              <button
                onClick={() => handleEditTab(session.id, session.name)}
                className="p-1 text-gray-400 hover:text-gray-600 rounded"
                title="Edit tab name"
              >
                <Edit2 className="w-3 h-3" />
              </button>

              <button
                onClick={() => handleCloseTab(session.id)}
                className="p-1 text-gray-400 hover:text-red-600 rounded"
                title="Close tab"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>
        ))}

        <Button
          onClick={handleCreateTab}
          variant="outline"
          size="sm"
          className="flex items-center space-x-1 ml-2 flex-shrink-0"
          data-create-tab
        >
          <Plus className="w-4 h-4" />
          <span>New Session</span>
        </Button>
      </div>
    </div>
  );
}

'use client';

import { useState } from 'react';
import { X, Plus, Edit2 } from 'lucide-react';
import { useSessionStore } from '@/stores/sessionStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

export function TabManager() {
  const { sessions, activeSessionId, createSession, switchSession, closeSession, updateSessionName } = useSessionStore();
  const [editingTabId, setEditingTabId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newSessionName, setNewSessionName] = useState('');
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);
  const [sessionToClose, setSessionToClose] = useState<string | null>(null);

  const handleCreateTab = () => {
    setCreateDialogOpen(true);
  };

  const handleCreateConfirm = () => {
    if (newSessionName?.trim()) {
      createSession(newSessionName.trim());
      setNewSessionName('');
      setCreateDialogOpen(false);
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
    setSessionToClose(sessionId);
    setCloseDialogOpen(true);
  };

  const handleCloseConfirm = () => {
    if (sessionToClose) {
      closeSession(sessionToClose);
      setSessionToClose(null);
      setCloseDialogOpen(false);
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
    <>
      <div className="bg-white border-b border-gray-200">
        <div className="flex items-center gap-1 px-2 sm:px-4 py-2 overflow-x-auto scrollbar-hide">
          {sessions.map((session) => (
            <div
              key={session.id}
              className={cn(
                "flex items-center min-w-0 shrink-0 border-r border-gray-200 transition-colors",
                activeSessionId === session.id
                  ? 'bg-blue-50 border-b-2 border-b-blue-600'
                  : 'bg-gray-50 hover:bg-gray-100'
              )}
            >
              <button
                onClick={() => switchSession(session.id)}
                className={cn(
                  "flex items-center px-2 sm:px-4 py-2 text-xs sm:text-sm font-medium truncate max-w-[120px] sm:max-w-48 transition-colors",
                  activeSessionId === session.id
                    ? 'text-blue-700'
                    : 'text-gray-600 hover:text-gray-900'
                )}
              >
                {editingTabId === session.id ? (
                  <Input
                    type="text"
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    onBlur={() => handleSaveEdit(session.id)}
                    onKeyDown={(e) => handleKeyPress(e, session.id)}
                    className="h-7 sm:h-8 text-xs sm:text-sm w-full min-w-[80px]"
                    autoFocus
                  />
                ) : (
                  <span className="truncate">{session.name}</span>
                )}
              </button>

              <div className="flex items-center gap-0.5 sm:gap-1 pr-1 sm:pr-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEditTab(session.id, session.name);
                  }}
                  className="p-1 text-gray-400 hover:text-gray-700 rounded transition-colors"
                  title="Edit tab name"
                >
                  <Edit2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </button>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCloseTab(session.id);
                  }}
                  className="p-1 text-gray-400 hover:text-red-600 rounded transition-colors"
                  title="Close tab"
                >
                  <X className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </button>
              </div>
            </div>
          ))}

          <Button
            onClick={handleCreateTab}
            variant="outline"
            size="sm"
            className="flex items-center gap-1 sm:gap-2 ml-1 sm:ml-2 shrink-0 text-xs sm:text-sm border-gray-300 text-gray-700 hover:bg-gray-50"
            data-create-tab
          >
            <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="hidden sm:inline">New Session</span>
            <span className="sm:hidden">New</span>
          </Button>
        </div>
      </div>

      {/* Create Session Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Create New Session</DialogTitle>
            <DialogDescription>
              Enter a name for the customer or session.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Input
              placeholder="Session name"
              value={newSessionName}
              onChange={(e) => setNewSessionName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && newSessionName.trim()) {
                  handleCreateConfirm();
                }
              }}
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateConfirm} disabled={!newSessionName.trim()}>
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Close Session Dialog */}
      <Dialog open={closeDialogOpen} onOpenChange={setCloseDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Close Session</DialogTitle>
            <DialogDescription>
              Are you sure you want to close this session? This action cannot be undone and will permanently delete all data for this customer session.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCloseDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleCloseConfirm}>
              Close Session
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

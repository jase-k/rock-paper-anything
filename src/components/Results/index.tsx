import { useEffect, useState } from 'react';
import { useGame } from '../../context/GameContext';
import { saveGame } from '../../services/database';

export default function Results() {
  const { gameState, dispatch } = useGame();
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    handleSaveGame();
  }, []);

  const handleSaveGame = async () => {
    setIsSaving(true);
    try {
      await saveGame(gameState);
      setIsSaving(false);
    } catch (error) {
      console.error('Error saving game:', error);
      setSaveError('Failed to save game to database');
      setIsSaving(false);
    }
  };

  const handlePlayAgain = () => {
    dispatch({ type: 'RESET_GAME' });
  };

  const winner = gameState.winner 
    ? Array.from(gameState.agents.values()).find(a => a.name === gameState.winner)
    : null;

  return (
    <div className="min-h-screen bg-gray-900 p-8">
      <div className="max-w-6xl mx-auto">
        {/* Winner Announcement */}
        <div className="card mb-8 text-center">
          <h1 className="text-5xl font-bold text-white mb-4">🏆 Game Over!</h1>
          
          {winner ? (
            <div>
              <p className="text-2xl text-gray-300 mb-4">Winner:</p>
              <h2 className="text-4xl font-bold text-primary-400 mb-2">{winner.name}</h2>
              <p className="text-xl text-gray-400 mb-6">
                with <span className="text-primary-300 font-semibold">{winner.object}</span>
              </p>
              <p className="text-gray-400 text-sm">
                Agent URL: <span className="text-primary-300">{winner.apiBaseUrl}</span>
              </p>
            </div>
          ) : (
            <p className="text-2xl text-gray-300">{gameState.winner || 'No Winner'}</p>
          )}
        </div>

        {/* All Agents Revealed */}
        <div className="card mb-8">
          <h2 className="text-2xl font-semibold text-white mb-4">All Agents</h2>
          <div className="space-y-3">
            {Array.from(gameState.agents.values()).map((agent) => (
              <div
                key={agent.id}
                className={`p-4 rounded-lg ${
                  agent.name === gameState.winner
                    ? 'bg-primary-900 border-2 border-primary-500'
                    : 'bg-gray-700'
                }`}
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold text-white mb-1">
                      {agent.name}
                      {agent.name === gameState.winner && (
                        <span className="ml-2 text-yellow-400">👑</span>
                      )}
                    </h3>
                    <p className="text-gray-300 mb-2">
                      Object: <span className="text-primary-300">{agent.object}</span>
                    </p>
                    <p className="text-gray-400 text-sm break-all">
                      URL: {agent.apiBaseUrl}
                    </p>
                  </div>
                  {agent.isEliminated && (
                    <span className="text-red-400 font-semibold text-sm">ELIMINATED</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Full Transcript */}
        <div className="card mb-8">
          <h2 className="text-2xl font-semibold text-white mb-4">
            Full Transcript ({gameState.messages.length} messages)
          </h2>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {gameState.messages.map((message) => (
              <div
                key={message.id}
                className={`p-3 rounded-lg text-sm ${
                  message.speaker === 'Judge'
                    ? 'bg-purple-900'
                    : message.wasInterrupted
                    ? 'bg-orange-900'
                    : 'bg-gray-700'
                }`}
              >
                <div className="flex justify-between items-start mb-1">
                  <span className="font-semibold text-white">{message.speaker}</span>
                  <div className="flex items-center gap-2 text-xs text-gray-400">
                    <span>{message.wordCount} words</span>
                    {message.wasInterrupted && (
                      <span className="text-orange-400">INTERRUPTED</span>
                    )}
                    <span>{message.timestamp.toLocaleTimeString()}</span>
                  </div>
                </div>
                <p className="text-gray-200 text-xs whitespace-pre-wrap">{message.text}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Game Stats */}
        <div className="card mb-8">
          <h2 className="text-2xl font-semibold text-white mb-4">Game Statistics</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <p className="text-gray-400 text-sm">Total Agents</p>
              <p className="text-2xl font-bold text-white">{gameState.agents.size}</p>
            </div>
            <div className="text-center">
              <p className="text-gray-400 text-sm">Messages</p>
              <p className="text-2xl font-bold text-white">{gameState.messages.length}</p>
            </div>
            <div className="text-center">
              <p className="text-gray-400 text-sm">Interruptions</p>
              <p className="text-2xl font-bold text-white">
                {gameState.messages.filter(m => m.wasInterrupted).length}
              </p>
            </div>
            <div className="text-center">
              <p className="text-gray-400 text-sm">Duration</p>
              <p className="text-2xl font-bold text-white">
                {gameState.endedAt && gameState.startedAt
                  ? `${Math.round((gameState.endedAt.getTime() - gameState.startedAt.getTime()) / 1000 / 60)}m`
                  : 'N/A'}
              </p>
            </div>
          </div>
        </div>

        {/* Save Status */}
        {isSaving && (
          <p className="text-center text-gray-400 mb-4">Saving game to database...</p>
        )}
        {saveError && (
          <p className="text-center text-red-400 mb-4">{saveError}</p>
        )}
        {!isSaving && !saveError && (
          <p className="text-center text-green-400 mb-4">✓ Game saved to database</p>
        )}

        {/* Play Again Button */}
        <div className="flex justify-center">
          <button onClick={handlePlayAgain} className="btn-primary text-xl px-8 py-4">
            Play Again
          </button>
        </div>
      </div>
    </div>
  );
}


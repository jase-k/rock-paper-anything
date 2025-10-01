import React, { useEffect, useState } from 'react';
import { GameProvider, useGame } from './context/GameContext';
import { initDatabase } from './services/database';
import GameSetup from './components/GameSetup';
import BattleArena from './components/BattleArena';
import Results from './components/Results';
import LoadingSpinner from './components/common/LoadingSpinner';

function GameRouter() {
  const { gameState } = useGame();

  switch (gameState.phase) {
    case 'setup':
      return <GameSetup />;
    case 'picking':
    case 'opening_arguments':
    case 'judge_action':
      return <BattleArena />;
    case 'ended':
      return <Results />;
    default:
      return <GameSetup />;
  }
}

function AppContent() {
  const [isInitialized, setIsInitialized] = useState(false);
  const [initError, setInitError] = useState('');

  useEffect(() => {
    initDatabase()
      .then(() => {
        setIsInitialized(true);
      })
      .catch((error) => {
        console.error('Failed to initialize database:', error);
        setInitError('Failed to initialize database. Game will continue without persistence.');
        setIsInitialized(true); // Continue anyway
      });
  }, []);

  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <LoadingSpinner message="Initializing database..." />
      </div>
    );
  }

  if (initError) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="card max-w-md">
          <h2 className="text-xl font-bold text-yellow-400 mb-2">⚠️ Warning</h2>
          <p className="text-gray-300 mb-4">{initError}</p>
          <GameRouter />
        </div>
      </div>
    );
  }

  return <GameRouter />;
}

function App() {
  return (
    <GameProvider>
      <AppContent />
    </GameProvider>
  );
}

export default App;


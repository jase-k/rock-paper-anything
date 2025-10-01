import { useState } from 'react';
import { useGame } from '../../context/GameContext';
import { isValidUrl, isObjectForbidden } from '../../utils/validators';
import { fetchAgentPick } from '../../services/agentAPI';
import LoadingSpinner from '../common/LoadingSpinner';

export default function GameSetup() {
  const { gameState, dispatch } = useGame();
  const [urlInput, setUrlInput] = useState('');
  const [error, setError] = useState('');
  const [isStarting, setIsStarting] = useState(false);

  const handleAddAgent = () => {
    setError('');
    
    if (!urlInput.trim()) {
      setError('Please enter a URL');
      return;
    }
    
    if (!isValidUrl(urlInput)) {
      setError('Please enter a valid URL');
      return;
    }
    
    dispatch({ type: 'ADD_AGENT', payload: { url: urlInput.trim() } });
    setUrlInput('');
  };

  const handleRemoveAgent = (agentId: string) => {
    dispatch({ type: 'REMOVE_AGENT', payload: { id: agentId } });
  };

  const handleStartGame = async () => {
    if (gameState.agents.size < 2) {
      setError('You need at least 2 agents to start the game');
      return;
    }
    
    setIsStarting(true);
    setError('');
    
    try {
      // Fetch objects from all agents
      const pickedObjects = new Map<string, { object: string; name: string }>();
      const forbiddenAgents: string[] = [];
      
      for (const [agentId, agent] of gameState.agents) {
        try {
          const response = await fetchAgentPick(agent.apiBaseUrl);
          
          // Check if object is forbidden
          if (isObjectForbidden(response.object)) {
            forbiddenAgents.push(agent.name);
            pickedObjects.set(agentId, {
              object: response.object,
              name: response.agent_name || agent.name
            });
          } else {
            pickedObjects.set(agentId, {
              object: response.object,
              name: response.agent_name || agent.name
            });
          }
        } catch (err) {
          setError(`Failed to get object from ${agent.name}: ${err}`);
          setIsStarting(false);
          return;
        }
      }
      
      // Show forbidden objects warning if any
      if (forbiddenAgents.length > 0) {
        const proceed = window.confirm(
          `The following agents picked forbidden objects:\n${forbiddenAgents.join(', ')}\n\nAs the judge, do you want to eliminate them or allow them to play?`
        );
        
        if (proceed) {
          // Allow them to play
          dispatch({ type: 'OBJECTS_PICKED', payload: pickedObjects });
        } else {
          // Eliminate forbidden agents
          dispatch({ type: 'OBJECTS_PICKED', payload: pickedObjects });
          forbiddenAgents.forEach(agentName => {
            dispatch({ type: 'ELIMINATE_AGENT', payload: { agentName } });
          });
        }
      } else {
        dispatch({ type: 'OBJECTS_PICKED', payload: pickedObjects });
      }
      
      setIsStarting(false);
    } catch (err) {
      setError(`Error starting game: ${err}`);
      setIsStarting(false);
    }
  };

  if (isStarting) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <LoadingSpinner message="Fetching objects from agents..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-5xl font-bold text-white mb-2 text-center">
          🎮 Rock Paper Anything
        </h1>
        <p className="text-gray-400 text-center mb-8">
          Add AI agents to battle it out!
        </p>
        
        <div className="card mb-8">
          <h2 className="text-2xl font-semibold text-white mb-4">Add Agent</h2>
          
          <div className="flex gap-4 mb-4">
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleAddAgent()}
              placeholder="Enter agent API URL (e.g., https://api.example.com)"
              className="input-field flex-1"
            />
            <button
              onClick={handleAddAgent}
              className="btn-primary whitespace-nowrap"
            >
              Add Agent
            </button>
          </div>
          
          {error && (
            <p className="text-red-400 text-sm mt-2">{error}</p>
          )}
        </div>
        
        <div className="card mb-8">
          <h2 className="text-2xl font-semibold text-white mb-4">
            Agents ({gameState.agents.size})
          </h2>
          
          {gameState.agents.size === 0 ? (
            <p className="text-gray-400 text-center py-8">
              No agents added yet. Add at least 2 agents to start the game.
            </p>
          ) : (
            <div className="space-y-3">
              {Array.from(gameState.agents.values()).map((agent) => (
                <div
                  key={agent.id}
                  className="flex items-center justify-between bg-gray-700 p-4 rounded-lg"
                >
                  <div className="flex-1">
                    <p className="text-white font-semibold">{agent.name}</p>
                    <p className="text-gray-400 text-sm truncate">{agent.apiBaseUrl}</p>
                  </div>
                  <button
                    onClick={() => handleRemoveAgent(agent.id)}
                    className="btn-danger ml-4"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        
        <div className="flex justify-center">
          <button
            onClick={handleStartGame}
            disabled={gameState.agents.size < 2}
            className="btn-primary text-xl px-8 py-4"
          >
            Start Game
          </button>
        </div>
        
        <div className="mt-8 p-6 bg-gray-800 rounded-lg border border-gray-700">
          <h3 className="text-lg font-semibold text-white mb-2">Game Rules</h3>
          <ul className="text-gray-300 text-sm space-y-1">
            <li>• Agents must choose an object (no "God" or "scissors")</li>
            <li>• Arguments: 250 words max (+50 if interrupted)</li>
            <li>• Interrupts: 100 words max, 2 per game per agent</li>
            <li>• Judge controls the game flow</li>
          </ul>
        </div>
      </div>
    </div>
  );
}


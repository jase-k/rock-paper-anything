import { useState, useEffect } from 'react';
import { useGame } from '../../context/GameContext';
import { fetchMultipleAgentResponses } from '../../services/agentAPI';
import { processInterrupts, createMessage, truncateAgentMessage, validateAgentResponse, shouldGameEnd } from '../../services/gameLogic';
import AgentStatus from './AgentStatus';
import MessageFeed from './MessageFeed';
import JudgePanel from '../JudgePanel';
import LoadingSpinner from '../common/LoadingSpinner';

export default function BattleArena() {
  const { gameState, dispatch } = useGame();
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingMessage, setProcessingMessage] = useState('');

  // Start opening arguments when phase changes
  useEffect(() => {
    if (gameState.phase === 'opening_arguments' && gameState.currentOpeningArguer === 0 && gameState.messages.length === 0) {
      handleNextArgument();
    }
  }, [gameState.phase]);

  const handleNextArgument = async () => {
    if (gameState.phase !== 'opening_arguments') return;
    
    const currentAgentId = gameState.openingOrder[gameState.currentOpeningArguer];
    const currentAgent = gameState.agents.get(currentAgentId);
    
    if (!currentAgent || currentAgent.isEliminated) {
      dispatch({ type: 'NEXT_SPEAKER' });
      return;
    }
    
    setIsProcessing(true);
    setProcessingMessage(`${currentAgent.name} is preparing their argument...`);
    
    try {
      // Get argument from current agent
      const responses = await fetchMultipleAgentResponses(
        [{ baseUrl: currentAgent.apiBaseUrl, name: currentAgent.name }],
        gameState
      );
      
      const response = validateAgentResponse(
        responses.get(currentAgent.name) || new Error('No response'),
        currentAgent.name
      );
      
      if (response.choice === 'argument' && response.message.trim()) {
        // Truncate message to appropriate word limit
        const truncatedMessage = truncateAgentMessage(currentAgent, response.message, false);
        const message = createMessage(currentAgent.name, truncatedMessage, false);
        dispatch({ type: 'ADD_MESSAGE', payload: message });
        
        // Check for interrupts from other agents
        await checkForInterrupts(message, currentAgent.name);
      } else {
        // Agent didn't provide an argument, move to next
        dispatch({ type: 'NEXT_SPEAKER' });
      }
    } catch (error) {
      console.error('Error getting argument:', error);
      dispatch({ type: 'INCREMENT_TIMEOUT', payload: { agentId: currentAgentId } });
      dispatch({ type: 'NEXT_SPEAKER' });
    } finally {
      setIsProcessing(false);
      setProcessingMessage('');
    }
  };

  const checkForInterrupts = async (lastMessage: typeof gameState.messages[0], lastSpeaker: string) => {
    const otherAgents = Array.from(gameState.agents.values()).filter(
      agent => agent.name !== lastSpeaker && !agent.isEliminated
    );
    
    if (otherAgents.length === 0) {
      if (gameState.phase === 'opening_arguments') {
        dispatch({ type: 'NEXT_SPEAKER' });
      }
      return;
    }
    
    setProcessingMessage('Checking for interrupts...');
    
    try {
      const responses = await fetchMultipleAgentResponses(
        otherAgents.map(a => ({ baseUrl: a.apiBaseUrl, name: a.name })),
        gameState
      );
      
      const validatedResponses = new Map();
      responses.forEach((response, agentName) => {
        validatedResponses.set(agentName, validateAgentResponse(response, agentName));
      });
      
      const interruptResult = processInterrupts(
        validatedResponses,
        gameState.agents,
        lastMessage,
        lastSpeaker
      );
      
      if (interruptResult.shouldInterrupt && interruptResult.interruptingAgent) {
        // Update the interrupted message
        dispatch({
          type: 'UPDATE_LAST_MESSAGE',
          payload: {
            text: interruptResult.truncatedMessage!,
            wasInterrupted: true
          }
        });
        
        // Add interrupt message
        const interruptMsg = createMessage(
          interruptResult.interruptingAgent,
          interruptResult.interruptMessage!,
          false
        );
        dispatch({ type: 'ADD_MESSAGE', payload: interruptMsg });
        
        // Recursively check for more interrupts
        await checkForInterrupts(interruptMsg, interruptResult.interruptingAgent);
      } else {
        // No interrupts, move to next speaker if in opening arguments
        if (gameState.phase === 'opening_arguments') {
          dispatch({ type: 'NEXT_SPEAKER' });
        }
      }
    } catch (error) {
      console.error('Error checking interrupts:', error);
      if (gameState.phase === 'opening_arguments') {
        dispatch({ type: 'NEXT_SPEAKER' });
      }
    }
  };

  const handleAskQuestion = async (question: string, targetAgentId?: string) => {
    setIsProcessing(true);
    
    const judgeMessage = createMessage(
      'Judge',
      targetAgentId
        ? `Question for ${gameState.agents.get(targetAgentId)?.name}: ${question}`
        : `Question for all: ${question}`,
      false
    );
    dispatch({ type: 'ADD_MESSAGE', payload: judgeMessage });
    
    try {
      if (targetAgentId) {
        // Ask specific agent
        const agent = gameState.agents.get(targetAgentId);
        if (agent) {
          const responses = await fetchMultipleAgentResponses(
            [{ baseUrl: agent.apiBaseUrl, name: agent.name }],
            gameState
          );
          
          const response = validateAgentResponse(
            responses.get(agent.name) || new Error('No response'),
            agent.name
          );
          
          if (response.message.trim()) {
            const truncatedMessage = truncateAgentMessage(agent, response.message, false);
            const message = createMessage(agent.name, truncatedMessage, false);
            dispatch({ type: 'ADD_MESSAGE', payload: message });
            
            await checkForInterrupts(message, agent.name);
          }
        }
      } else {
        // Ask all agents
        const activeAgents = Array.from(gameState.agents.values()).filter(a => !a.isEliminated);
        for (const agent of activeAgents) {
          const responses = await fetchMultipleAgentResponses(
            [{ baseUrl: agent.apiBaseUrl, name: agent.name }],
            gameState
          );
          
          const response = validateAgentResponse(
            responses.get(agent.name) || new Error('No response'),
            agent.name
          );
          
          if (response.message.trim()) {
            const truncatedMessage = truncateAgentMessage(agent, response.message, false);
            const message = createMessage(agent.name, truncatedMessage, false);
            dispatch({ type: 'ADD_MESSAGE', payload: message });
            
            await checkForInterrupts(message, agent.name);
          }
        }
      }
    } catch (error) {
      console.error('Error processing question:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleEliminate = (agentName: string) => {
    dispatch({ type: 'ELIMINATE_AGENT', payload: { agentName } });
    
    const message = createMessage('Judge', `${agentName} has been eliminated from the game.`, false);
    dispatch({ type: 'ADD_MESSAGE', payload: message });
    
    // Check if game should end
    const endCheck = shouldGameEnd(gameState.agents);
    if (endCheck.shouldEnd && endCheck.winner) {
      setTimeout(() => {
        dispatch({ type: 'DECLARE_WINNER', payload: { agentName: endCheck.winner! } });
      }, 1000);
    }
  };

  const handleDeclareWinner = (agentName: string) => {
    dispatch({ type: 'DECLARE_WINNER', payload: { agentName } });
  };

  const currentSpeakerId = gameState.phase === 'opening_arguments' 
    ? gameState.openingOrder[gameState.currentOpeningArguer]
    : undefined;

  if (isProcessing && processingMessage) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <LoadingSpinner message={processingMessage} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 p-4">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-4xl font-bold text-white mb-6 text-center">
          ⚔️ Battle Arena
        </h1>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Agents Status */}
          <div className="space-y-4">
            <h2 className="text-2xl font-semibold text-white">Agents</h2>
            {Array.from(gameState.agents.values()).map((agent) => (
              <AgentStatus
                key={agent.id}
                agent={agent}
                isCurrentSpeaker={agent.id === currentSpeakerId}
              />
            ))}
          </div>
          
          {/* Center: Messages */}
          <div className="lg:col-span-2 space-y-6">
            <div className="card">
              <h2 className="text-2xl font-semibold text-white mb-4">Messages</h2>
              <MessageFeed messages={gameState.messages} />
            </div>
            
            {/* Judge Panel (only show in judge_action phase) */}
            {gameState.phase === 'judge_action' && (
              <JudgePanel
                onAskQuestion={handleAskQuestion}
                onEliminate={handleEliminate}
                onDeclareWinner={handleDeclareWinner}
                isProcessing={isProcessing}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}


import React, { createContext, useContext, useReducer, ReactNode } from 'react';
import { Agent, GameState, GamePhase, Message, WORD_LIMITS } from '../types/game';
import { generateId, shuffleArray } from '../utils/validators';

// Action types
type GameAction =
  | { type: 'ADD_AGENT'; payload: { url: string } }
  | { type: 'REMOVE_AGENT'; payload: { id: string } }
  | { type: 'START_GAME' }
  | { type: 'SET_PHASE'; payload: GamePhase }
  | { type: 'OBJECTS_PICKED'; payload: Map<string, { object: string; name: string }> }
  | { type: 'ADD_MESSAGE'; payload: Message }
  | { type: 'UPDATE_LAST_MESSAGE'; payload: { text: string; wasInterrupted: boolean } }
  | { type: 'ELIMINATE_AGENT'; payload: { agentName: string } }
  | { type: 'DECLARE_WINNER'; payload: { agentName: string } }
  | { type: 'NEXT_SPEAKER' }
  | { type: 'INCREMENT_TIMEOUT'; payload: { agentId: string } }
  | { type: 'RESET_GAME' };

interface GameContextType {
  gameState: GameState;
  dispatch: React.Dispatch<GameAction>;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

// Initial state
const initialState: GameState = {
  agents: new Map(),
  messages: [],
  openingOrder: [],
  currentOpeningArguer: 0,
  phase: 'setup',
  startedAt: new Date()
};

// Reducer
function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'ADD_AGENT': {
      const newAgent: Agent = {
        id: generateId(),
        name: `Agent ${state.agents.size + 1}`,
        apiBaseUrl: action.payload.url,
        object: '',
        interruptsLeft: WORD_LIMITS.MAX_INTERRUPTS,
        bonusWords: 0,
        isEliminated: false,
        timeoutCount: 0
      };
      
      const newAgents = new Map(state.agents);
      newAgents.set(newAgent.id, newAgent);
      
      return {
        ...state,
        agents: newAgents
      };
    }
    
    case 'REMOVE_AGENT': {
      const newAgents = new Map(state.agents);
      newAgents.delete(action.payload.id);
      return {
        ...state,
        agents: newAgents
      };
    }
    
    case 'START_GAME': {
      return {
        ...state,
        phase: 'picking',
        startedAt: new Date()
      };
    }
    
    case 'SET_PHASE': {
      return {
        ...state,
        phase: action.payload
      };
    }
    
    case 'OBJECTS_PICKED': {
      const updatedAgents = new Map(state.agents);
      
      // Update each agent with their picked object and name
      action.payload.forEach((data, agentId) => {
        const agent = updatedAgents.get(agentId);
        if (agent) {
          agent.object = data.object;
          if (data.name) {
            agent.name = data.name;
          }
        }
      });
      
      // Create random opening order using agent IDs
      const agentIds = Array.from(updatedAgents.keys()).filter(
        id => !updatedAgents.get(id)?.isEliminated
      );
      const openingOrder = shuffleArray(agentIds);
      
      return {
        ...state,
        agents: updatedAgents,
        openingOrder,
        currentOpeningArguer: 0,
        phase: 'opening_arguments'
      };
    }
    
    case 'ADD_MESSAGE': {
      return {
        ...state,
        messages: [...state.messages, action.payload]
      };
    }
    
    case 'UPDATE_LAST_MESSAGE': {
      const messages = [...state.messages];
      if (messages.length > 0) {
        messages[messages.length - 1] = {
          ...messages[messages.length - 1],
          text: action.payload.text,
          wasInterrupted: action.payload.wasInterrupted
        };
      }
      return {
        ...state,
        messages
      };
    }
    
    case 'ELIMINATE_AGENT': {
      const updatedAgents = new Map(state.agents);
      const agent = Array.from(updatedAgents.values()).find(
        a => a.name === action.payload.agentName
      );
      
      if (agent) {
        agent.isEliminated = true;
      }
      
      return {
        ...state,
        agents: updatedAgents
      };
    }
    
    case 'DECLARE_WINNER': {
      return {
        ...state,
        winner: action.payload.agentName,
        phase: 'ended',
        endedAt: new Date()
      };
    }
    
    case 'NEXT_SPEAKER': {
      let nextIndex = state.currentOpeningArguer + 1;
      const updatedAgents = state.agents;
      
      // Skip eliminated agents
      while (
        nextIndex < state.openingOrder.length &&
        updatedAgents.get(state.openingOrder[nextIndex])?.isEliminated
      ) {
        nextIndex++;
      }
      
      // If we've gone through all agents, move to judge action phase
      if (nextIndex >= state.openingOrder.length) {
        return {
          ...state,
          phase: 'judge_action'
        };
      }
      
      return {
        ...state,
        currentOpeningArguer: nextIndex
      };
    }
    
    case 'INCREMENT_TIMEOUT': {
      const updatedAgents = new Map(state.agents);
      const agent = updatedAgents.get(action.payload.agentId);
      
      if (agent) {
        agent.timeoutCount++;
        
        // Auto-eliminate after 3 consecutive timeouts
        if (agent.timeoutCount >= 3) {
          agent.isEliminated = true;
        }
      }
      
      return {
        ...state,
        agents: updatedAgents
      };
    }
    
    case 'RESET_GAME': {
      return {
        ...initialState,
        startedAt: new Date()
      };
    }
    
    default:
      return state;
  }
}

// Provider component
export function GameProvider({ children }: { children: ReactNode }) {
  const [gameState, dispatch] = useReducer(gameReducer, initialState);
  
  return (
    <GameContext.Provider value={{ gameState, dispatch }}>
      {children}
    </GameContext.Provider>
  );
}

// Custom hook to use the game context
export function useGame() {
  const context = useContext(GameContext);
  if (context === undefined) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
}


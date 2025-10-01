import { GameState } from '../types/game';
import { AgentPickResponse, AgentRespondRequest, AgentRespondResponse } from '../types/agent';

const API_TIMEOUT = 60000; // 60 seconds

/**
 * Fetch an agent's object selection
 */
export async function fetchAgentPick(baseUrl: string): Promise<AgentPickResponse> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUT);
  
  try {
    const response = await fetch(`${baseUrl}/pick`, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'Accept': 'application/json',
      }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    return data as AgentPickResponse;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Request timeout');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Build the request payload for agent respond endpoint
 */
function buildRespondRequest(gameState: GameState, agentName: string): AgentRespondRequest {
  const agents = Array.from(gameState.agents.values()).map(agent => ({
    name: agent.name,
    object: agent.object,
    is_eliminated: agent.isEliminated
  }));
  
  const messages = gameState.messages.map(msg => ({
    speaker: msg.speaker,
    text: msg.text,
    timestamp: msg.timestamp.toISOString()
  }));
  
  return {
    game_state: {
      agents,
      messages,
      current_phase: gameState.phase,
      your_agent_name: agentName
    }
  };
}

/**
 * Fetch an agent's response during battle phase
 */
export async function fetchAgentResponse(
  baseUrl: string,
  gameState: GameState,
  agentName: string
): Promise<AgentRespondResponse> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUT);
  
  const request = buildRespondRequest(gameState, agentName);
  
  try {
    const response = await fetch(`${baseUrl}/respond`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(request),
      signal: controller.signal
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    
    // Validate response structure
    if (!data.choice || typeof data.message !== 'string') {
      throw new Error('Invalid response format');
    }
    
    return data as AgentRespondResponse;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Request timeout');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Fetch responses from multiple agents in parallel
 */
export async function fetchMultipleAgentResponses(
  agents: Array<{ baseUrl: string; name: string }>,
  gameState: GameState
): Promise<Map<string, AgentRespondResponse | Error>> {
  const responses = new Map<string, AgentRespondResponse | Error>();
  
  const promises = agents.map(async (agent) => {
    try {
      const response = await fetchAgentResponse(agent.baseUrl, gameState, agent.name);
      responses.set(agent.name, response);
    } catch (error) {
      responses.set(agent.name, error as Error);
    }
  });
  
  await Promise.all(promises);
  return responses;
}


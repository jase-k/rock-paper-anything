import { Agent, GameState, Message, WORD_LIMITS } from '../types/game';
import { AgentRespondResponse } from '../types/agent';
import { truncateToWordLimit, getWordLimitForAgent, countWords } from '../utils/wordUtils';
import { generateId } from '../utils/validators';

interface InterruptResult {
  shouldInterrupt: boolean;
  interruptingAgent?: string;
  truncatedMessage?: string;
  interruptMessage?: string;
}

/**
 * Process interrupt attempts from multiple agents
 */
export function processInterrupts(
  responses: Map<string, AgentRespondResponse>,
  agents: Map<string, Agent>,
  lastMessage: Message,
  lastSpeaker: string
): InterruptResult {
  // Filter valid interrupts (only agents with interrupts left)
  const interrupts = Array.from(responses.entries())
    .filter(([agentName, response]) => {
      const agent = agents.get(agentName);
      return (
        response.choice === 'interrupt' && 
        agent && 
        agent.interruptsLeft > 0 &&
        !agent.isEliminated
      );
    })
    .map(([agentName, response]) => ({
      agentName,
      location: response.interrupt_location,
      message: truncateToWordLimit(response.message, WORD_LIMITS.INTERRUPT)
    }))
    .sort((a, b) => a.location - b.location);
  
  if (interrupts.length === 0) {
    return { shouldInterrupt: false };
  }
  
  // Get the interrupt with the lowest word count
  const winningInterrupt = interrupts[0];
  const words = lastMessage.text.split(/\s+/).filter(word => word.length > 0);
  const truncatedMessage = words.slice(0, winningInterrupt.location).join(' ');
  
  // Update agent states
  const interruptingAgent = agents.get(winningInterrupt.agentName);
  const interruptedAgent = agents.get(lastSpeaker);
  
  if (interruptingAgent) {
    interruptingAgent.interruptsLeft--;
  }
  
  if (interruptedAgent) {
    interruptedAgent.bonusWords += WORD_LIMITS.INTERRUPT_BONUS;
  }
  
  return {
    shouldInterrupt: true,
    interruptingAgent: winningInterrupt.agentName,
    truncatedMessage,
    interruptMessage: winningInterrupt.message
  };
}

/**
 * Create a new message object
 */
export function createMessage(
  speaker: string,
  text: string,
  wasInterrupted: boolean = false
): Message {
  return {
    id: generateId(),
    speaker,
    text,
    timestamp: new Date(),
    wasInterrupted,
    wordCount: countWords(text)
  };
}

/**
 * Truncate a message to the appropriate word limit for the agent
 */
export function truncateAgentMessage(
  agent: Agent,
  message: string,
  isInterrupt: boolean
): string {
  const wordLimit = getWordLimitForAgent(agent.bonusWords, isInterrupt);
  const truncated = truncateToWordLimit(message, wordLimit);
  
  // If this is an argument (not interrupt), consume bonus words
  if (!isInterrupt) {
    agent.bonusWords = 0;
  }
  
  return truncated;
}

/**
 * Get active (non-eliminated) agents
 */
export function getActiveAgents(agents: Map<string, Agent>): Agent[] {
  return Array.from(agents.values()).filter(agent => !agent.isEliminated);
}

/**
 * Check if game should end (0 or 1 agents left)
 */
export function shouldGameEnd(agents: Map<string, Agent>): { shouldEnd: boolean; winner?: string } {
  const activeAgents = getActiveAgents(agents);
  
  if (activeAgents.length === 0) {
    return { shouldEnd: true, winner: 'No Winner (All Eliminated)' };
  }
  
  if (activeAgents.length === 1) {
    return { shouldEnd: true, winner: activeAgents[0].name };
  }
  
  return { shouldEnd: false };
}

/**
 * Validate agent response and handle errors
 */
export function validateAgentResponse(
  response: AgentRespondResponse | Error,
  agentName: string
): AgentRespondResponse {
  if (response instanceof Error) {
    // Return a default "nothing" response for errors
    return {
      choice: 'nothing',
      message: '',
      interrupt_location: 0
    };
  }
  
  // Validate the response structure
  if (!response.choice) {
    return {
      choice: 'nothing',
      message: '',
      interrupt_location: 0
    };
  }
  
  return response;
}


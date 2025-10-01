import { ResponseChoice } from './game';

export interface AgentPickResponse {
  object: string;
  agent_name?: string;  // Optional, will auto-assign if not provided
}

export interface AgentRespondRequest {
  game_state: {
    agents: Array<{
      name: string;
      object: string;
      is_eliminated: boolean;
    }>;
    messages: Array<{
      speaker: string;
      text: string;
      timestamp: string;
    }>;
    current_phase: string;
    your_agent_name: string;
  };
}

export interface AgentRespondResponse {
  choice: ResponseChoice;
  message: string;
  interrupt_location: number;
}


export type GamePhase = 
  | 'setup' 
  | 'picking' 
  | 'opening_arguments' 
  | 'judge_action' 
  | 'ended';

export type ResponseChoice = 'nothing' | 'interrupt' | 'argument';

export interface Agent {
  id: string;
  name: string;
  apiBaseUrl: string;
  object: string;
  interruptsLeft: number;  // Starts at 2
  bonusWords: number;      // +50 each time interrupted
  isEliminated: boolean;
  timeoutCount: number;    // Track consecutive timeouts
}

export interface Message {
  id: string;
  speaker: string;
  text: string;
  timestamp: Date;
  wasInterrupted: boolean;
  wordCount: number;
}

export interface GameState {
  id?: number;
  agents: Map<string, Agent>;
  messages: Message[];
  openingOrder: string[];
  currentOpeningArguer: number;
  phase: GamePhase;
  winner?: string;
  startedAt: Date;
  endedAt?: Date;
}

// Word limits constants
export const WORD_LIMITS = {
  ARGUMENT: 250,
  INTERRUPT: 100,
  INTERRUPT_BONUS: 50,
  MAX_INTERRUPTS: 2
} as const;


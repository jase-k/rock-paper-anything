# Rock Paper Anything - Implementation Plan

## Technology Stack

### Frontend
- **React 18** with TypeScript
- **State Management**: React Context + useReducer (or Zustand for simplicity)
- **Styling**: Tailwind CSS for modern UI
- **Routing**: React Router
- **HTTP Client**: Axios or Fetch API

### Backend/Storage
- **SQLite**: better-sqlite3 (Node.js) or sql.js (browser-based)
- **API Communication**: REST with timeout handling

### Development Tools
- **Build Tool**: Vite
- **Package Manager**: npm or yarn
- **Linting**: ESLint + Prettier

---

## Project Structure

```
RockPaperAnything/
├── src/
│   ├── components/
│   │   ├── GameSetup/
│   │   │   ├── AgentURLInput.tsx
│   │   │   ├── AgentList.tsx
│   │   │   └── index.tsx
│   │   ├── BattleArena/
│   │   │   ├── MessageFeed.tsx
│   │   │   ├── AgentStatus.tsx
│   │   │   ├── CurrentSpeaker.tsx
│   │   │   └── index.tsx
│   │   ├── JudgePanel/
│   │   │   ├── QuestionInput.tsx
│   │   │   ├── ActionButtons.tsx
│   │   │   ├── AgentSelector.tsx
│   │   │   └── index.tsx
│   │   ├── Results/
│   │   │   ├── WinnerDisplay.tsx
│   │   │   ├── Transcript.tsx
│   │   │   └── index.tsx
│   │   └── common/
│   │       ├── LoadingSpinner.tsx
│   │       └── ErrorBoundary.tsx
│   ├── hooks/
│   │   ├── useGameState.ts
│   │   ├── useAgentAPI.ts
│   │   └── useDatabase.ts
│   ├── services/
│   │   ├── agentAPI.ts
│   │   ├── gameLogic.ts
│   │   └── database.ts
│   ├── types/
│   │   ├── game.ts
│   │   ├── agent.ts
│   │   └── api.ts
│   ├── context/
│   │   └── GameContext.tsx
│   ├── utils/
│   │   ├── interruptHandler.ts
│   │   └── validators.ts
│   ├── App.tsx
│   └── main.tsx
├── db/
│   └── schema.sql
├── public/
├── package.json
├── tsconfig.json
├── vite.config.ts
└── tailwind.config.js
```

---

## Core Type Definitions

### game.ts
```typescript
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
}

// Word limits
export const WORD_LIMITS = {
  ARGUMENT: 250,
  INTERRUPT: 100,
  INTERRUPT_BONUS: 50,
  MAX_INTERRUPTS: 2
};

export interface Message {
  id: string;
  speaker: string;
  text: string;
  timestamp: Date;
  wasInterrupted: boolean;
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
```

### agent.ts
```typescript
export interface AgentPickResponse {
  object: string;
  agent_name: string;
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
```

---

## Key Implementation Details

### 1. Agent API Service (agentAPI.ts)

```typescript
const API_TIMEOUT = 60000; // 60 seconds

export async function fetchAgentPick(baseUrl: string): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUT);
  
  try {
    const response = await fetch(`${baseUrl}/pick`, {
      method: 'GET',
      signal: controller.signal
    });
    const data = await response.json();
    return data.object;
  } finally {
    clearTimeout(timeout);
  }
}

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
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: controller.signal
    });
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}
```

### 2. Interrupt Handling Logic (gameLogic.ts)

```typescript
export function truncateToWordLimit(text: string, limit: number): string {
  const words = text.split(/\s+/);
  if (words.length <= limit) return text;
  return words.slice(0, limit).join(' ');
}

export function processInterrupts(
  responses: Map<string, AgentRespondResponse>,
  agents: Map<string, Agent>,
  lastMessage: Message,
  lastSpeaker: string
): {
  shouldInterrupt: boolean;
  interruptingAgent?: string;
  truncatedMessage?: string;
  interruptMessage?: string;
} {
  // Filter interrupts (only agents with interrupts left)
  const interrupts = Array.from(responses.entries())
    .filter(([agentName, response]) => {
      const agent = agents.get(agentName);
      return response.choice === 'interrupt' && 
             agent && 
             agent.interruptsLeft > 0;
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
  
  const winningInterrupt = interrupts[0];
  const words = lastMessage.text.split(/\s+/);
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

export function getWordLimitForAgent(agent: Agent, isInterrupt: boolean): number {
  if (isInterrupt) {
    return WORD_LIMITS.INTERRUPT;
  }
  return WORD_LIMITS.ARGUMENT + agent.bonusWords;
}
```

### 3. Game State Management (GameContext.tsx)

```typescript
type GameAction =
  | { type: 'ADD_AGENT'; payload: { url: string } }
  | { type: 'START_GAME' }
  | { type: 'OBJECTS_PICKED'; payload: Map<string, string> }
  | { type: 'ADD_MESSAGE'; payload: Message }
  | { type: 'INTERRUPT'; payload: { agent: string; message: string; truncatedAt: number } }
  | { type: 'ELIMINATE_AGENT'; payload: { agentName: string } }
  | { type: 'DECLARE_WINNER'; payload: { agentName: string } }
  | { type: 'NEXT_SPEAKER' };

function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'ADD_AGENT':
      // Implementation
    case 'START_GAME':
      // Implementation
    // ... other cases
  }
}
```

### 4. Database Service (database.ts)

For browser-based SQLite using sql.js:

```typescript
import initSqlJs from 'sql.js';

let db: Database | null = null;

export async function initDatabase() {
  const SQL = await initSqlJs({
    locateFile: file => `https://sql.js.org/dist/${file}`
  });
  
  db = new SQL.Database();
  
  // Create tables
  db.run(`
    CREATE TABLE IF NOT EXISTS games (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      ended_at TIMESTAMP,
      winner_name TEXT,
      winner_url TEXT,
      game_state_json TEXT
    );
  `);
  
  // More table creation...
}

export async function saveGame(gameState: GameState) {
  // Implementation
}

export async function getGameHistory() {
  // Implementation
}
```

---

## Development Workflow

### Step 1: Initialize Project
```bash
npm create vite@latest . -- --template react-ts
npm install
npm install tailwindcss postcss autoprefixer
npm install sql.js
npm install react-router-dom
```

### Step 2: Setup Database
- Create database schema
- Initialize sql.js
- Create migration system

### Step 3: Build Core Game Logic
- Implement game state reducer
- Create agent API service
- Build interrupt handling

### Step 4: Create UI Components
- Setup screen (agent management)
- Battle arena (message display)
- Judge panel (actions)
- Results screen

### Step 5: Integration
- Connect UI to game logic
- Wire up API calls
- Implement database persistence

### Step 6: Testing & Polish
- Test with mock agents
- Handle edge cases
- Add loading/error states
- Style with Tailwind

---

## Critical Edge Cases to Handle

1. **Agent Timeout**: What happens if agent doesn't respond in 60s?
   - Skip their turn or eliminate them
   
2. **Invalid Object Selection**: Agent picks "God" or "scissors"
   - Reject and ask for re-pick, or auto-eliminate

3. **Malformed API Response**: Agent returns invalid JSON
   - Treat as "nothing" choice or eliminate

4. **All Agents Interrupt**: Multiple agents want to interrupt at same word
   - First registered agent wins (or random tiebreaker)

5. **Infinite Interrupt Loop**: Agents keep interrupting each other
   - Limit interrupts per agent to 2 (track interruptsLeft)

6. **Word Limit Violations**: Agent sends message exceeding word limits
   - Arguments: Truncate to 250 words (or 250 + bonusWords)
   - Interruptions: Truncate to 100 words

7. **No Agents Respond**: All agents timeout or return "nothing"
   - Judge takes control

8. **Agent Eliminated During Their Turn**: 
   - Skip to next agent

9. **Database Persistence Failure**:
   - Keep game state in memory, retry save

---

## UI/UX Flow Diagram

```
[Game Setup Screen]
    ↓
[Add Agent URLs] → Validate URLs
    ↓
[Start Game Button]
    ↓
[Loading: Fetching Objects] (Parallel API calls)
    ↓
[Battle Arena Initialized]
    ↓
┌─────────────────────────┐
│ Opening Arguments Phase │
└─────────────────────────┘
    ↓
Agent speaks → Send to all → Check interrupts
    ↓                              ↓
    No                            Yes
    ↓                              ↓
Next agent                   Process interrupt → Loop
    ↓
All agents finished
    ↓
┌─────────────────────────┐
│  Judge Action Phase     │
└─────────────────────────┘
    ↓
[Ask Question] → Agents respond → Check interrupts
[Eliminate Agent] → Update state
[Declare Winner] → End game
    ↓
[Results Screen]
    ↓
[Reveal Agent URLs]
    ↓
[Save to Database]
    ↓
[Play Again?]
```

---

## Success Criteria

✅ Can add multiple AI agents via URL
✅ Can fetch objects from all agents
✅ Validates forbidden objects
✅ Opens arguments in order
✅ Handles interrupts correctly (lowest word count wins)
✅ Judge can ask questions to one or all agents
✅ Judge can eliminate agents
✅ Judge can declare winner
✅ Game state persists to SQLite
✅ Agent URLs revealed only at end
✅ Full message transcript saved
✅ Beautiful, modern UI with good UX
✅ Proper error handling and loading states
✅ 60-second timeout enforced
✅ Interrupt limit (2 per agent) enforced
✅ Word limits enforced (250 for arguments, 100 for interrupts)
✅ Bonus words (+50) granted when agent is interrupted
✅ Word limit display shown to judge in UI

---

## Next Steps

1. Review and approve this plan
2. Initialize React + TypeScript project
3. Set up basic routing and project structure
4. Implement core types and interfaces
5. Build game logic service layer
6. Create UI components
7. Integrate and test


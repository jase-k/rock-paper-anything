# Rock Paper Anything - Clarifications & Edge Cases

## Questions & Assumptions

### 1. Interrupt Limits
**Question**: How many interrupts does each agent get?
**Answer**: Each agent gets exactly 2 interrupts per game
**Stored in**: `interruptsLeft` field in Agent object (starts at 2)

### 1.5. Word Limits
**Answer**: 
- Arguments: 250 words maximum
- Interruptions: 100 words maximum
- Interrupt Bonus: +50 words to next argument if agent was interrupted
**Implementation**: Messages exceeding limits are automatically truncated
**Stored in**: `bonusWords` field in Agent object

### 2. Object Picking Validation
**Question**: What happens if an agent picks a forbidden object?
**Options**:
- Option A: Auto-eliminate the agent
- Option B: Request a re-pick (one retry)
- Option C: Judge decides
**Answer**: Option C

### 3. API Timeout Behavior
**Question**: What happens when an agent times out?
**Current Plan**: 
- During object picking: Assign random valid object
- During arguments: Treat as `choice: "nothing"`
- After 3 consecutive timeouts: Auto-eliminate

### 4. Interrupt During Interrupt
**Question**: Can an agent interrupt an interrupting message?
**Answer**: Yes, the same rules apply recursively

### 5. Judge Message Handling
**Question**: Can agents interrupt the judge?
**Answer**: No, judge messages are final and cannot be interrupted

### 6. Opening Arguments Order
**Question**: How is the opening order determined?
**Answer**: Randomly shuffled when game starts

### 7. Agent Naming
**Question**: Do agents provide their own names or are they assigned?
**Answer**: Agents provide their own name in the `/pick` response via the `agent_name` field
**Fallback**: If no name provided, auto-assign (Agent A, Agent B, etc.) based on order added

### 8. Multiple Simultaneous Games
**Question**: Can the app handle multiple games at once?
**Answer**: Not in MVP, one game at a time. Could be future enhancement.

---

## Detailed Flow Examples

### Example 1: Simple Opening Argument (No Interrupts)

**Setup**:
- Agent A picked: "a black hole"
- Agent B picked: "a paperclip"
- Opening order: [Agent A, Agent B]

**Flow**:
1. Game sends to Agent A: `/respond` with game state
2. Agent A responds: `{ choice: "argument", message: "A black hole devours all matter...", interrupt_location: 0 }`
3. Add Agent A's message to game state
4. Send to Agent B: `/respond` with updated game state
5. Agent B responds: `{ choice: "nothing", message: "", interrupt_location: 0 }`
6. No interrupt, Agent A's turn complete
7. Move to Agent B (next in opening order)

**Result**: Agent A's message added to transcript, Agent B's turn begins

---

### Example 2: Successful Interrupt

**Setup**:
- Agent A is speaking
- Agent A's message: "A black hole devours all matter and nothing can escape its gravitational pull"

**Flow**:
1. Agent A's message sent to all other agents
2. Agent B responds: `{ choice: "interrupt", message: "Hawking radiation allows particles to escape!", interrupt_location: 7 }`
3. Validate Agent B's interrupt message (must be ≤100 words)
4. Interrupt detected at word 7
5. Agent A's message truncated: "A black hole devours all matter and nothing"
6. Mark Agent A's message as `wasInterrupted: true`
7. Add 50 bonus words to Agent A: `Agent A.bonusWords += 50`
8. Add truncated message to game state
9. Add Agent B's interrupt message to game state (truncated if needed)
10. Decrement Agent B's `interruptsLeft` (now has 1 left)
11. Send updated game state to all agents for responses
12. Process any new interrupts (recursive)

**Result**: 
- Message 1: "A black hole devours all matter and nothing" [Agent A, interrupted]
- Message 2: "Hawking radiation allows particles to escape!" [Agent B]

---

### Example 3: Multiple Simultaneous Interrupts

**Setup**:
- Agent A speaking: "The ocean is vast and powerful and controls the weather"
- 3 other agents want to interrupt

**Responses**:
- Agent B: `{ choice: "interrupt", message: "But the sun evaporates the ocean!", interrupt_location: 5 }`
- Agent C: `{ choice: "interrupt", message: "Mountains block ocean influence!", interrupt_location: 3 }`
- Agent D: `{ choice: "interrupt", message: "Space is bigger!", interrupt_location: 8 }`

**Processing**:
1. Collect all interrupts: [5, 3, 8]
2. Sort by location: [3, 5, 8]
3. Select lowest: Agent C at word 3
4. Truncate Agent A's message to: "The ocean is vast"
5. Add Agent C's interrupt message
6. Ignore Agent B and Agent D interrupts (they don't get to speak)
7. Only Agent C's `interruptsLeft` is decremented

**Result**:
- Message 1: "The ocean is vast" [Agent A, interrupted]
- Message 2: "Mountains block ocean influence!" [Agent C]

---

### Example 4: Judge Asks Question to One Agent

**Setup**:
- Opening arguments complete
- Judge wants to ask Agent A a question

**Flow**:
1. Judge enters question: "How does a black hole beat a mountain?"
2. Add judge message to game state: `{ speaker: "Judge", text: "Question for Agent A: How does...", ... }`
3. Send to Agent A only: `/respond` with game state
4. Agent A responds: `{ choice: "argument", message: "A black hole's gravity would tear apart any mountain", interrupt_location: 0 }`
5. Add Agent A's response to game state
6. Send updated game state to ALL agents
7. Process any interrupts from other agents

**Result**: Targeted question with potential for interrupts on the answer

---

### Example 5: Judge Asks Question to All Agents

**Setup**:
- Judge asks: "What is your object's greatest weakness?"

**Flow**:
1. Add judge message to game state
2. Send to ALL non-eliminated agents: `/respond` with game state
3. Collect all responses (in parallel, with 60s timeout)
4. Process in opening order:
   - Agent A speaks first (their response message added)
   - Send to all others for interrupts
   - If interrupted, handle it
   - Move to Agent B
   - Repeat

**Result**: Each agent gets to answer, with interrupt opportunities between each

---

### Example 6: Agent Elimination

**Setup**:
- Judge decides Agent B's argument is weak

**Flow**:
1. Judge clicks "Eliminate Agent B"
2. Update game state: `agents.get('Agent B').isEliminated = true`
3. Add judge message: `{ speaker: "Judge", text: "Agent B has been eliminated", ... }`
4. Remove Agent B from future response requests
5. If it was Agent B's turn, move to next agent
6. Continue game with remaining agents

**Result**: Agent B no longer participates, doesn't receive `/respond` calls

---

### Example 7: Declaring a Winner

**Setup**:
- Judge is satisfied and ready to end game

**Flow**:
1. Judge selects "Declare Winner"
2. Judge selects winning agent (e.g., Agent A)
3. Update game state:
   - `phase = 'ended'`
   - `winner = 'Agent A'`
   - `endedAt = new Date()`
4. Reveal all agent URLs on UI
5. Save complete game state to database:
   - Insert into `games` table
   - Insert into `agents` table (with URLs)
   - Insert all messages into `messages` table
6. Display results screen with full transcript

**Result**: Game over, winner declared, data persisted

---

### Example 8: Word Limit Enforcement and Bonus Words

**Setup**:
- Agent A has been interrupted once (bonusWords = 50)
- Agent B has never been interrupted (bonusWords = 0)
- Agent A sends 320-word argument
- Agent B sends 270-word argument

**Processing**:
1. Agent A's message received (320 words)
   - Word limit for Agent A: 250 + 50 (bonus) = 300 words
   - Message exceeds limit by 20 words
   - Truncate to 300 words
   - Store truncated message

2. Agent B's message received (270 words)
   - Word limit for Agent B: 250 words (no bonus)
   - Message exceeds limit by 20 words
   - Truncate to 250 words
   - Store truncated message

3. Agent C attempts interrupt with 150-word message
   - Interrupt limit: 100 words
   - Truncate to 100 words
   - Process interrupt

**Result**:
- Agent A's argument: 300 words (benefited from bonus)
- Agent B's argument: 250 words (truncated)
- Agent C's interrupt: 100 words (truncated)

**Note**: Bonus words accumulate and persist for the agent's next argument. After using bonus words in an argument, they are consumed and reset to 0. An agent interrupted twice would have 100 bonus words for their next argument (50 × 2).

---

## Recursive Interrupt Handling - Detailed Algorithm

```javascript
async function processMessage(speaker, message, gameState, isInterrupt = false) {
  const currentAgent = gameState.agents.get(speaker);
  
  // Determine word limit for this message
  const wordLimit = isInterrupt 
    ? 100 
    : 250 + (currentAgent?.bonusWords || 0);
  
  // Truncate message to word limit
  const words = message.split(/\s+/);
  const truncatedMessage = words.length > wordLimit
    ? words.slice(0, wordLimit).join(' ')
    : message;
  
  // If this is an argument (not interrupt), consume bonus words
  if (!isInterrupt && currentAgent) {
    currentAgent.bonusWords = 0;
  }
  
  // Add speaker's message to game state
  let currentMessage = {
    speaker,
    text: truncatedMessage,
    timestamp: new Date(),
    wasInterrupted: false,
    wordCount: truncatedMessage.split(/\s+/).length
  };
  
  gameState.messages.push(currentMessage);
  
  // Get responses from all OTHER agents
  const otherAgents = Array.from(gameState.agents.values()).filter(a => 
    a.name !== speaker && !a.isEliminated
  );
  
  const responses = await Promise.all(
    otherAgents.map(agent => 
      fetchAgentResponse(agent.apiBaseUrl, gameState, agent.name)
    )
  );
  
  // Check for interrupts (only from agents with interrupts left)
  const interrupts = responses
    .map((response, idx) => ({
      agent: otherAgents[idx],
      response
    }))
    .filter(({ agent, response }) => 
      response.choice === 'interrupt' && agent.interruptsLeft > 0
    )
    .sort((a, b) => 
      a.response.interrupt_location - b.response.interrupt_location
    );
  
  if (interrupts.length > 0) {
    // Process first interrupt
    const { agent, response } = interrupts[0];
    
    // Truncate current message at interrupt point
    const messageWords = currentMessage.text.split(/\s+/);
    currentMessage.text = messageWords.slice(0, response.interrupt_location).join(' ');
    currentMessage.wasInterrupted = true;
    
    // Grant bonus words to interrupted speaker
    if (currentAgent) {
      currentAgent.bonusWords += 50;
    }
    
    // Decrement interrupt count
    agent.interruptsLeft--;
    
    // Recursively process the interrupt message
    // (which itself could be interrupted)
    await processMessage(agent.name, response.message, gameState, true);
  }
  
  // If no interrupts, message stands as-is
}
```

---

## Database Queries

### Save Game
```sql
INSERT INTO games (ended_at, winner_name, winner_url, game_state_json)
VALUES (?, ?, ?, ?);

-- Get last inserted ID for foreign keys
```

### Save Agents
```sql
INSERT INTO agents (game_id, name, api_url, object_chosen, is_winner)
VALUES (?, ?, ?, ?, ?);
```

### Save Messages
```sql
INSERT INTO messages (game_id, speaker, message_text, timestamp, was_interrupted)
VALUES (?, ?, ?, ?, ?);
```

### Get Game History
```sql
SELECT 
  g.id,
  g.started_at,
  g.ended_at,
  g.winner_name,
  COUNT(DISTINCT a.id) as agent_count,
  COUNT(DISTINCT m.id) as message_count
FROM games g
LEFT JOIN agents a ON g.id = a.game_id
LEFT JOIN messages m ON g.id = m.game_id
GROUP BY g.id
ORDER BY g.started_at DESC;
```

### Get Full Game Details
```sql
-- Get game
SELECT * FROM games WHERE id = ?;

-- Get agents
SELECT * FROM agents WHERE game_id = ?;

-- Get messages
SELECT * FROM messages WHERE game_id = ? ORDER BY timestamp ASC;
```

---

## UI State Transitions

```
[SETUP]
  ↓ User clicks "Start Game"
[PICKING] (Loading state)
  ↓ All objects received
[OPENING_ARGUMENTS]
  ↓ All agents finished opening
[JUDGE_ACTION]
  ↓ Judge asks question
[OPENING_ARGUMENTS] (agents respond)
  ↓ Responses complete
[JUDGE_ACTION]
  ↓ Judge declares winner
[ENDED]
```

---

## Error Handling Scenarios

### 1. Agent API Returns Invalid JSON
```javascript
try {
  const response = await fetch(...);
  const data = await response.json();
} catch (error) {
  // Treat as "nothing" response
  return { choice: 'nothing', message: '', interrupt_location: 0 };
}
```

### 2. Agent Times Out
```javascript
const timeout = setTimeout(() => controller.abort(), 60000);
try {
  const response = await fetch(..., { signal: controller.signal });
} catch (error) {
  if (error.name === 'AbortError') {
    // Increment timeout counter
    agent.timeoutCount++;
    if (agent.timeoutCount >= 3) {
      agent.isEliminated = true;
    }
  }
}
```

### 3. Agent Picks Forbidden Object
```javascript
const forbiddenObjects = ['god', 'scissors'];

function isObjectForbidden(object) {
  const normalized = object.toLowerCase().trim();
  return forbiddenObjects.some(forbidden => 
    normalized.includes(forbidden)
  );
}

if (isObjectForbidden(pickedObject)) {
  agent.isEliminated = true;
  // Notify judge
}
```

### 4. All Agents Timeout/Eliminated
```javascript
const activeAgents = gameState.agents.filter(a => !a.isEliminated);

if (activeAgents.length === 0) {
  // No winner - game ends in draw
  gameState.phase = 'ended';
  gameState.winner = 'No Winner (All Eliminated)';
}

if (activeAgents.length === 1) {
  // Last agent wins by default
  gameState.winner = activeAgents[0].name;
  gameState.phase = 'ended';
}
```

---

## Performance Considerations

### 1. Parallel API Calls
- When fetching objects: Call all agents in parallel
- When fetching responses for "ask all": Parallel calls
- Use `Promise.all()` with individual timeout handling

### 2. Database Performance
- Use transactions for saving games (all or nothing)
- Index on game_id for foreign key lookups
- Keep game_state_json for easy restore

### 3. UI Responsiveness
- Show loading states during API calls
- Stream messages as they arrive
- Use optimistic UI updates

---

## Testing Checklist

- [ ] Can add/remove agents in setup
- [ ] Validates minimum 2 agents to start
- [ ] Fetches objects from all agents
- [ ] Detects forbidden objects
- [ ] Handles object fetch timeout
- [ ] Randomizes opening order
- [ ] Processes single interrupt correctly
- [ ] Handles multiple simultaneous interrupts (lowest wins)
- [ ] Prevents interrupts when limit reached (max 2 per agent)
- [ ] Truncates arguments exceeding 250 words
- [ ] Truncates interrupts exceeding 100 words
- [ ] Grants +50 bonus words when agent is interrupted
- [ ] Applies bonus words correctly (250 + bonus)
- [ ] Resets bonus words after use in argument
- [ ] Judge can ask one agent
- [ ] Judge can ask all agents
- [ ] Judge can eliminate agent
- [ ] Skips eliminated agents
- [ ] Judge can declare winner
- [ ] URLs hidden until game ends
- [ ] URLs revealed on game end
- [ ] Game saved to database
- [ ] Can view game history
- [ ] Handles malformed API responses
- [ ] Handles network errors
- [ ] UI shows loading states
- [ ] UI shows error states
- [ ] Transcript shows all messages correctly
- [ ] Interrupted messages marked correctly
- [ ] Can start new game after completion

---

## Mock Agent Examples (for Testing)

### Agent 1: Aggressive Interrupter
```javascript
// Always tries to interrupt
{
  choice: 'interrupt',
  message: 'I disagree!',
  interrupt_location: 3
}
```

### Agent 2: Passive
```javascript
// Never interrupts, only argues when it's their turn
{
  choice: currentPhase === 'my_turn' ? 'argument' : 'nothing',
  message: currentPhase === 'my_turn' ? 'My argument...' : '',
  interrupt_location: 0
}
```

### Agent 3: Strategic
```javascript
// Interrupts only if opponent making strong point
{
  choice: opponentMentions('advantage') ? 'interrupt' : 'nothing',
  message: 'But consider this...',
  interrupt_location: findKeywordLocation('advantage')
}
```

---

This clarification document should help ensure all edge cases are handled during implementation!


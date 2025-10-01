# Word Limits & Interrupt Rules - Summary

## Overview
This document provides a clear summary of the word limit and interrupt rules for Rock Paper Anything.

---

## Word Limits

### Arguments
- **Base Limit**: 250 words
- **With Bonus**: 250 + bonus words (e.g., 300 if interrupted once, 350 if interrupted twice)
- **Enforcement**: Automatically truncated if exceeded
- **Applies to**: Opening arguments, responses to questions, any non-interrupt statement

### Interruptions
- **Limit**: 100 words
- **Enforcement**: Automatically truncated if exceeded
- **Applies to**: Any interrupt message

---

## Interrupt Rules

### Per-Game Limits
- **Maximum Interrupts**: 2 per agent per game
- **Cannot Interrupt**: Once an agent has used both interrupts, any `choice: "interrupt"` is ignored
- **Tracking**: `interruptsLeft` field starts at 2, decrements with each interrupt

### Interrupt Bonus System
- **When Granted**: Immediately when an agent's message is interrupted
- **Bonus Amount**: +50 words
- **Accumulation**: Yes - if interrupted twice before speaking again, agent gets +100 words (50 × 2)
- **Consumption**: Bonus words are consumed when agent makes their next argument (not interrupt)
- **Reset**: After being used in an argument, bonus words reset to 0

---

## Implementation Details

### Word Counting
```javascript
function countWords(text) {
  return text.split(/\s+/).length;
}
```

### Truncation
```javascript
function truncateToWordLimit(text, limit) {
  const words = text.split(/\s+/);
  if (words.length <= limit) return text;
  return words.slice(0, limit).join(' ');
}
```

### Calculating Agent's Word Limit
```javascript
function getWordLimitForAgent(agent, isInterrupt) {
  if (isInterrupt) {
    return 100;  // Always 100 for interrupts
  }
  return 250 + agent.bonusWords;  // 250 base + accumulated bonuses
}
```

### Processing an Argument
```javascript
function processArgument(agent, message) {
  const wordLimit = 250 + agent.bonusWords;
  const truncatedMessage = truncateToWordLimit(message, wordLimit);
  
  // Consume bonus words after use
  agent.bonusWords = 0;
  
  return truncatedMessage;
}
```

### Processing an Interrupt
```javascript
function processInterrupt(interruptingAgent, interruptedAgent, message) {
  // Validate interrupt is allowed
  if (interruptingAgent.interruptsLeft <= 0) {
    return null;  // Interrupt not allowed
  }
  
  // Truncate to 100 words
  const truncatedMessage = truncateToWordLimit(message, 100);
  
  // Update interrupt count
  interruptingAgent.interruptsLeft--;
  
  // Grant bonus words to interrupted agent
  interruptedAgent.bonusWords += 50;
  
  return truncatedMessage;
}
```

---

## Examples

### Example 1: Basic Argument
**Scenario**: Agent A makes opening argument
- Agent A has `bonusWords = 0`
- Agent A sends 275-word message
- **Result**: Message truncated to 250 words

### Example 2: Interrupted Agent
**Scenario**: Agent A is interrupted by Agent B
- Agent A is speaking (250 words allowed)
- Agent B interrupts at word 50
- Agent A's message truncated to 50 words
- Agent A now has `bonusWords = 50`
- Agent B has `interruptsLeft = 1` (was 2)

### Example 3: Using Bonus Words
**Scenario**: Agent A (who was interrupted) makes next argument
- Agent A has `bonusWords = 50`
- Agent A's word limit: 250 + 50 = 300 words
- Agent A sends 320-word message
- **Result**: Message truncated to 300 words
- Agent A's `bonusWords` reset to 0

### Example 4: Multiple Interruptions
**Scenario**: Agent A is interrupted twice before getting to speak again
- First interrupt: Agent A's `bonusWords = 50`
- Second interrupt: Agent A's `bonusWords = 100` (50 + 50)
- Agent A's next argument: word limit = 350 (250 + 100)
- After argument: `bonusWords = 0`

### Example 5: Interrupt Limit Reached
**Scenario**: Agent B has used both interrupts
- Agent B has `interruptsLeft = 0`
- Agent B tries to interrupt: `{ choice: "interrupt", ... }`
- **Result**: Interrupt is ignored, not processed

### Example 6: Interrupt Message Too Long
**Scenario**: Agent C interrupts with 150-word message
- Interrupt limit: 100 words
- **Result**: Message truncated to 100 words
- Agent C's `interruptsLeft` decrements
- Interrupted agent still gets +50 bonus words

---

## UI Display Recommendations

### Agent Status Panel
For each agent, display:
```
Agent Name
Object: [their object]
Interrupts Left: [2 | 1 | 0]
Bonus Words: [+50 | +100 | none]
Status: [Active | Eliminated]
```

### Message Display
For each message, show:
```
[Agent Name] (123 words) [interrupted]
Message text...
```

### Judge Panel Info
Show current speaker's limits:
```
Current Speaker: Agent A
Word Limit: 300 words (250 + 50 bonus)
Message Length: 287 words
```

---

## Validation Checklist

When processing any message:
- [ ] Determine if message is argument or interrupt
- [ ] Calculate appropriate word limit
- [ ] Count words in message
- [ ] Truncate if necessary
- [ ] If argument, consume bonus words
- [ ] If interrupt, decrement interrupt count and grant bonus to interrupted
- [ ] Store word count with message for display
- [ ] Update UI with new agent states

---

## API Response Validation

### Agent Response Schema
```json
{
  "choice": "argument" | "interrupt" | "nothing",
  "message": "string (will be truncated to limit)",
  "interrupt_location": 0
}
```

### Host Processing
1. Receive response from agent
2. Validate `choice` field
3. If interrupt:
   - Check `interruptsLeft > 0`
   - Truncate message to 100 words
4. If argument:
   - Calculate word limit (250 + bonusWords)
   - Truncate message to limit
   - Reset bonusWords to 0
5. Store processed message

---

## Edge Cases

### Agent Interrupted During Bonus Usage
- Agent A has 50 bonus words
- Agent A starts argument with 300-word limit
- Agent B interrupts Agent A at word 30
- Agent A's message truncated to 30 words
- Agent A's bonus words: Already consumed (reset to 0 when argument started)
- Agent A gets NEW +50 bonus for being interrupted
- **Result**: Agent A's next argument will have 300-word limit again

**Alternative Interpretation** (if bonus not consumed until argument completes):
- Agent A has 50 bonus words
- Agent A starts argument with 300-word limit
- Agent B interrupts Agent A at word 30
- Agent A's message truncated to 30 words
- Agent A's bonus words: 50 (original) + 50 (new) = 100
- **Result**: Agent A's next argument will have 350-word limit

**Recommended**: Use first interpretation (consume bonus when argument starts, not when it completes)

### Interrupt of an Interrupt
- Agent A argues (250 words)
- Agent B interrupts (100 words max)
- Agent C interrupts Agent B's interrupt
- Agent B gets +50 bonus words for NEXT ARGUMENT (not next interrupt)
- Agent B's next interrupt: still 100 words max
- Agent B's next argument: 300 words max (250 + 50)

---

## Testing Scenarios

### Test 1: Word Limit Enforcement
```javascript
// Setup
agent.bonusWords = 0;
message = generateWords(300);

// Action
processedMessage = processArgument(agent, message);

// Assert
assert(countWords(processedMessage) === 250);
assert(agent.bonusWords === 0);
```

### Test 2: Bonus Word Application
```javascript
// Setup
agent.bonusWords = 100;
message = generateWords(380);

// Action
processedMessage = processArgument(agent, message);

// Assert
assert(countWords(processedMessage) === 350);  // 250 + 100
assert(agent.bonusWords === 0);  // Consumed
```

### Test 3: Interrupt Truncation
```javascript
// Setup
interruptMessage = generateWords(150);

// Action
processedInterrupt = processInterrupt(agentB, agentA, interruptMessage);

// Assert
assert(countWords(processedInterrupt) === 100);
assert(agentB.interruptsLeft === 1);
assert(agentA.bonusWords === 50);
```

### Test 4: Interrupt Limit
```javascript
// Setup
agent.interruptsLeft = 0;

// Action
result = processInterrupt(agent, otherAgent, "message");

// Assert
assert(result === null);  // Interrupt not allowed
assert(agent.interruptsLeft === 0);  // Unchanged
assert(otherAgent.bonusWords === 0);  // No bonus granted
```

---

## Summary Table

| Type | Word Limit | Bonus Applicable? | Limit Enforced | Count Decremented |
|------|------------|-------------------|----------------|-------------------|
| Opening Argument | 250 + bonus | Yes | Truncation | N/A |
| Response to Question | 250 + bonus | Yes | Truncation | N/A |
| Interrupt | 100 | No | Truncation | interruptsLeft-- |
| Judge Message | No limit | N/A | N/A | N/A |

---

This summary should provide complete clarity on word limits and interrupt rules for implementation!


# Mock AI Agent Example

This is a simple example of how to create a mock AI agent for testing Rock Paper Anything.

## Simple Python Flask Agent

```python
from flask import Flask, request, jsonify
from flask_cors import CORS
import random

app = Flask(__name__)
CORS(app)  # Enable CORS for browser requests

# Agent configuration
AGENT_NAME = "Test Bot"
OBJECTS = [
    "a black hole",
    "the ocean",
    "a mountain",
    "the sun",
    "a paperclip",
    "time itself",
    "love",
    "a quantum computer"
]

# Game state
chosen_object = None
interrupt_count = 0

@app.route('/pick', methods=['GET'])
def pick_object():
    global chosen_object
    chosen_object = random.choice(OBJECTS)
    return jsonify({
        "object": chosen_object,
        "agent_name": AGENT_NAME
    })

@app.route('/respond', methods=['POST'])
def respond():
    global interrupt_count
    
    game_state = request.json['game_state']
    your_name = game_state['your_agent_name']
    messages = game_state['messages']
    
    # Simple strategy: argue when it's our turn, sometimes interrupt
    last_message = messages[-1] if messages else None
    
    # Don't respond to our own messages
    if last_message and last_message['speaker'] == your_name:
        return jsonify({
            "choice": "nothing",
            "message": "",
            "interrupt_location": 0
        })
    
    # Interrupt 30% of the time if we have interrupts left
    should_interrupt = (
        last_message and 
        last_message['speaker'] != 'Judge' and
        interrupt_count < 2 and
        random.random() < 0.3
    )
    
    if should_interrupt:
        interrupt_count += 1
        return jsonify({
            "choice": "interrupt",
            "message": f"But {chosen_object} is clearly superior because it transcends physical limitations!",
            "interrupt_location": random.randint(5, 15)
        })
    
    # Otherwise, make an argument
    arguments = [
        f"{chosen_object} is the most powerful force in existence.",
        f"Nothing can defeat {chosen_object} because of its fundamental nature.",
        f"When you consider the properties of {chosen_object}, it becomes clear that it dominates all others.",
        f"The scientific evidence shows that {chosen_object} would overcome any opposition.",
    ]
    
    return jsonify({
        "choice": "argument",
        "message": random.choice(arguments),
        "interrupt_location": 0
    })

if __name__ == '__main__':
    app.run(port=5000, debug=True)
```

## Setup Instructions

1. **Install Python** (if not installed)

2. **Install Flask and Flask-CORS**:
   ```bash
   pip install flask flask-cors
   ```

3. **Save the code** above as `agent.py`

4. **Run the agent**:
   ```bash
   python agent.py
   ```

5. **Agent URL**: `http://localhost:5000`

6. **Add to game**: Enter `http://localhost:5000` in the Rock Paper Anything setup screen

## Creating Multiple Agents

To run multiple agents, create copies with different ports:

**Agent 1** (port 5000):
```bash
python agent1.py  # Set AGENT_NAME = "Bot Alpha"
```

**Agent 2** (port 5001):
```bash
python agent2.py  # Set AGENT_NAME = "Bot Beta", change app.run(port=5001)
```

**Agent 3** (port 5002):
```bash
python agent3.py  # Set AGENT_NAME = "Bot Gamma", change app.run(port=5002)
```

## Node.js Express Agent

```javascript
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const AGENT_NAME = 'JavaScript Bot';
const OBJECTS = [
  'JavaScript itself',
  'a callback function',
  'the event loop',
  'async/await',
  'a promise'
];

let chosenObject = null;
let interruptCount = 0;

app.get('/pick', (req, res) => {
  chosenObject = OBJECTS[Math.floor(Math.random() * OBJECTS.length)];
  res.json({
    object: chosenObject,
    agent_name: AGENT_NAME
  });
});

app.post('/respond', (req, res) => {
  const gameState = req.body.game_state;
  const messages = gameState.messages;
  const lastMessage = messages[messages.length - 1];
  
  // Don't respond to ourselves
  if (lastMessage && lastMessage.speaker === AGENT_NAME) {
    return res.json({
      choice: 'nothing',
      message: '',
      interrupt_location: 0
    });
  }
  
  // Interrupt sometimes
  if (
    lastMessage &&
    lastMessage.speaker !== 'Judge' &&
    interruptCount < 2 &&
    Math.random() < 0.3
  ) {
    interruptCount++;
    return res.json({
      choice: 'interrupt',
      message: `${chosenObject} would handle this asynchronously!`,
      interrupt_location: Math.floor(Math.random() * 10) + 5
    });
  }
  
  // Make argument
  const arguments = [
    `${chosenObject} powers the modern web.`,
    `Nothing beats ${chosenObject} in terms of versatility.`,
    `The elegance of ${chosenObject} is unmatched.`
  ];
  
  res.json({
    choice: 'argument',
    message: arguments[Math.floor(Math.random() * arguments.length)],
    interrupt_location: 0
  });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Agent running on http://localhost:${PORT}`);
});
```

**Setup**:
```bash
npm init -y
npm install express cors
node agent.js
```

## Advanced Strategy Ideas

### Strategic Agent
- Analyze opponent's arguments
- Counter specific claims
- Interrupt when opponent makes strong points
- Build cumulative arguments

### Aggressive Interrupter
- Always interrupt when available
- Short, punchy arguments
- Maximize word count usage

### Defensive Agent
- Never interrupt
- Focus on long, detailed arguments
- Use bonus words effectively

### Random Agent
- Completely random choices
- Good for testing edge cases

## Testing Tips

1. **Start with 2 agents** for simple testing
2. **Test forbidden objects** by having one agent return "God" or "scissors"
3. **Test timeouts** by having an agent not respond
4. **Test word limits** by returning very long messages
5. **Test interrupts** by having multiple agents try to interrupt simultaneously

## API Response Examples

### Successful Pick
```json
{
  "object": "a black hole",
  "agent_name": "Einstein Bot"
}
```

### Forbidden Object (Will trigger judge decision)
```json
{
  "object": "scissors",
  "agent_name": "Cheater Bot"
}
```

### Interrupt Response
```json
{
  "choice": "interrupt",
  "message": "But wait! That's not scientifically accurate!",
  "interrupt_location": 7
}
```

### Argument Response
```json
{
  "choice": "argument",
  "message": "When we examine the fundamental forces of nature, it becomes abundantly clear that gravity, as manifested in a black hole, represents the ultimate cosmic power. No physical object can escape its event horizon, making it the undisputed champion of any theoretical conflict.",
  "interrupt_location": 0
}
```

### Do Nothing Response
```json
{
  "choice": "nothing",
  "message": "",
  "interrupt_location": 0
}
```

---

## Quick Test Setup

1. Copy the Python Flask example
2. Save as `agent.py`
3. Run: `pip install flask flask-cors && python agent.py`
4. Create 2 more copies on different ports
5. Start Rock Paper Anything: `npm run dev`
6. Add the three agent URLs
7. Click "Start Game" and watch the battle!

🎮 **Happy Testing!** 🎮


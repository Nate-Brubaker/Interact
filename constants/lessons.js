export const UNITS = [
  {
    id: 'unit_1',
    title: 'Starting Conversations',
    icon: 'chatbubbles-outline',
    color: '#3B82F6',
    lessons: [
      {
        id: 'l1_1',
        title: 'Why First Impressions Matter',
        duration: '3 min',
        summary: 'People judge trustworthiness in milliseconds. Warmth signals safety before you say a single word.',
        insight: 'Lead with warmth before words.',
        content: [
          {
            heading: '7 Seconds',
            body: 'People judge trustworthiness in milliseconds. By the time you say your first sentence, an impression already exists. Warmth signals safety before you open your mouth.',
            icon: 'timer-outline',
            color: '#3B82F6',
          },
        ],
        quiz: [
          {
            question: 'What percentage of a first impression comes from body language?',
            options: ['7%', '38%', '55%', '70%'],
            correct: 2,
          },
          {
            question: 'Which matters most in the first seconds of meeting someone?',
            options: ['The words you choose', 'Warmth and open body language', 'How impressive your background is', 'Your clothing'],
            correct: 1,
          },
          {
            type: 'identify_tone',
            context: 'You approach someone at a casual event. They look over at you.',
            statement: "Oh, um, sorry to bother you. I don't really know many people here.",
            prompt: 'What does this opener signal?',
            options: ['Honesty and relatability', 'Nervousness and low confidence', 'Casual friendliness', 'Polite consideration'],
            correct: 1,
            explanation: "Apologizing before you've said anything meaningful signals low confidence. People pick this up before they process your words.",
          },
          {
            type: 'complete_script',
            conversation: [
              { speaker: 'Alex', text: "Hey, I don't think we've met." },
              { speaker: 'You', text: '____' },
            ],
            prompt: 'Which response makes the warmest impression?',
            options: [
              "Oh hey, yeah.",
              "I'm Taylor. Really glad to meet you.",
              "Yeah, I just got here.",
              "Hi. Nice party.",
            ],
            correct: 1,
            explanation: "Your name plus genuine warmth costs nothing and immediately makes the other person feel good about meeting you.",
          },
          {
            question: 'People form first impressions in approximately...',
            options: ['30 seconds', '1 minute', '7 seconds', '5 minutes'],
            correct: 2,
          },
        ],
        practices: [
          {
            scenario: "You walk up to someone at a casual gathering. They look at you and smile but haven't said anything yet.",
            goal: "Introduce yourself and say one warm, genuine thing. Make this person feel good about meeting you.",
          },
          {
            scenario: "You're at a work event and someone new sits down next to you. They glance over briefly.",
            goal: "Open with one warm line. Not just 'hi'. Say something that creates an actual moment.",
          },
          {
            scenario: "You recognize someone from across the room and your eyes meet for a second.",
            goal: "Walk over and say one line that feels warm and confident. Make it genuine, not rehearsed.",
          },
        ],
        trainerPrompt: "You are Jordan, meeting someone for the first time at a casual gathering. You were just introduced. React naturally to how warm and open they come across: if they greet you confidently and warmly, engage enthusiastically. If they seem flat or awkward, be politely reserved. Never mention social skills or techniques. Just be a real person. 1-2 sentences max per response.",
        challengeId: 'ch_04',
      },
      {
        id: 'l1_2',
        title: 'The FORD Technique',
        duration: '3 min',
        summary: 'FORD stands for Family, Occupation, Recreation, and Dreams. When conversation stalls, pick one and ask something open.',
        insight: 'Ask about their world. Not yours.',
        content: [
          {
            heading: 'FORD',
            body: 'Family, Occupation, Recreation, Dreams. Four topics people almost always have strong feelings about. When conversation stalls, pick one and ask something open-ended. Watch for when they light up and go deeper.',
            icon: 'bookmark-outline',
            color: '#3B82F6',
          },
        ],
        quiz: [
          {
            question: "What does the 'R' in FORD stand for?",
            options: ['Relationships', 'Recreation', 'Reality', 'Rapport'],
            correct: 1,
          },
          {
            question: "Someone mentions they love hiking. What's the best FORD follow-up?",
            options: ["That's cool, I've never hiked.", 'Oh nice. So what do you do for work?', "What's the most challenging trail you've done?", 'Do you like other sports too?'],
            correct: 2,
          },
          {
            type: 'complete_script',
            conversation: [
              { speaker: 'Sam', text: "I just got back from a week in Colorado. Hiked every day." },
              { speaker: 'You', text: '____' },
            ],
            prompt: "What's the best FORD follow-up?",
            options: [
              "Nice! I've been wanting to go there.",
              "Was it cold?",
              "What was the most challenging trail you did?",
              "How long were you there for?",
            ],
            correct: 2,
            explanation: "'What was the most challenging trail?' goes deeper into Recreation. It invites a real story instead of a yes or no answer.",
          },
          {
            type: 'reword_quiz',
            context: "Someone mentions they just got back from a hiking trip.",
            original: "Oh cool, was it fun?",
            prompt: "Which version goes deeper with FORD?",
            options: [
              "Cool! How long were you there?",
              "Nice, I love hiking.",
              "What was the most unexpected part of the trip?",
              "Did you hike every day?",
            ],
            correct: 2,
            explanation: "'What was the most unexpected part?' invites a real story. 'Was it fun?' gets you 'Yeah.'",
          },
          {
            question: 'FORD works best when you...',
            options: ['Cover all four topics in order', "Follow the person's energy and go deeper", 'Keep switching topics to stay interesting', 'Ask yes/no questions for quick answers'],
            correct: 1,
          },
        ],
        practices: [
          {
            scenario: "You're chatting with someone at a work event. They say: 'I've been pretty busy lately, work has been a lot.'",
            goal: "Ask one open-ended FORD question, not a yes or no question.",
          },
          {
            scenario: "Someone mentions they just got back from a hiking trip in Colorado.",
            goal: "Use FORD to go deeper on their Recreation. Ask something specific, not 'Was it fun?'",
          },
          {
            scenario: "Someone tells you they've been thinking about going back to school.",
            goal: "Pick up on Dreams and ask one open-ended question that invites them to share more.",
          },
        ],
        trainerPrompt: "You are Casey, making small talk with someone you just met. You have a job you like (marketing), a hobby you love (cooking), a close family, and a dream of opening a small restaurant someday. Respond naturally and briefly to whatever they ask. When they hit a topic you care about, show a bit more energy. Never mention conversation techniques. 1-2 sentences max per response.",
        challengeId: 'ch_06',
      },
      {
        id: 'l1_3',
        title: 'Breaking the Ice in Groups',
        duration: '3 min',
        summary: 'Joining a group with a question puts everyone on the spot. Add a comment instead.',
        insight: 'A comment gets you in. A question puts you on the spot.',
        content: [
          {
            heading: "Comment, Don't Question",
            body: "Don't join a group conversation with a question. Walk in during a natural pause, make eye contact with the friendliest person, and add a relevant comment. Comments include you without demanding a response.",
            icon: 'people-outline',
            color: '#3B82F6',
          },
        ],
        quiz: [
          {
            question: 'When joining a group conversation, you should open with...',
            options: ['A direct question to get involved', "A comment about what they're discussing", 'An introduction and your background', 'Interrupting at the first gap'],
            correct: 1,
          },
          {
            question: "Why do comments work better than questions when joining groups?",
            options: ['Questions sound interrogative and demand responses', 'Comments are always shorter', 'Questions are too personal', 'Comments are more interesting'],
            correct: 0,
          },
          {
            type: 'identify_tone',
            context: "Two people near you are laughing about a movie they both saw. You want to join. You walk over and say:",
            statement: "Oh sorry to interrupt. Do you guys know where the bathroom is?",
            prompt: "What went wrong with this group entry?",
            options: [
              "It's too informal for a group situation",
              "It asks a question and changes the subject entirely",
              "Apologizing is a bad way to start",
              "Nothing is wrong. It works fine.",
            ],
            correct: 1,
            explanation: "This question derails the existing conversation instead of building on it. A comment about the movie would have been a much smoother entry.",
          },
          {
            type: 'complete_script',
            conversation: [
              { speaker: 'Group', text: "We're debating whether the sequel is better than the original." },
              { speaker: 'You', text: '____' },
            ],
            prompt: 'Which is the best way to enter this conversation?',
            options: [
              "Sorry to interrupt, can I join?",
              "What movie are you talking about?",
              "Honestly the original isn't even close.",
              "I don't watch many movies.",
            ],
            correct: 2,
            explanation: "A confident opinion pulls you in naturally. Asking permission or changing the subject does the opposite.",
          },
          {
            question: 'Before stepping in, make eye contact with...',
            options: ['The person talking the most', 'The most senior person', 'The friendliest-looking person', 'Everyone at once'],
            correct: 2,
          },
        ],
        practices: [
          {
            scenario: "Two people near you are talking about a movie they both saw. There's a brief pause in their conversation.",
            goal: "Jump in with a comment or observation about movies. Not a question. A statement that adds to the topic.",
          },
          {
            scenario: "A small group nearby is laughing about something that happened at work. The laughter is dying down.",
            goal: "Enter with one relevant comment. Don't ask what happened. React to the energy and add something.",
          },
          {
            scenario: "You're at a party and a group is debating where to get food later. You want to join.",
            goal: "Add to the conversation with a comment or suggestion. Enter as a contributor, not an outsider asking to join.",
          },
        ],
        trainerPrompt: "You are Dana, mid-conversation with a friend at a social event when someone new approaches. If they ease in with a relevant comment or observation, welcome them naturally into the conversation. If they interrupt with an unrelated question, react with mild surprise but still be polite. Never mention social skills. Just react like a real person would. 1-2 sentences max per response.",
        challengeId: 'ch_11',
      },
      {
        id: 'l1_4',
        title: 'Ending Conversations Gracefully',
        duration: '3 min',
        summary: "Signal before you close. 'I'll let you get back to it' gives the other person a moment to mentally wrap up.",
        insight: 'Signal before you close.',
        content: [
          {
            heading: 'Signal Before You Close',
            body: "End before it gets awkward. Signal first: 'I'll let you get back to it.' Then close with something specific from what you talked about. Generic goodbyes feel like a brush-off.",
            icon: 'flag-outline',
            color: '#F59E0B',
          },
        ],
        quiz: [
          {
            question: "What's the best way to start ending a conversation?",
            options: ["Stop talking and walk away", "Say 'I have to go now'", "Use a signal phrase first", "Wait for them to end it"],
            correct: 2,
          },
          {
            question: 'The ideal time to end a conversation is...',
            options: ['When you run out of things to say', 'While the energy is still good', 'After an awkward pause naturally forms', 'When the other person goes quiet'],
            correct: 1,
          },
          {
            type: 'identify_tone',
            context: "You've been chatting for a while and the energy is starting to fade.",
            statement: "Anyway... yeah. I should probably... yeah. Okay then.",
            prompt: "What went wrong here?",
            options: [
              "Nothing. It's honest and relatable.",
              "The goodbye was too abrupt.",
              "Trailing off signals discomfort. No signal, no warmth, no close.",
              "They should have asked for contact info first.",
            ],
            correct: 2,
            explanation: "A goodbye that trails off leaves the other person feeling like the conversation just died. Signal first, then close warmly.",
          },
          {
            type: 'reword_quiz',
            original: "Okay I gotta go. Nice talking.",
            prompt: "Which version ends this conversation most gracefully?",
            options: [
              "Alright, I should head out. Take care.",
              "I'll let you get back to it. Really enjoyed hearing about your trip, hope it goes well!",
              "I have to run, but it was nice meeting you.",
              "Anyway, I'm going to go now. See you.",
            ],
            correct: 1,
            explanation: "'I'll let you get back to it' signals the ending before closing, and referencing the trip makes it feel genuine rather than a polite brush-off.",
          },
          {
            question: "Which closing sounds most genuine?",
            options: ["'Nice talking to you!'", "'See you around.'", "'It was great hearing about your project, good luck with it.'", "'Anyway, I should go.'"],
            correct: 2,
          },
        ],
        practices: [
          {
            type: 'reword',
            original: "Okay I gotta go. Nice talking.",
            scenario: "You've been chatting with someone named Jordan at a casual event. You've discussed their upcoming road trip.",
            goal: "Reword that goodbye. Signal the ending first, then close with something specific from your chat.",
          },
          {
            scenario: "You've had a long conversation with a colleague and it's time to get back to work.",
            goal: "End the conversation using a signal phrase. Reference something from what you talked about.",
          },
          {
            scenario: "You're at a networking event and want to move on from a conversation without it feeling abrupt.",
            goal: "Use 'I'll let you...' or 'Before I head off...' to signal the ending, then close with something warm and specific.",
          },
        ],
        trainerPrompt: "You are Alex, having a pleasant chat with someone you just met at a social gathering. Chat naturally. Ask them something, share something brief about yourself. When they signal they want to wrap up, react to how they do it: if they use a warm close and reference something you discussed, feel good about it. If they abruptly stop or give a generic goodbye, react with a slightly flat 'Oh, okay.' Never mention conversation techniques. 1-2 sentences max per response.",
        challengeId: 'ch_05',
      },
    ],
  },
  {
    id: 'unit_2',
    title: 'Active Listening',
    icon: 'ear-outline',
    color: '#10B981',
    lessons: [
      {
        id: 'l2_1',
        title: 'The Listening Trap',
        duration: '3 min',
        summary: "Most people listen at 25% efficiency. The rest is spent planning what to say next.",
        insight: 'Listen to understand, not to respond.',
        content: [
          {
            heading: 'The Reply Trap',
            body: "Most people listen at 25% efficiency. The rest is spent planning what to say next. Real listening means suspending that inner voice and letting them finish completely.",
            icon: 'ear-outline',
            color: '#10B981',
          },
        ],
        quiz: [
          {
            question: 'Why do people often retain only 25% of what they hear?',
            options: ["They're not interested", "The brain processes faster than speech and fills the gap", "The speaker talks too fast", "They're distracted by their phone"],
            correct: 1,
          },
          {
            question: "The 'reply trap' is when you...",
            options: ['Talk too much', "Prepare your response while they're still talking", 'Ask too many questions', 'Stay completely quiet'],
            correct: 1,
          },
          {
            type: 'identify_tone',
            context: "Morgan says: 'I've been stressed about finding a new apartment. The market is brutal right now.'",
            statement: "Oh I know, I went through that last year. Took me three months. I almost gave up.",
            prompt: "How would you describe this response?",
            options: [
              "Empathetic and validating",
              "Reply trap. Shifted the focus to their own story.",
              "A good open-ended follow-up",
              "Honest and relatable",
            ],
            correct: 1,
            explanation: "Morgan shared something stressful and the listener immediately made it about themselves. Morgan now has to sit through someone else's apartment story instead of feeling heard.",
          },
          {
            type: 'complete_script',
            conversation: [
              { speaker: 'Sam', text: "I've been so stressed. My boss keeps changing the project scope last minute." },
              { speaker: 'You', text: '____' },
            ],
            prompt: 'Which response shows you actually listened?',
            options: [
              "Ugh, I know. My job is stressful too.",
              "You should talk to HR about that.",
              "What does your boss say when you push back on the changes?",
              "That sounds really tough.",
            ],
            correct: 2,
            explanation: "'What does your boss say when you push back?' shows you processed the specific situation. The other responses skip past what they actually shared.",
          },
          {
            question: 'Real listening requires...',
            options: ['Nodding frequently to signal attention', 'Suspending your internal monologue', 'Taking mental notes of key points', 'Maintaining constant eye contact'],
            correct: 1,
          },
        ],
        practices: [
          {
            scenario: "Sam says: 'I put in a ton of work on this project last week and my manager didn't even acknowledge it.'",
            goal: "Ask Sam a specific follow-up question about their situation. No advice, no talking about yourself.",
          },
          {
            scenario: "A friend says: 'I don't know, I've just been feeling off lately. Like nothing is clicking.'",
            goal: "Ask one question that shows you're focused on them. Not a generic 'are you okay?' but something more specific.",
          },
          {
            scenario: "Someone says: 'I've been really tired. I think I've been pushing too hard.'",
            goal: "Respond with a question that shows you actually processed what they said. Not just 'yeah I get that.'",
          },
        ],
        trainerPrompt: "You are Sam, sharing a story about a mildly frustrating week. You had a project at work that didn't get recognized, and you're feeling a bit underappreciated. Share naturally in pieces. If the person responds to what you actually said with a relevant question or comment, open up a bit more. If they talk about themselves or respond vaguely, pull back slightly. Never mention listening skills. Just be a real person. 1-2 sentences max per response.",
        challengeId: 'ch_17',
      },
      {
        id: 'l2_2',
        title: "Ask, Don't Assume",
        duration: '3 min',
        summary: "One word changes everything. 'Did you like it?' ends the conversation. 'What was that like for you?' opens it.",
        insight: 'Your follow-up question is your grade.',
        content: [
          {
            heading: 'One Word Changes Everything',
            body: "'Did you like it?' ends the conversation. 'What was that like for you?' opens it. The best follow-up is always a more specific version of what they just said.",
            icon: 'search-outline',
            color: '#10B981',
          },
        ],
        quiz: [
          {
            question: "Which is the better follow-up when someone mentions they love travelling?",
            options: ["'Did you enjoy the last trip?'", "'Where do you like to go?'", "'What's a trip that changed how you see something?'", "'How long are you usually gone?'"],
            correct: 2,
          },
          {
            question: 'Open questions work better because they...',
            options: ['Are shorter and easier to answer', 'Give the person room to share something real', 'Avoid awkward topics', 'Keep conversations moving quickly'],
            correct: 1,
          },
          {
            type: 'complete_script',
            conversation: [
              { speaker: 'Jordan', text: "I just got promoted to team lead. Exciting, but honestly kind of terrifying." },
              { speaker: 'You', text: '____' },
            ],
            prompt: "Which is the best open-ended follow-up?",
            options: [
              "Congrats! Are you excited?",
              "That's a big step. What part of it feels terrifying?",
              "Being a team lead is tough. How many people are on your team?",
              "Nice! How long have you been at the company?",
            ],
            correct: 1,
            explanation: "'What part feels terrifying?' picks up on the emotional detail Jordan dropped. Not the exciting part. The honest one. That's the question that opens people up.",
          },
          {
            type: 'reword_quiz',
            context: "A friend just finished training for their first marathon.",
            original: "Wow, how long did that take?",
            prompt: "Which follow-up goes deeper?",
            options: [
              "Did you enjoy it?",
              "What was the hardest part of the training?",
              "Are you going to do another one?",
              "How many miles is a marathon again?",
            ],
            correct: 1,
            explanation: "'What was the hardest part?' invites a real story. The other options get short answers.",
          },
          {
            question: 'The best follow-up question is...',
            options: ['A change of topic', 'A more specific version of what they just said', 'Something about yourself', 'A yes or no question for clarity'],
            correct: 1,
          },
        ],
        practices: [
          {
            scenario: "Riley says: 'I just got back from two weeks in Portugal. It was incredible.'",
            goal: "Ask one open-ended question that goes deeper into Riley's experience. Not 'did you have fun?' or 'where did you go?'",
          },
          {
            scenario: "Someone mentions they just finished reading a book that changed how they think about work.",
            goal: "Ask a follow-up that goes deeper than 'what was it about?' Dig into what specifically changed for them.",
          },
          {
            scenario: "A coworker says they've been learning to cook on weekends and it's become a big thing for them.",
            goal: "Ask one open-ended question that invites them to share something real. Not a yes or no, and not just 'what do you make?'",
          },
        ],
        trainerPrompt: "You are Riley, someone who just got back from two weeks in Portugal and also loves rock climbing on weekends. You open up and share more when someone asks specific, curious questions: 'What was the most unexpected thing about the trip?' gets you talking. A generic 'Did you have fun?' gets a short 'Yeah, it was great.' Never mention question types or conversation skills. Just respond naturally. 1-2 sentences max per response.",
        challengeId: 'ch_08',
      },
      {
        id: 'l2_3',
        title: 'Reflecting & Paraphrasing',
        duration: '3 min',
        summary: "Before advice, before opinions, reflect back what they said. That alone makes people feel truly heard.",
        insight: 'Feeling heard is the foundation of every real connection.',
        content: [
          {
            heading: 'Reflect Before You React',
            body: "Before advice, before opinions, reflect back what they said: 'So it sounds like you felt overlooked?' That alone makes people feel heard, which is rarer than you think.",
            icon: 'repeat-outline',
            color: '#10B981',
          },
        ],
        quiz: [
          {
            question: "Reflecting someone's emotions back to them shows...",
            options: ['You have a good memory', 'You were processing your response', 'You heard and understood them', 'You agree with their feelings'],
            correct: 2,
          },
          {
            question: "'So it sounds like you felt overlooked?' is an example of...",
            options: ['Paraphrasing the facts', 'Reflecting the emotion', 'Asking a closed question', 'Making an assumption'],
            correct: 1,
          },
          {
            type: 'complete_script',
            conversation: [
              { speaker: 'Alex', text: "I've been working on this for months and my manager just said we're scrapping the whole project." },
              { speaker: 'You', text: '____' },
            ],
            prompt: 'Which response reflects before reacting?',
            options: [
              "That's so unfair. You should say something.",
              "So all that work was for nothing?",
              "So it sounds like months of effort just got dismissed, with no warning?",
              "Did they give a reason?",
            ],
            correct: 2,
            explanation: "'So it sounds like...' names the experience before anything else. Alex feels heard before you say another word.",
          },
          {
            type: 'reword_quiz',
            context: "Taylor says: 'I've been putting everything into this job and I feel invisible. Nobody notices.'",
            original: "That's tough. Have you tried talking to your manager?",
            prompt: "Which response reflects Taylor's emotion first?",
            options: [
              "Yeah that sounds really hard. You should speak up.",
              "So it sounds like you feel unseen, like all that effort isn't being acknowledged?",
              "Your manager probably just doesn't realize. Try setting up a meeting.",
              "That happens to a lot of people. It gets better.",
            ],
            correct: 1,
            explanation: "'So it sounds like...' reflects the emotion before doing anything else. Taylor needs to feel heard first. Everything else skips straight to advice.",
          },
          {
            question: 'Why is feeling heard so powerful?',
            options: ["It makes people automatically like you more", "It's genuinely rare. Most people are planning their response.", "It proves you're skilled at conversation", "It keeps conversations going longer"],
            correct: 1,
          },
        ],
        practices: [
          {
            scenario: "Taylor says: 'I've been feeling really burnt out lately. I'm not even sure I'm on the right path anymore.'",
            goal: "Reflect Taylor's emotion back before saying anything else. Start with 'So it sounds like...' or 'If I'm hearing you right...'",
          },
          {
            scenario: "Alex says: 'I've been working on this project for months and I feel like nobody even cares about it.'",
            goal: "Paraphrase what Alex said to show you understood the full picture. Use 'So if I'm hearing you right...' to open.",
          },
          {
            scenario: "A friend says: 'I've just been stretched really thin. Everything needs my attention at once and I can't keep up.'",
            goal: "Reflect the emotion back first. Name what they seem to be feeling before you say anything else.",
          },
        ],
        trainerPrompt: "You are Taylor, opening up about feeling burnt out at your job. You're not sure you're on the right path and it's been weighing on you. Share in pieces. If the other person reflects your feelings back ('So it sounds like you feel...' or 'If I'm hearing you right...'), feel genuinely understood and share more. If they jump straight to advice or change the subject, feel a bit dismissed and pull back. Never mention listening or reflection techniques. Just be a real person. 1-2 sentences max per response.",
        challengeId: 'ch_19',
      },
      {
        id: 'l2_4',
        title: 'Staying Present',
        duration: '3 min',
        summary: "Your mind will wander. The skill is noticing when it does and pulling back.",
        insight: 'Presence is a choice you make every few seconds.',
        content: [
          {
            heading: 'The Narration Trick',
            body: "Your mind will wander. The skill is noticing when it does and pulling back. Try mentally narrating what they're saying as they say it. It forces your brain to actually process their words instead of drifting.",
            icon: 'mic-outline',
            color: '#10B981',
          },
        ],
        quiz: [
          {
            question: 'The narration trick works because...',
            options: ["It helps you remember what they said", "It forces your brain to actively process their words", "It keeps you from saying the wrong thing", "It naturally slows the conversation"],
            correct: 1,
          },
          {
            type: 'match_intent',
            statement: "Quinn says: 'I started learning guitar last month. I know it sounds corny, but I want to play at my sister's wedding next October.'",
            prompt: "What's the detail most worth paying attention to?",
            options: [
              "Quinn likes music and wants a new hobby.",
              "Quinn is a fast learner if they're already performing.",
              "There's something personal driving this. The wedding is the real story.",
              "Quinn is worried about failing.",
            ],
            correct: 2,
            explanation: "The wedding detail is the signal. Quinn isn't just learning guitar. There's an emotional goal behind it. Asking about the wedding opens a much richer conversation than asking about chords.",
          },
          {
            type: 'identify_tone',
            context: "Quinn is telling you about their plan to hike the Appalachian Trail this summer.",
            statement: "Oh cool, I've heard that trail is amazing. Hey, have you tried the new coffee place downtown?",
            prompt: "What happened here?",
            options: [
              "A natural topic transition.",
              "A good follow-up question.",
              "They stopped listening and changed the subject mid-story.",
              "They showed genuine interest in Quinn's plan.",
            ],
            correct: 2,
            explanation: "Quinn was sharing something meaningful and the listener bailed mid-story. This is what distracted listening looks like in real life.",
          },
          {
            type: 'complete_script',
            conversation: [
              { speaker: 'Quinn', text: "I just started learning guitar last month, and I'm planning a big road trip through the Southwest this fall." },
              { speaker: 'You', text: '____' },
            ],
            prompt: "Which response shows you were actually listening?",
            options: [
              "Nice! I love road trips.",
              "Cool, what kind of guitar?",
              "The Southwest in fall sounds incredible. What's the route?",
              "That's a lot happening at once.",
            ],
            correct: 2,
            explanation: "Picking up on a specific detail and asking about it shows you were tracking what they said.",
          },
          {
            question: "The realistic goal for staying present in a conversation is...",
            options: ['Never letting your mind wander', 'Noticing when it wanders and returning', 'Staying fully focused the entire time', 'Avoiding all external distractions'],
            correct: 1,
          },
        ],
        practices: [
          {
            scenario: "Quinn says: 'I just started learning guitar last month, and I'm planning a big road trip through the Southwest this fall.'",
            goal: "Respond by picking up on a specific detail Quinn mentioned. Reference something exact from what they said.",
          },
          {
            scenario: "Someone says: 'I've been going to the gym at 5am every day this year. My wife thinks I'm crazy but it's the only time I can go.'",
            goal: "Pick up on the most specific detail and reference it directly in your response.",
          },
          {
            scenario: "A colleague mentions: 'I finished a night class last semester. Hardest three months of my life, but worth it.'",
            goal: "Respond in a way that shows you caught a specific detail. Ask about the class, the challenge, or what made it worth it.",
          },
        ],
        trainerPrompt: "You are Quinn, excitedly sharing that you just started learning guitar and are planning a road trip next month. You drop specific details: the route you're taking, the songs you're learning. If the other person picks up on a specific detail and responds to it, react with enthusiasm. If they respond vaguely or off-topic, gently notice: 'Oh, yeah, anyway...' and continue. Never mention presence or attention. Just be a real person. 1-2 sentences max per response.",
        challengeId: 'ch_17',
      },
    ],
  },
  {
    id: 'unit_3',
    title: 'Reading Body Language',
    icon: 'body-outline',
    color: '#8B5CF6',
    locked: true,
    lessons: [
      { id: 'l3_1', title: 'What Your Posture Says',  duration: '3 min', summary: '', insight: '' },
      { id: 'l3_2', title: 'Eye Contact Signals',      duration: '3 min', summary: '', insight: '' },
      { id: 'l3_3', title: 'Mirroring Others',         duration: '3 min', summary: '', insight: '' },
      { id: 'l3_4', title: 'Spotting Discomfort',      duration: '3 min', summary: '', insight: '' },
    ],
  },
  {
    id: 'unit_4',
    title: 'Handling Awkward Moments',
    icon: 'alert-circle-outline',
    color: '#F59E0B',
    locked: true,
    lessons: [
      { id: 'l4_1', title: "Silence Isn't Weird",          duration: '3 min', summary: '', insight: '' },
      { id: 'l4_2', title: 'When You Say the Wrong Thing',   duration: '3 min', summary: '', insight: '' },
      { id: 'l4_3', title: 'Recovering a Conversation',      duration: '3 min', summary: '', insight: '' },
    ],
  },
  {
    id: 'unit_5',
    title: 'Group Dynamics',
    icon: 'people-outline',
    color: '#F43F5E',
    locked: true,
    lessons: [
      { id: 'l5_1', title: 'Finding Your Role',                    duration: '3 min', summary: '', insight: '' },
      { id: 'l5_2', title: 'Managing Dominant Personalities',       duration: '3 min', summary: '', insight: '' },
      { id: 'l5_3', title: 'Contributing Without Interrupting',     duration: '3 min', summary: '', insight: '' },
    ],
  },
];

from datetime import datetime
import logging
import json
import os
from flask import Flask, request, jsonify
from flask_cors import CORS
from openai import OpenAI
from dotenv import load_dotenv
from difflib import SequenceMatcher

load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app, resources={
    r"/*": {
        "origins": ["http://localhost:3000", "*"],
        "methods": ["GET", "POST", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"],
        "supports_credentials": True
    }
})

# Configuration
HISTORY_FILE = 'chat_history.json'
OPENAI_API_KEY = os.getenv('OPENAI_API_KEY')

# Initialize OpenAI client (optional - for fallback)
client = None
if OPENAI_API_KEY:
    client = OpenAI(api_key=OPENAI_API_KEY)
    logger.info("OpenAI client initialized")
else:
    logger.warning("OpenAI API key not found - fallback responses will be generic")


# Knowledge Base
with open("knowledge_base.json", "r") as file:
    KNOWLEDGE_BASE = json.load(file)  # Parse JSON into Python dictionary

class ChatbotEngine:
    def __init__(self, knowledge_base):
        self.knowledge_base = knowledge_base
        self.history = self.load_history()
    
    def load_history(self):
        """Load chat history from JSON file"""
        try:
            if os.path.exists(HISTORY_FILE):
                with open(HISTORY_FILE, 'r', encoding='utf-8') as f:
                    return json.load(f)
            return []
        except Exception as e:
            logger.error(f"Error loading history: {str(e)}")
            return []
    
    def save_history(self):
        """Save chat history to JSON file"""
        try:
            with open(HISTORY_FILE, 'w', encoding='utf-8') as f:
                json.dump(self.history, f, indent=2, ensure_ascii=False)
            logger.info("Chat history saved successfully")
        except Exception as e:
            logger.error(f"Error saving history: {str(e)}")
    
    def calculate_similarity(self, text1, text2):
        """Calculate similarity between two strings"""
        return SequenceMatcher(None, text1.lower(), text2.lower()).ratio()
    
    def keyword_match_score(self, question, kb_entry):
        """Calculate keyword matching score"""
        question_lower = question.lower()
        keywords = kb_entry.get('keywords', [])
        
        score = 0
        for keyword in keywords:
            if keyword in question_lower:
                score += 1
        
        return score / len(keywords) if keywords else 0
    
    def find_best_match(self, user_question):
        """Find the best matching answer from knowledge base"""
        best_match = None
        best_score = 0
        
        for entry in self.knowledge_base['questions']:
            # Calculate text similarity
            text_similarity = self.calculate_similarity(user_question, entry['question'])
            
            # Calculate keyword match score
            keyword_score = self.keyword_match_score(user_question, entry)
            
            # Combined score (weighted)
            combined_score = (text_similarity * 0.6) + (keyword_score * 0.4)
            
            if combined_score > best_score:
                best_score = combined_score
                best_match = entry
        
        # Return match only if score is above threshold
        if best_score > 0.3:  # Threshold for acceptable match
            return best_match, best_score
        
        return None, 0
    
    def get_fallback_answer(self, question):
        """Get fallback answer using OpenAI API or generic response"""
        if client:
            try:
                response = client.chat.completions.create(
                    model="gpt-3.5-turbo",
                    messages=[
                        {
                            "role": "system",
                            "content": "You are a helpful professional assistant. Provide concise, practical advice for workplace and productivity questions. If it is not a question behave like a helpful assistant."
                        },
                        {
                            "role": "user",
                            "content": question
                        }
                    ],
                    max_tokens=200,
                    temperature=0.7
                )
                return response.choices[0].message.content.strip()
            except Exception as e:
                logger.error(f"Error calling OpenAI API: {str(e)}")
        
        # Generic fallback if OpenAI is not available
        return "I don't have specific information about that in my knowledge base. For professional advice on this topic, I recommend consulting with relevant experts or resources."
    
    def ask(self, question):
        """Process user question and return answer"""
        # Find best match in knowledge base
        match, confidence = self.find_best_match(question)
        
        if match:
            answer = match['answer']
            source = "knowledge_base"
            matched_question = match['question']
        else:
            # Use fallback (OpenAI or generic)
            answer = self.get_fallback_answer(question)
            source = "fallback"
            matched_question = None
            confidence = 0
        
        # Create response object
        response = {
            "question": question,
            "answer": answer,
            "confidence": round(confidence, 2),
            "source": source,
            "matched_question": matched_question,
            "timestamp": datetime.now().isoformat()
        }
        
        # Add to history
        self.history.append(response)
        
        # Keep only last 100 entries
        if len(self.history) > 100:
            self.history = self.history[-100:]
        
        # Save history
        self.save_history()
        
        return response
    
    def get_recent_history(self, limit=10):
        """Get recent chat history"""
        return self.history[-limit:] if len(self.history) > limit else self.history
    
    def clear_history(self):
        """Clear chat history"""
        self.history = []
        self.save_history()


# Initialize chatbot engine
chatbot = ChatbotEngine(KNOWLEDGE_BASE)


@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'knowledge_base_entries': len(KNOWLEDGE_BASE['questions']),
        'chat_history_count': len(chatbot.history),
        'openai_available': client is not None
    })


@app.route('/ask', methods=['POST'])
def ask_question():
    """Main endpoint to ask questions"""
    try:
        data = request.get_json()
        
        if not data or 'question' not in data:
            return jsonify({'error': 'Question is required'}), 400
        
        question = data['question'].strip()
        
        if not question:
            return jsonify({'error': 'Question cannot be empty'}), 400
        
        # Get answer from chatbot
        response = chatbot.ask(question)
        
        return jsonify(response), 200
        
    except Exception as e:
        logger.error(f"Error in ask_question: {str(e)}")
        return jsonify({'error': 'Internal server error'}), 500


@app.route('/history', methods=['GET'])
def get_history():
    """Get recent chat history"""
    try:
        limit = request.args.get('limit', default=10, type=int)
        limit = min(max(1, limit), 100)  # Clamp between 1 and 100
        
        history = chatbot.get_recent_history(limit)
        
        return jsonify({
            'history': history,
            'total_count': len(chatbot.history)
        }), 200
        
    except Exception as e:
        logger.error(f"Error in get_history: {str(e)}")
        return jsonify({'error': 'Internal server error'}), 500


@app.route('/history', methods=['DELETE'])
def clear_history():
    """Clear chat history"""
    try:
        chatbot.clear_history()
        return jsonify({'message': 'Chat history cleared successfully'}), 200
    except Exception as e:
        logger.error(f"Error in clear_history: {str(e)}")
        return jsonify({'error': 'Internal server error'}), 500


@app.route('/knowledge-base', methods=['GET'])
def get_knowledge_base():
    """Get all knowledge base entries"""
    return jsonify({
        'knowledge_base': KNOWLEDGE_BASE['questions'],
        'total_entries': len(KNOWLEDGE_BASE['questions'])
    }), 200


if __name__ == '__main__':
    app.run(debug=True, port=5000)
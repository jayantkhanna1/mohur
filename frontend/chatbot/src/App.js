import React, { useState, useEffect, useRef } from 'react';
import { Send, Bot, User, Loader, Trash2, RefreshCw } from 'lucide-react';

export default function MiniAIChatbot() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [backendStatus, setBackendStatus] = useState('checking');
  const messagesEndRef = useRef(null);
  const API_BASE_URL = 'http://localhost:5000';

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    checkBackendHealth();
    loadChatHistory();
  }, []);

  const checkBackendHealth = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/health`);
      if (response.ok) {
        setBackendStatus('connected');
      } else {
        setBackendStatus('error');
      }
    } catch (error) {
      setBackendStatus('disconnected');
    }
  };

  const loadChatHistory = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/history?limit=10`);
      if (!response.ok) throw new Error('Failed to load history');
      
      const data = await response.json();
      if (data.history && data.history.length > 0) {
        const formattedHistory = data.history.flatMap(item => [
          { type: 'user', text: item.question, timestamp: item.timestamp },
          { 
            type: 'bot', 
            text: item.answer, 
            timestamp: item.timestamp,
            confidence: item.confidence,
            source: item.source
          }
        ]);
        setMessages(formattedHistory);
      }
    } catch (error) {
      console.error('Error loading history:', error);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = { 
      type: 'user', 
      text: input, 
      timestamp: new Date().toISOString() 
    };
    
    setMessages(prev => [...prev, userMessage]);
    const currentInput = input;
    setInput('');
    setLoading(true);

    fetch(`${API_BASE_URL}/ask`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ question: currentInput }),
    })
    .then(response => {
      if (!response.ok) {
        throw new Error('Backend request failed');
      }
      return response.json();
    })
    .then(data => {
      const botMessage = {
        type: 'bot',
        text: data.answer,
        timestamp: data.timestamp,
        confidence: data.confidence,
        source: data.source
      };
      
      setMessages(prev => [...prev, botMessage]);
      setBackendStatus('connected');
    })
    .catch(error => {
      console.error('Error:', error);
      const errorMessage = {
        type: 'bot',
        text: '⚠️ Sorry, I encountered an error. Please make sure the backend server is running on http://localhost:5000',
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, errorMessage]);
      setBackendStatus('disconnected');
    })
    .finally(() => {
      setLoading(false);
    });
  };

  const clearHistory = async () => {
    if (!window.confirm('Are you sure you want to clear all chat history?')) return;
    
    try {
      const response = await fetch(`${API_BASE_URL}/history`, {
        method: 'DELETE',
      });
      
      if (response.ok) {
        setMessages([]);
      }
    } catch (error) {
      console.error('Error clearing history:', error);
      alert('Failed to clear history. Please try again.');
    }
  };

  const getStatusColor = () => {
    switch (backendStatus) {
      case 'connected': return '#10b981';
      case 'disconnected': return '#ef4444';
      case 'error': return '#eab308';
      default: return '#6b7280';
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div style={styles.container}>
      <style>
        {`
          @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
          .loading-icon {
            animation: spin 1s linear infinite;
          }
          .icon-button:hover {
            background-color: rgba(29, 78, 216, 0.8);
          }
          .send-button:hover:not(:disabled) {
            background-color: #1d4ed8;
          }
          .input-field:focus {
            outline: none;
            border-color: #2563eb;
            box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.2);
          }
        `}
      </style>
      <div style={styles.chatBox}>
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.headerContent}>
            <div style={styles.headerLeft}>
              <Bot style={styles.botIcon} />
              <div>
                <h1 style={styles.title}>Mini AI Chatbot</h1>
                <p style={styles.subtitle}>Professional Questions Assistant</p>
              </div>
            </div>
            <div style={styles.headerRight}>
              <div style={styles.statusContainer}>
                <div style={{...styles.statusDot, backgroundColor: getStatusColor()}}></div>
                <span style={styles.statusText}>
                  {backendStatus === 'connected' ? 'Connected' : 
                   backendStatus === 'disconnected' ? 'Disconnected' : 'Checking...'}
                </span>
              </div>
              {messages.length > 0 && (
                <button
                  onClick={clearHistory}
                  style={styles.iconButton}
                  className="icon-button"
                  title="Clear history"
                >
                  <Trash2 style={styles.icon} />
                </button>
              )}
              <button
                onClick={() => {
                  checkBackendHealth();
                  loadChatHistory();
                }}
                style={styles.iconButton}
                className="icon-button"
                title="Refresh"
              >
                <RefreshCw style={styles.icon} />
              </button>
            </div>
          </div>
        </div>

        {/* Chat Messages */}
        <div style={styles.messagesContainer}>
          {messages.length === 0 && (
            <div style={styles.emptyState}>
              <Bot style={styles.emptyIcon} />
              <p style={styles.emptyTitle}>Welcome! Ask me anything!</p>
              <p style={styles.emptySubtitle}>Try asking about:</p>
              <div style={styles.topicsContainer}>
                {['Team productivity', 'Remote work tips', 'Task prioritization', 'Startup funding'].map((topic) => (
                  <span key={topic} style={styles.topicTag}>
                    {topic}
                  </span>
                ))}
              </div>
            </div>
          )}
          
          {messages.map((message, index) => (
            <div
              key={index}
              style={{
                ...styles.messageRow,
                flexDirection: message.type === 'user' ? 'row-reverse' : 'row'
              }}
            >
              <div style={{
                ...styles.avatar,
                backgroundColor: message.type === 'user' ? '#2563eb' : '#4f46e5'
              }}>
                {message.type === 'user' ? (
                  <User style={styles.avatarIcon} />
                ) : (
                  <Bot style={styles.avatarIcon} />
                )}
              </div>
              
              <div style={{
                flex: 1,
                display: 'flex',
                justifyContent: message.type === 'user' ? 'flex-end' : 'flex-start'
              }}>
                <div
                  style={{
                    ...styles.messageBubble,
                    ...(message.type === 'user' ? styles.userBubble : styles.botBubble)
                  }}
                >
                  <p style={styles.messageText}>{message.text}</p>
                  {message.confidence !== undefined && (
                    <div style={styles.messageInfo}>
                      <span>✓ {(message.confidence * 100).toFixed(0)}% match</span>
                      <span>• {message.source === 'knowledge_base' ? '📚 KB' : '🤖 AI'}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
          
          {loading && (
            <div style={styles.messageRow}>
              <div style={{...styles.avatar, backgroundColor: '#4f46e5'}}>
                <Bot style={styles.avatarIcon} />
              </div>
              <div style={{...styles.messageBubble, ...styles.botBubble}}>
                <Loader className="loading-icon" style={styles.loadingIcon} />
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Input Form */}
        <div style={styles.inputContainer}>
          <div style={styles.formContainer}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask about productivity, remote work, startups..."
              style={styles.input}
              className="input-field"
              disabled={loading}
            />
            <button
              onClick={handleSubmit}
              disabled={loading || !input.trim()}
              style={{
                ...styles.sendButton,
                ...(loading || !input.trim() ? styles.sendButtonDisabled : {})
              }}
              className="send-button"
            >
              <Send style={styles.icon} />
            </button>
          </div>
          {backendStatus === 'disconnected' && (
            <p style={styles.errorText}>
              ⚠️ Backend not connected. Start the Flask server on port 5000.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #eff6ff 0%, #e0e7ff 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '16px',
  },
  chatBox: {
    width: '100%',
    maxWidth: '896px',
    backgroundColor: 'white',
    borderRadius: '16px',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    height: '600px',
  },
  header: {
    background: 'linear-gradient(to right, #2563eb, #4f46e5)',
    color: 'white',
    padding: '24px',
  },
  headerContent: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  botIcon: {
    width: '32px',
    height: '32px',
  },
  title: {
    fontSize: '24px',
    fontWeight: 'bold',
    margin: 0,
  },
  subtitle: {
    color: '#bfdbfe',
    fontSize: '14px',
    margin: '4px 0 0 0',
  },
  headerRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  statusContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  statusDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
  },
  statusText: {
    fontSize: '12px',
    color: '#bfdbfe',
  },
  iconButton: {
    padding: '8px',
    backgroundColor: 'transparent',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    transition: 'background-color 0.3s',
    color: 'white',
  },
  icon: {
    width: '20px',
    height: '20px',
  },
  messagesContainer: {
    flex: 1,
    overflowY: 'auto',
    padding: '24px',
    backgroundColor: '#f9fafb',
  },
  emptyState: {
    textAlign: 'center',
    color: '#6b7280',
    marginTop: '80px',
  },
  emptyIcon: {
    width: '64px',
    height: '64px',
    margin: '0 auto 16px',
    color: '#d1d5db',
  },
  emptyTitle: {
    fontSize: '18px',
    fontWeight: '600',
    marginBottom: '8px',
  },
  emptySubtitle: {
    fontSize: '14px',
    color: '#9ca3af',
    marginBottom: '16px',
  },
  topicsContainer: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    justifyContent: 'center',
    maxWidth: '448px',
    margin: '0 auto',
  },
  topicTag: {
    backgroundColor: 'white',
    padding: '4px 12px',
    borderRadius: '9999px',
    fontSize: '12px',
    color: '#4b5563',
    border: '1px solid #e5e7eb',
  },
  messageRow: {
    display: 'flex',
    gap: '12px',
    marginBottom: '16px',
  },
  avatar: {
    flexShrink: 0,
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarIcon: {
    width: '20px',
    height: '20px',
    color: 'white',
  },
  messageBubble: {
    display: 'inline-block',
    maxWidth: '80%',
    padding: '16px',
    borderRadius: '16px',
    boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
  },
  userBubble: {
    backgroundColor: '#2563eb',
    color: 'white',
    borderTopRightRadius: '4px',
  },
  botBubble: {
    backgroundColor: 'white',
    color: '#1f2937',
    borderTopLeftRadius: '4px',
    border: '1px solid #e5e7eb',
  },
  messageText: {
    whiteSpace: 'pre-wrap',
    fontSize: '14px',
    lineHeight: '1.6',
    margin: 0,
  },
  messageInfo: {
    display: 'flex',
    gap: '12px',
    fontSize: '12px',
    marginTop: '8px',
    paddingTop: '8px',
    borderTop: '1px solid #e5e7eb',
    opacity: 0.7,
  },
  loadingIcon: {
    width: '20px',
    height: '20px',
    color: '#4f46e5',
  },
  inputContainer: {
    borderTop: '1px solid #e5e7eb',
    padding: '16px',
    backgroundColor: 'white',
  },
  formContainer: {
    display: 'flex',
    gap: '8px',
  },
  input: {
    flex: 1,
    padding: '12px 16px',
    border: '1px solid #d1d5db',
    borderRadius: '12px',
    fontSize: '14px',
  },
  sendButton: {
    backgroundColor: '#2563eb',
    color: 'white',
    padding: '12px 24px',
    borderRadius: '12px',
    border: 'none',
    cursor: 'pointer',
    transition: 'background-color 0.3s',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontWeight: '500',
  },
  sendButtonDisabled: {
    backgroundColor: '#d1d5db',
    cursor: 'not-allowed',
  },
  errorText: {
    fontSize: '12px',
    color: '#ef4444',
    marginTop: '8px',
    textAlign: 'center',
  },
}
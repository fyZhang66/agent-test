import { useState, useEffect } from 'react';

interface Todo {
  id: string;
  text: string;
  completed: boolean;
  createdAt: Date;
}

function App() {
  const [todos, setTodos] = useState<Todo[]>(() => {
    const saved = localStorage.getItem('todos');
    return saved ? JSON.parse(saved) : [];
  });
  const [newTodo, setNewTodo] = useState('');
  const [filter, setFilter] = useState<'all' | 'doing' | 'done'>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');

  // Save to localStorage whenever todos change
  useEffect(() => {
    localStorage.setItem('todos', JSON.stringify(todos));
  }, [todos]);

  // Statistics
  const total = todos.length;
  const doing = todos.filter(todo => !todo.completed).length;
  const done = todos.filter(todo => todo.completed).length;

  // Filtered todos
  const filteredTodos = todos.filter(todo => {
    if (filter === 'doing') return !todo.completed;
    if (filter === 'done') return todo.completed;
    return true;
  });

  const addTodo = () => {
    if (newTodo.trim() === '') return;
    const newTodoItem: Todo = {
      id: Date.now().toString(),
      text: newTodo.trim(),
      completed: false,
      createdAt: new Date(),
    };
    setTodos(prev => [newTodoItem, ...prev]);
    setNewTodo('');
  };

  const deleteTodo = (id: string) => {
    setTodos(prev => prev.filter(todo => todo.id !== id));
  };

  const toggleTodo = (id: string) => {
    setTodos(prev =>
      prev.map(todo =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo
      )
    );
  };

  const startEditing = (todo: Todo) => {
    setEditingId(todo.id);
    setEditText(todo.text);
  };

  const saveEdit = () => {
    if (editText.trim() === '') return;
    setTodos(prev =>
      prev.map(todo =>
        todo.id === editingId ? { ...todo, text: editText.trim() } : todo
      )
    );
    setEditingId(null);
    setEditText('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditText('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      if (editingId) {
        saveEdit();
      } else {
        addTodo();
      }
    }
  };

  return (
    <div className="app">
      <div className="header">
        <h1>📝 Todo List</h1>
        <div className="stats">
          <span>Total: {total}</span>
          <span>Doing: {doing}</span>
          <span>Done: {done}</span>
        </div>
      </div>

      <div className="input-section">
        <input
          type="text"
          value={newTodo}
          onChange={(e) => setNewTodo(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Add a new todo..."
          className="todo-input"
        />
        <button onClick={addTodo} className="add-btn">
          Add
        </button>
      </div>

      <div className="filter-section">
        <button 
          onClick={() => setFilter('all')} 
          className={filter === 'all' ? 'active' : ''}
        >
          All
        </button>
        <button 
          onClick={() => setFilter('doing')} 
          className={filter === 'doing' ? 'active' : ''}
        >
          Doing
        </button>
        <button 
          onClick={() => setFilter('done')} 
          className={filter === 'done' ? 'active' : ''}
        >
          Done
        </button>
      </div>

      <div className="todos-container">
        {filteredTodos.length === 0 ? (
          <p className="empty-state">No todos found. Add one above!</p>
        ) : (
          <ul className="todos-list">
            {filteredTodos.map((todo) => (
              <li 
                key={todo.id} 
                className={`todo-item ${todo.completed ? 'completed' : ''}`}
              >
                {editingId === todo.id ? (
                  <div className="edit-form">
                    <input
                      type="text"
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && saveEdit()}
                      autoFocus
                      className="edit-input"
                    />
                    <div className="edit-buttons">
                      <button onClick={saveEdit} className="save-btn">
                        Save
                      </button>
                      <button onClick={cancelEdit} className="cancel-btn">
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="todo-content">
                    <input
                      type="checkbox"
                      checked={todo.completed}
                      onChange={() => toggleTodo(todo.id)}
                      className="todo-checkbox"
                    />
                    <span className="todo-text">{todo.text}</span>
                    <div className="todo-actions">
                      <button 
                        onClick={() => startEditing(todo)} 
                        className="edit-btn"
                      >
                        Edit
                      </button>
                      <button 
                        onClick={() => deleteTodo(todo.id)} 
                        className="delete-btn"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <style>{`
        .app {
          min-height: 100vh;
          background: linear-gradient(135deg, #ff6b6b, #ffd93d);
          padding: 2rem;
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        }

        .header {
          text-align: center;
          margin-bottom: 2rem;
        }

        .header h1 {
          color: white;
          font-size: 2.5rem;
          margin-bottom: 0.5rem;
          text-shadow: 2px 2px 4px rgba(0,0,0,0.2);
        }

        .stats {
          display: flex;
          justify-content: center;
          gap: 1rem;
          color: white;
          font-weight: bold;
        }

        .input-section {
          display: flex;
          gap: 0.5rem;
          margin-bottom: 1.5rem;
        }

        .todo-input {
          flex: 1;
          padding: 0.75rem 1rem;
          border: none;
          border-radius: 8px;
          font-size: 1rem;
          box-shadow: 0 4px 12px rgba(0,0,0,0.15);
          transition: all 0.3s ease;
        }

        .todo-input:focus {
          outline: none;
          box-shadow: 0 4px 16px rgba(0,0,0,0.25);
        }

        .add-btn {
          padding: 0.75rem 1.5rem;
          background: #2c3e50;
          color: white;
          border: none;
          border-radius: 8px;
          font-size: 1rem;
          font-weight: bold;
          cursor: pointer;
          transition: all 0.3s ease;
          box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        }

        .add-btn:hover {
          background: #34495e;
          transform: translateY(-2px);
          box-shadow: 0 6px 16px rgba(0,0,0,0.2);
        }

        .filter-section {
          display: flex;
          justify-content: center;
          gap: 0.5rem;
          margin-bottom: 1.5rem;
        }

        .filter-section button {
          padding: 0.5rem 1rem;
          background: rgba(255,255,255,0.2);
          color: white;
          border: none;
          border-radius: 20px;
          font-size: 0.9rem;
          cursor: pointer;
          transition: all 0.3s ease;
        }

        .filter-section button.active {
          background: white;
          color: #2c3e50;
          font-weight: bold;
        }

        .filter-section button:hover:not(.active) {
          background: rgba(255,255,255,0.3);
        }

        .todos-container {
          max-width: 600px;
          margin: 0 auto;
        }

        .todos-list {
          list-style: none;
          padding: 0;
        }

        .todo-item {
          background: white;
          border-radius: 12px;
          padding: 1rem;
          margin-bottom: 0.75rem;
          box-shadow: 0 6px 16px rgba(0,0,0,0.1);
          transition: all 0.3s ease;
          animation: fadeIn 0.4s ease-out;
        }

        .todo-item:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(0,0,0,0.15);
        }

        .todo-item.completed {
          opacity: 0.7;
        }

        .todo-content {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .todo-checkbox {
          margin-right: 0.75rem;
          width: 1.5rem;
          height: 1.5rem;
          cursor: pointer;
        }

        .todo-text {
          flex: 1;
          font-size: 1.1rem;
          color: #34495e;
        }

        .todo-item.completed .todo-text {
          text-decoration: line-through;
          color: #7f8c8d;
        }

        .todo-actions {
          display: flex;
          gap: 0.5rem;
        }

        .edit-btn, .delete-btn {
          padding: 0.25rem 0.75rem;
          border: none;
          border-radius: 6px;
          font-size: 0.8rem;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .edit-btn {
          background: #3498db;
          color: white;
        }

        .edit-btn:hover {
          background: #2980b9;
        }

        .delete-btn {
          background: #e74c3c;
          color: white;
        }

        .delete-btn:hover {
          background: #c0392b;
        }

        .edit-form {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .edit-input {
          padding: 0.5rem;
          border: 2px solid #3498db;
          border-radius: 6px;
          font-size: 1rem;
        }

        .edit-buttons {
          display: flex;
          gap: 0.5rem;
        }

        .save-btn, .cancel-btn {
          padding: 0.25rem 0.75rem;
          border: none;
          border-radius: 6px;
          font-size: 0.8rem;
          cursor: pointer;
        }

        .save-btn {
          background: #2ecc71;
          color: white;
        }

        .save-btn:hover {
          background: #27ae60;
        }

        .cancel-btn {
          background: #95a5a6;
          color: white;
        }

        .cancel-btn:hover {
          background: #7f8c8d;
        }

        .empty-state {
          text-align: center;
          color: white;
          font-size: 1.1rem;
          opacity: 0.8;
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes fadeOut {
          from {
            opacity: 1;
            transform: translateY(0);
          }
          to {
            opacity: 0;
            transform: translateY(-10px);
          }
        }

        /* Animation for deletion */
        .todo-item.removing {
          animation: fadeOut 0.3s ease-in forwards;
        }

        /* Responsive design */
        @media (max-width: 768px) {
          .app {
            padding: 1rem;
          }
          
          .header h1 {
            font-size: 2rem;
          }
          
          .input-section {
            flex-direction: column;
          }
          
          .todo-content {
            flex-direction: column;
            align-items: flex-start;
            gap: 0.5rem;
          }
          
          .todo-actions {
            width: 100%;
            justify-content: flex-end;
          }
        }
      `}</style>
    </div>
  );
}

export default App;
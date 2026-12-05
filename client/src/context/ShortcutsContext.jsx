import { createContext, useContext, useEffect, useRef } from 'react';

/** Default keyboard shortcuts registry */
const defaultShortcuts = [
  // Global navigation
  { keys: 'g d', description: 'Go to Dashboard', action: null },
  { keys: 'g t', description: 'Go to Tasks', action: null },
  { keys: 'g p', description: 'Go to Projects', action: null },
  { keys: 'g h', description: 'Go to Habits', action: null },
  { keys: 'g g', description: 'Go to Goals', action: null },
  { keys: 'g s', description: 'Go to Study', action: null },
  { keys: 'g f', description: 'Go to Finance', action: null },
  { keys: 'g c', description: 'Go to Calendar', action: null },
  { keys: 'g n', description: 'Go to Notes', action: null },
  { keys: 'g ,', description: 'Open Settings', action: null },
  // Search
  { keys: '/', description: 'Focus Search', action: null },
  { keys: '?', description: 'Show Shortcuts Help', action: null },
  // Actions
  { keys: 'n', description: 'New Task (contextual)', action: null },
  { keys: 'shift n', description: 'New Note', action: null },
  // Sidebar
  { keys: 'ctrl b', description: 'Toggle Sidebar', action: null },
  { keys: 'ctrl k', description: 'Open Command Palette', action: null },
];

const ShortcutsContext = createContext({
  shortcuts: defaultShortcuts,
  register: () => {},
  trigger: () => {},
  getBinding: () => null,
});

export function ShortcutsProvider({ children, shortcuts }) {
  const ref = useRef(Map);

  useEffect(() => {
    // Register all shortcuts
    const shortcutsToRegister = shortcuts || defaultShortcuts;
    const map = new Map();
    for (const entry of shortcutsToRegister) {
      map.set(entry.keys, entry);
    }
    ref.current = map;

    // Register keydown listener
    const handler = (e) => {
      const keys = e.key.toLowerCase();
      const combinations = [
        e.ctrlKey && 'ctrl',
        e.metaKey && 'meta',
        e.shiftKey && 'shift',
        e.altKey && 'alt',
      ].filter(Boolean).join('+');

      // Check for exact key matches first, then combinations
      for (const [keysStr, entry] of map.entries()) {
        const entryKeys = keysStr.toLowerCase().split('+').map(k => k.trim());

        // Check if all keys in the entry match the event
        const allMatch = entryKeys.every((k, i) => {
          // If the key is a special modifier, check the modifier flag
          if (k === 'ctrl' && !e.ctrlKey) return false;
          if (k === 'meta' && !e.metaKey) return false;
          if (k === 'shift' && !e.shiftKey) return false;
          if (k === 'alt' && !e.altKey) return false;
          // Regular key
          if (k !== 'ctrl' && k !== 'meta' && k !== 'shift' && k !== 'alt') {
            if (e.key.toLowerCase() !== k.toLowerCase()) return false;
          }
          return true;
        });

        if (allMatch && entry.action) {
          e.preventDefault();
          entry.action();
          break;
        }
      }
    };

    document.addEventListener('keydown', handler);
    return () => {
      document.removeEventListener('keydown', handler);
    };
  }, [shortcuts]);

  return (
    <ShortcutsContext.Provider
      value={{
        shortcuts: ref.current,
        register: (entry) => {
          ref.current?.set(entry.keys, entry);
        },
        trigger: (keys) => {
          const entry = ref.current.get(keys);
          if (entry && entry.action) {
            entry.action();
          }
        },
        getBinding: (keys) => ref.current.get(keys) ?? null,
      }}
    >
      {children}
    </ShortcutsContext.Provider>
  );
}

export function useShortcuts() {
  const context = useContext(ShortcutsContext);
  if (!context) {
    throw new Error('useShortcuts must be used inside ShortcutsProvider.');
  }
  return context;
}